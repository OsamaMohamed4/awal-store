import { sql } from "drizzle-orm";
import { index, integer, primaryKey, sqliteTable, text, uniqueIndex, type AnySQLiteColumn } from "drizzle-orm/sqlite-core";

/** كل الأسعار مخزنة بالقرش (عدد صحيح) لتجنب أخطاء الكسور. كل التواريخ epoch ms. */
const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
const createdAt = () => integer("created_at").notNull().$defaultFn(() => Date.now());
const updatedAt = () => integer("updated_at").notNull().$defaultFn(() => Date.now()).$onUpdateFn(() => Date.now());

export const users = sqliteTable("users", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").unique(),
  phone: text("phone").unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["customer", "admin"] }).notNull().default("customer"),
  createdAt: createdAt(),
});

export const sessions = sqliteTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at").notNull(),
  createdAt: createdAt(),
}, (t) => [index("sessions_user_idx").on(t.userId)]);

export const categories = sqliteTable("categories", {
  id: id(),
  parentId: text("parent_id").references((): AnySQLiteColumn => categories.id, { onDelete: "restrict" }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  nameEn: text("name_en").notNull().default(""),
  description: text("description").notNull().default(""),
  image: text("image"),
  color: text("color").notNull().default("#E9ECF5"),
  sort: integer("sort").notNull().default(0),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
}, (t) => [index("categories_parent_idx").on(t.parentId)]);

export type Spec = { label: string; value: string };

export const products = sqliteTable("products", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  nameEn: text("name_en").notNull().default(""),
  description: text("description").notNull().default(""),
  categoryId: text("category_id").notNull().references(() => categories.id, { onDelete: "restrict" }),
  basePrice: integer("base_price").notNull(),
  /** خصم دائم على المنتج بعيدًا عن الحملات (0 = بدون) */
  discountPercent: integer("discount_percent").notNull().default(0),
  status: text("status", { enum: ["published", "draft", "unavailable"] }).notNull().default("draft"),
  featured: integer("featured", { mode: "boolean" }).notNull().default(false),
  /** بيان الوحدة: وزن أو حجم أو عدد قطع */
  unit: text("unit").notNull().default(""),
  specs: text("specs", { mode: "json" }).$type<Spec[]>().notNull().default(sql`'[]'`),
  searchText: text("search_text").notNull().default(""),
  isDemo: integer("is_demo", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("products_category_idx").on(t.categoryId, t.status), index("products_created_idx").on(t.createdAt)]);

export const productImages = sqliteTable("product_images", {
  id: id(),
  productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  /** لو الصورة تخص لون معين، بتظهر لما العميل يختاره */
  color: text("color"),
  sort: integer("sort").notNull().default(0),
}, (t) => [index("images_product_idx").on(t.productId, t.sort)]);

export const variants = sqliteTable("product_variants", {
  id: id(),
  productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  sku: text("sku").notNull().unique(),
  color: text("color").notNull().default(""),
  colorHex: text("color_hex").notNull().default(""),
  size: text("size").notNull().default(""),
  /** سعر خاص بالمقاس أو الوزن. فاضي = سعر المنتج */
  price: integer("price"),
  stock: integer("stock").notNull().default(0),
  sort: integer("sort").notNull().default(0),
}, (t) => [index("variants_product_idx").on(t.productId, t.sort), uniqueIndex("variants_options_idx").on(t.productId, t.color, t.size)]);

export const campaigns = sqliteTable("campaigns", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  headline: text("headline").notNull().default(""),
  description: text("description").notNull().default(""),
  color: text("color").notNull().default("#7FE0C3"),
  startsAt: integer("starts_at").notNull(),
  endsAt: integer("ends_at").notNull(),
  /** draft = لسه بتتجهز، published = تظهر في موعدها، paused = موقوفة يدويًا */
  state: text("state", { enum: ["draft", "published", "paused"] }).notNull().default("draft"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("campaigns_window_idx").on(t.state, t.startsAt, t.endsAt)]);

export const campaignItems = sqliteTable("campaign_items", {
  campaignId: text("campaign_id").notNull().references(() => campaigns.id, { onDelete: "cascade" }),
  productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  discountPercent: integer("discount_percent").notNull(),
  sort: integer("sort").notNull().default(0),
}, (t) => [primaryKey({ columns: [t.campaignId, t.productId] }), index("campaign_items_product_idx").on(t.productId)]);

/** سلة + مفضلة لعميل مسجل أو زائر (الزائر بيتعرف بـ cookie عشوائي مخزن هنا كـ hash) */
export const baskets = sqliteTable("baskets", {
  id: id(),
  guestHash: text("guest_hash").unique(),
  userId: text("user_id").unique().references(() => users.id, { onDelete: "cascade" }),
  updatedAt: updatedAt(),
});

export const cartItems = sqliteTable("cart_items", {
  id: id(),
  basketId: text("basket_id").notNull().references(() => baskets.id, { onDelete: "cascade" }),
  variantId: text("variant_id").notNull().references(() => variants.id, { onDelete: "cascade" }),
  qty: integer("qty").notNull(),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("cart_basket_variant_idx").on(t.basketId, t.variantId)]);

export const wishlistItems = sqliteTable("wishlist_items", {
  basketId: text("basket_id").notNull().references(() => baskets.id, { onDelete: "cascade" }),
  productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.basketId, t.productId] })]);

export const ORDER_STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const orders = sqliteTable("orders", {
  id: id(),
  number: text("number").notNull().unique(),
  /** مفتاح سري في رابط الطلب عشان الزائر يقدر يشوف طلبه من غير حساب */
  viewKey: text("view_key").notNull(),
  idempotencyKey: text("idempotency_key").notNull().unique(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  customerName: text("customer_name").notNull(),
  phone: text("phone").notNull(),
  altPhone: text("alt_phone").notNull().default(""),
  email: text("email").notNull().default(""),
  governorate: text("governorate").notNull(),
  city: text("city").notNull(),
  address: text("address").notNull(),
  landmark: text("landmark").notNull().default(""),
  notes: text("notes").notNull().default(""),
  subtotal: integer("subtotal").notNull(),
  savings: integer("savings").notNull().default(0),
  shippingFee: integer("shipping_fee").notNull(),
  total: integer("total").notNull(),
  paymentMethod: text("payment_method").notNull(),
  paymentStatus: text("payment_status", { enum: ["unpaid", "paid", "refunded"] }).notNull().default("unpaid"),
  status: text("status", { enum: ORDER_STATUSES }).notNull().default("pending"),
  isDemo: integer("is_demo", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("orders_status_idx").on(t.status, t.createdAt), index("orders_user_idx").on(t.userId), index("orders_phone_idx").on(t.phone)]);

/** نسخة ثابتة من بيانات المنتج وقت الشراء: تعديل المنتج بعدين مايغيرش الطلبات القديمة */
export const orderItems = sqliteTable("order_items", {
  id: id(),
  orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: text("product_id").references(() => products.id, { onDelete: "set null" }),
  variantId: text("variant_id").references(() => variants.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  options: text("options").notNull().default(""),
  sku: text("sku").notNull().default(""),
  image: text("image"),
  unitPrice: integer("unit_price").notNull(),
  listPrice: integer("list_price").notNull(),
  qty: integer("qty").notNull(),
  campaignName: text("campaign_name"),
}, (t) => [index("order_items_order_idx").on(t.orderId)]);

export const orderEvents = sqliteTable("order_events", {
  id: id(),
  orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  status: text("status", { enum: ORDER_STATUSES }).notNull(),
  note: text("note").notNull().default(""),
  createdAt: createdAt(),
}, (t) => [index("order_events_order_idx").on(t.orderId)]);

export const shippingRates = sqliteTable("shipping_rates", {
  governorate: text("governorate").primaryKey(),
  fee: integer("fee").notNull(),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  sort: integer("sort").notNull().default(0),
});

export const settings = sqliteTable("settings", { key: text("key").primaryKey(), value: text("value", { mode: "json" }).notNull() });

export const pages = sqliteTable("pages", {
  slug: text("slug").primaryKey(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  sort: integer("sort").notNull().default(0),
});

export const rateLimits = sqliteTable("rate_limits", { key: text("key").primaryKey(), count: integer("count").notNull(), resetAt: integer("reset_at").notNull() });
