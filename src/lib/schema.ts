import { z } from "zod";

/** Business types supported by the offline template generator. */
export const BUSINESS_TYPES = [
  "grocery",
  "salon",
  "hardware",
  "food",
  "clothing",
  "phone-repair",
] as const;
export const businessTypeSchema = z.enum(BUSINESS_TYPES);
export type BusinessType = z.infer<typeof businessTypeSchema>;

export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Day = (typeof DAYS)[number];

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be a #RRGGBB colour");
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Must be HH:MM");
const id = z
  .string()
  .min(1)
  .max(48)
  .regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers and dashes only");

export const themeSchema = z.object({
  name: z.string().trim().min(1).max(40),
  primary: hexColor,
  accent: hexColor,
  surface: hexColor,
});
export type Theme = z.infer<typeof themeSchema>;

export const currencySchema = z.object({
  code: z.string().regex(/^[A-Z]{3}$/),
  symbol: z.string().min(1).max(4),
  /** Units of local currency per 1 USD. Editable by the owner. */
  ratePerUsd: z.number().positive().max(1_000_000),
});
export type Currency = z.infer<typeof currencySchema>;

export const categorySchema = z.object({
  id,
  name: z.string().trim().min(1).max(40),
});
export type Category = z.infer<typeof categorySchema>;

export const productSchema = z.object({
  id,
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(280),
  /** Base price in US cents. Local prices are derived from the currency rate. */
  priceCents: z.number().int().min(0).max(10_000_000),
  categoryId: id,
  emoji: z.string().min(1).max(16),
  unit: z.string().trim().max(24).optional(),
  inStock: z.boolean(),
});
export type Product = z.infer<typeof productSchema>;

export const hoursEntrySchema = z
  .object({
    day: z.enum(DAYS),
    open: time,
    close: time,
    closed: z.boolean(),
  })
  .refine((h) => h.closed || h.open < h.close, {
    message: "Opening time must be before closing time",
    path: ["close"],
  });
export type HoursEntry = z.infer<typeof hoursEntrySchema>;

export const hoursSchema = z
  .array(hoursEntrySchema)
  .length(7)
  .refine((hs) => DAYS.every((d) => hs.some((h) => h.day === d)), {
    message: "Every day of the week must be listed once",
  });

export const deliveryOptionSchema = z.object({
  id,
  kind: z.enum(["pickup", "delivery"]),
  label: z.string().trim().min(1).max(60),
  feeCents: z.number().int().min(0).max(1_000_000),
  eta: z.string().trim().max(80),
});
export type DeliveryOption = z.infer<typeof deliveryOptionSchema>;

export const locationSchema = z.object({
  city: z.string().trim().max(60),
  country: z.string().trim().max(60),
  timezone: z.string().min(1).max(64),
});
export type Location = z.infer<typeof locationSchema>;

const whatsappSchema = z
  .string()
  .trim()
  .regex(/^\+?[0-9 ]{9,18}$/, "Use an international number, e.g. +263 77 123 4567")
  .or(z.literal(""));

export const PAYMENT_METHODS = ["cash", "ecocash"] as const;
export const paymentMethodSchema = z.enum(PAYMENT_METHODS);
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;

/** How customers can pay this shop. Money goes straight to the merchant, never through the app. */
export const paymentSettingsSchema = z
  .object({
    /** Cash (or card) when the customer collects or receives the order. */
    cash: z.boolean(),
    ecocash: z.object({
      enabled: z.boolean(),
      /** Merchant code or mobile number customers send money to. */
      number: z
        .string()
        .trim()
        .max(20)
        .regex(/^[+0-9 ]*$/, "Digits only, e.g. 0771234567 or a merchant code"),
      accountName: z.string().trim().max(60),
    }),
  })
  .superRefine((p, ctx) => {
    if (!p.cash && !p.ecocash.enabled) {
      ctx.addIssue({ code: "custom", message: "Turn on at least one way to pay", path: ["cash"] });
    }
    if (p.ecocash.enabled && p.ecocash.number.replace(/\s/g, "").length < 4) {
      ctx.addIssue({ code: "custom", message: "Enter your EcoCash number or merchant code", path: ["ecocash", "number"] });
    }
  });
export type PaymentSettings = z.infer<typeof paymentSettingsSchema>;

export const DEFAULT_PAYMENTS: PaymentSettings = {
  cash: true,
  ecocash: { enabled: false, number: "", accountName: "" },
};

/** Everything the AI produces and the owner can edit. */
export const shopDraftSchema = z
  .object({
    name: z.string().trim().min(2).max(60),
    tagline: z.string().trim().max(120),
    description: z.string().trim().max(600),
    businessType: businessTypeSchema,
    location: locationSchema,
    theme: themeSchema,
    currency: currencySchema,
    categories: z.array(categorySchema).min(1).max(12),
    products: z.array(productSchema).min(1).max(80),
    hours: hoursSchema,
    delivery: z.array(deliveryOptionSchema).min(1).max(6),
    whatsapp: whatsappSchema,
    payments: paymentSettingsSchema.default(DEFAULT_PAYMENTS),
  })
  .superRefine((shop, ctx) => {
    const catIds = new Set(shop.categories.map((c) => c.id));
    if (catIds.size !== shop.categories.length) {
      ctx.addIssue({ code: "custom", message: "Duplicate category ids", path: ["categories"] });
    }
    const prodIds = new Set(shop.products.map((p) => p.id));
    if (prodIds.size !== shop.products.length) {
      ctx.addIssue({ code: "custom", message: "Duplicate product ids", path: ["products"] });
    }
    shop.products.forEach((p, i) => {
      if (!catIds.has(p.categoryId)) {
        ctx.addIssue({
          code: "custom",
          message: `Unknown category "${p.categoryId}"`,
          path: ["products", i, "categoryId"],
        });
      }
    });
    const deliveryIds = new Set(shop.delivery.map((d) => d.id));
    if (deliveryIds.size !== shop.delivery.length) {
      ctx.addIssue({ code: "custom", message: "Duplicate delivery ids", path: ["delivery"] });
    }
  });
export type ShopDraft = z.infer<typeof shopDraftSchema>;

export const shopStatusSchema = z.enum(["draft", "published"]);

export type Shop = ShopDraft & {
  id: string;
  slug: string;
  ownerKey: string;
  /** Account that owns the shop. Null only for legacy and demo shops. */
  ownerUserId: string | null;
  status: z.infer<typeof shopStatusSchema>;
  source: "openai" | "offline";
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
};

/** Shop as sent to the browser — never leak the owner key. */
export type PublicShop = Omit<Shop, "ownerKey" | "ownerUserId">;

/** "pending" = placed, payment not yet confirmed by the shop. */
export const ORDER_STATUSES = ["pending", "paid", "preparing", "ready", "completed", "cancelled"] as const;
export const orderStatusSchema = z.enum(ORDER_STATUSES);
export type OrderStatus = z.infer<typeof orderStatusSchema>;

export type OrderLine = {
  productId: string;
  name: string;
  emoji: string;
  unitCents: number;
  qty: number;
  lineCents: number;
};

export type Order = {
  id: string;
  ref: string;
  shopId: string;
  customerName: string;
  phone: string;
  deliveryOptionId: string;
  deliveryLabel: string;
  address: string;
  note: string;
  items: OrderLine[];
  subtotalCents: number;
  deliveryCents: number;
  totalCents: number;
  /** Local-currency equivalent at the time of order, for display. */
  localTotal: { code: string; amount: number };
  /** How the customer said they would pay. Legacy demo orders have "demo". */
  paymentMethod?: PaymentMethod | "demo";
  /** EcoCash confirmation code the customer copied from their SMS, if any. */
  paymentRef?: string;
  transactionId?: string;
  status: OrderStatus;
  createdAt: string;
};

export const checkoutInputSchema = z
  .object({
    customerName: z.string().trim().min(2, "Please enter your name").max(60),
    phone: z
      .string()
      .trim()
      .transform((s) => s.replace(/[\s-]/g, ""))
      .pipe(z.string().regex(/^\+?\d{9,15}$/, "Enter a valid mobile number")),
    deliveryOptionId: z.string().min(1),
    address: z.string().trim().max(200).default(""),
    note: z.string().trim().max(280).default(""),
    items: z
      .array(z.object({ productId: z.string().min(1), qty: z.number().int().min(1).max(99) }))
      .min(1, "Your cart is empty")
      .max(50),
    paymentMethod: paymentMethodSchema,
    /** EcoCash transaction ID from the confirmation SMS. Required for EcoCash. */
    paymentRef: z.string().trim().max(40).default(""),
  })
  .strict();
export type CheckoutInput = z.infer<typeof checkoutInputSchema>;

export const generateInputSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("describe"),
    description: z.string().trim().min(10, "Tell us a little more (at least 10 characters)").max(600),
  }),
  z.object({
    mode: z.literal("wizard"),
    businessType: businessTypeSchema,
    shopName: z.string().trim().max(60).default(""),
    city: z.string().trim().max(60).default(""),
    products: z.string().trim().max(300).default(""),
    delivery: z.enum(["pickup", "delivery", "both"]),
    deliveryNotes: z.string().trim().max(120).default(""),
  }),
]);
export type GenerateInput = z.infer<typeof generateInputSchema>;

/* ------------------------------------------------------------------------ *
 * Accounts
 * ------------------------------------------------------------------------ */
export type User = {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  createdAt: string;
};

export type Session = {
  /** SHA-256 of the session token; the token itself only lives in the cookie. */
  tokenHash: string;
  userId: string;
  expiresAt: string;
};

export const signUpSchema = z
  .object({
    name: z.string().trim().min(2, "Please enter your name").max(60),
    email: z.string().trim().toLowerCase().email("Enter a valid email address").max(120),
    password: z.string().min(8, "Use at least 8 characters").max(200),
  })
  .strict();

export const signInSchema = z
  .object({
    email: z.string().trim().toLowerCase().email("Enter a valid email address").max(120),
    password: z.string().min(1, "Enter your password").max(200),
  })
  .strict();
