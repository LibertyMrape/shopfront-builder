import { randomBytes, randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { shouldSeed } from "./config";
import { DEFAULT_PAYMENTS, type Order, type OrderStatus, type PublicShop, type Session, type Shop, type ShopDraft, type User } from "./schema";
import { buildSeedData } from "./seed-data";
import { uniqueSlug } from "./slug";

/**
 * Tiny JSON-file persistence layer.
 *
 * Why a JSON file? It installs with zero native dependencies on every OS
 * (including Windows and serverless), is human-readable for demos, and the
 * whole API below is async so it can be swapped for SQLite/Postgres later
 * without touching callers. Writes are serialised through an in-process
 * queue and committed atomically (write temp file → rename).
 */
type Db = { version: 1; shops: Shop[]; orders: Order[]; users: User[]; sessions: Session[] };

function emptyDb(): Db {
  return { version: 1, shops: [], orders: [], users: [], sessions: [] };
}

function initialDb(): Db {
  return shouldSeed() ? { ...emptyDb(), ...buildSeedData() } : emptyDb();
}

/** Bring documents written by older versions up to the current shape. */
function normalize(db: Db): Db {
  db.users ??= [];
  db.sessions ??= [];
  for (const shop of db.shops) {
    shop.payments ??= structuredClone(DEFAULT_PAYMENTS);
    shop.ownerUserId ??= null;
  }
  return db;
}

export function dataFile(): string {
  const dir =
    process.env.DATA_DIR ||
    (process.env.VERCEL ? "/tmp/shopfront-data" : path.join(process.cwd(), ".data"));
  return path.join(dir, "db.json");
}

async function writeDb(db: Db): Promise<void> {
  const file = dataFile();
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), "utf8");
  // Windows can briefly refuse a rename while another handle reads the file.
  for (let attempt = 0; ; attempt++) {
    try {
      await fs.rename(tmp, file);
      return;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (attempt >= 5 || (code !== "EPERM" && code !== "EBUSY" && code !== "EACCES")) throw err;
      await new Promise((r) => setTimeout(r, 25 * (attempt + 1)));
    }
  }
}

async function readDb(): Promise<Db> {
  try {
    const raw = await fs.readFile(dataFile(), "utf8");
    return normalize(JSON.parse(raw) as Db);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
    const db = initialDb();
    await writeDb(db);
    return db;
  }
}

/* ------------------------------------------------------------------------ *
 * Postgres backend (used when DATABASE_URL is set, e.g. Neon on Vercel).
 *
 * Serverless instances don't share a filesystem, so the hosted demo keeps the
 * same JSON document in a single Postgres row and uses optimistic concurrency
 * (a version counter) so concurrent writers from different instances never
 * overwrite each other. Local dev and tests keep the zero-setup JSON file.
 * ------------------------------------------------------------------------ */
const DATABASE_URL = process.env.DATABASE_URL;
const usePostgres = Boolean(DATABASE_URL) && process.env.STORE !== "file";

type Sql = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<Record<string, unknown>[]>;
let sqlPromise: Promise<Sql> | null = null;

function sql(): Promise<Sql> {
  sqlPromise ??= (async () => {
    const { neon } = await import("@neondatabase/serverless");
    const q = neon(DATABASE_URL!) as unknown as Sql;
    await q`CREATE TABLE IF NOT EXISTS shopfront_store (id int PRIMARY KEY, version int NOT NULL, doc jsonb NOT NULL)`;
    return q;
  })();
  return sqlPromise;
}

async function pgLoad(): Promise<{ db: Db; version: number }> {
  const q = await sql();
  let rows = await q`SELECT version, doc FROM shopfront_store WHERE id = 1`;
  if (rows.length === 0) {
    const seed = initialDb();
    await q`INSERT INTO shopfront_store (id, version, doc) VALUES (1, 0, ${JSON.stringify(seed)}::jsonb) ON CONFLICT (id) DO NOTHING`;
    rows = await q`SELECT version, doc FROM shopfront_store WHERE id = 1`;
  }
  return { db: normalize(rows[0].doc as Db), version: Number(rows[0].version) };
}

async function pgTransact<T>(fn: (db: Db) => T | Promise<T>): Promise<T> {
  const q = await sql();
  for (let attempt = 0; attempt < 8; attempt++) {
    const { db, version } = await pgLoad();
    const result = await fn(db);
    const updated =
      await q`UPDATE shopfront_store SET doc = ${JSON.stringify(db)}::jsonb, version = version + 1 WHERE id = 1 AND version = ${version} RETURNING version`;
    if (updated.length === 1) return result;
    await new Promise((r) => setTimeout(r, 20 * (attempt + 1) + Math.random() * 30));
  }
  throw new Error("Store is busy, please try again.");
}

let queue: Promise<unknown> = Promise.resolve();

/** Run a read-modify-write transaction, serialised with all other writes. */
function transact<T>(fn: (db: Db) => T | Promise<T>): Promise<T> {
  if (usePostgres) return pgTransact(fn);
  const run = queue.then(async () => {
    const db = await readDb();
    const result = await fn(db);
    await writeDb(db);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

async function read<T>(fn: (db: Db) => T): Promise<T> {
  if (usePostgres) return fn((await pgLoad()).db);
  await queue;
  return fn(await readDb());
}

export function toPublicShop(shop: Shop): PublicShop {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { ownerKey, ownerUserId, ...rest } = shop;
  return rest;
}

export const store = {
  listShops: (opts: { publishedOnly?: boolean } = {}) =>
    read((db) => db.shops.filter((s) => !opts.publishedOnly || s.status === "published")),

  getShop: (id: string) => read((db) => db.shops.find((s) => s.id === id) ?? null),

  getShopBySlug: (slug: string) => read((db) => db.shops.find((s) => s.slug === slug) ?? null),

  createShop: (draft: ShopDraft, source: Shop["source"], ownerUserId: string | null = null) =>
    transact((db) => {
      const now = new Date().toISOString();
      const shop: Shop = {
        ...draft,
        id: randomUUID(),
        slug: uniqueSlug(draft.name, (s) => db.shops.some((x) => x.slug === s)),
        ownerKey: randomBytes(18).toString("base64url"),
        ownerUserId,
        status: "draft",
        source,
        createdAt: now,
        updatedAt: now,
        publishedAt: null,
      };
      db.shops.push(shop);
      return shop;
    }),

  updateShop: (id: string, draft: ShopDraft) =>
    transact((db) => {
      const shop = db.shops.find((s) => s.id === id);
      if (!shop) return null;
      // The public URL follows the name until the shop is published, then it is locked
      // so printed QR codes and shared links keep working.
      if (shop.status === "draft" && draft.name !== shop.name) {
        shop.slug = uniqueSlug(draft.name, (s) => db.shops.some((x) => x.id !== id && x.slug === s));
      }
      Object.assign(shop, draft, { updatedAt: new Date().toISOString() });
      return shop;
    }),

  setPublished: (id: string, published: boolean) =>
    transact((db) => {
      const shop = db.shops.find((s) => s.id === id);
      if (!shop) return null;
      const now = new Date().toISOString();
      shop.status = published ? "published" : "draft";
      shop.publishedAt = published ? (shop.publishedAt ?? now) : shop.publishedAt;
      shop.updatedAt = now;
      return shop;
    }),

  createOrder: (order: Omit<Order, "id" | "createdAt">) =>
    transact((db) => {
      const full: Order = { ...order, id: randomUUID(), createdAt: new Date().toISOString() };
      db.orders.push(full);
      return full;
    }),

  refExists: (ref: string) => read((db) => db.orders.some((o) => o.ref === ref)),

  getOrderByRef: (ref: string) => read((db) => db.orders.find((o) => o.ref === ref) ?? null),

  listOrders: (shopId: string) =>
    read((db) =>
      db.orders
        .filter((o) => o.shopId === shopId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    ),

  updateOrderStatus: (shopId: string, orderId: string, status: OrderStatus) =>
    transact((db) => {
      const order = db.orders.find((o) => o.id === orderId && o.shopId === shopId);
      if (!order) return null;
      order.status = status;
      return order;
    }),

  listShopsByOwner: (userId: string) =>
    read((db) =>
      db.shops.filter((s) => s.ownerUserId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    ),

  /* -------------------------------- accounts ------------------------------- */

  /** Returns null when the email is already registered. */
  createUser: (input: { email: string; name: string; passwordHash: string }) =>
    transact((db) => {
      const email = input.email.trim().toLowerCase();
      if (db.users.some((u) => u.email === email)) return null;
      const user: User = {
        id: randomUUID(),
        email,
        name: input.name.trim(),
        passwordHash: input.passwordHash,
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      return user;
    }),

  getUserByEmail: (email: string) =>
    read((db) => db.users.find((u) => u.email === email.trim().toLowerCase()) ?? null),

  createSession: (session: Session) =>
    transact((db) => {
      const now = new Date().toISOString();
      db.sessions = db.sessions.filter((s) => s.expiresAt > now);
      db.sessions.push(session);
      return session;
    }),

  getSessionUser: (tokenHash: string) =>
    read((db) => {
      const session = db.sessions.find((s) => s.tokenHash === tokenHash);
      if (!session || session.expiresAt <= new Date().toISOString()) return null;
      return db.users.find((u) => u.id === session.userId) ?? null;
    }),

  deleteSession: (tokenHash: string) =>
    transact((db) => {
      db.sessions = db.sessions.filter((s) => s.tokenHash !== tokenHash);
    }),

  /** Permanently delete an account with its sessions, shops and those shops' orders. */
  deleteUser: (userId: string) =>
    transact((db) => {
      const shopIds = new Set(db.shops.filter((s) => s.ownerUserId === userId).map((s) => s.id));
      const before = db.users.length;
      db.users = db.users.filter((u) => u.id !== userId);
      db.sessions = db.sessions.filter((s) => s.userId !== userId);
      db.shops = db.shops.filter((s) => !shopIds.has(s.id));
      db.orders = db.orders.filter((o) => !shopIds.has(o.shopId));
      return { deleted: db.users.length < before, shops: shopIds.size };
    }),

  /** Replace the whole database (used by the seed script and tests). */
  reset: (data: { shops: Shop[]; orders: Order[]; users?: User[]; sessions?: Session[] }) =>
    transact((db) => {
      db.shops = data.shops;
      db.orders = data.orders;
      db.users = data.users ?? [];
      db.sessions = data.sessions ?? [];
    }),
};
