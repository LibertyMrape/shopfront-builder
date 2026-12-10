import { randomBytes, randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { Order, OrderStatus, PublicShop, Shop, ShopDraft } from "./schema";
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
type Db = { version: 1; shops: Shop[]; orders: Order[] };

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
    return JSON.parse(raw) as Db;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
    const db: Db =
      process.env.SEED_ON_EMPTY === "false"
        ? { version: 1, shops: [], orders: [] }
        : { version: 1, ...buildSeedData() };
    await writeDb(db);
    return db;
  }
}

let queue: Promise<unknown> = Promise.resolve();

/** Run a read-modify-write transaction, serialised with all other writes. */
function transact<T>(fn: (db: Db) => T | Promise<T>): Promise<T> {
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
  await queue;
  return fn(await readDb());
}

export function toPublicShop(shop: Shop): PublicShop {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { ownerKey, ...rest } = shop;
  return rest;
}

export const store = {
  listShops: (opts: { publishedOnly?: boolean } = {}) =>
    read((db) => db.shops.filter((s) => !opts.publishedOnly || s.status === "published")),

  getShop: (id: string) => read((db) => db.shops.find((s) => s.id === id) ?? null),

  getShopBySlug: (slug: string) => read((db) => db.shops.find((s) => s.slug === slug) ?? null),

  createShop: (draft: ShopDraft, source: Shop["source"]) =>
    transact((db) => {
      const now = new Date().toISOString();
      const shop: Shop = {
        ...draft,
        id: randomUUID(),
        slug: uniqueSlug(draft.name, (s) => db.shops.some((x) => x.slug === s)),
        ownerKey: randomBytes(18).toString("base64url"),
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

  /** Replace the whole database (used by the seed script and tests). */
  reset: (data: { shops: Shop[]; orders: Order[] }) =>
    transact((db) => {
      db.shops = data.shops;
      db.orders = data.orders;
    }),
};
