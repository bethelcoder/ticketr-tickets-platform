import {
  pgTable,
  serial,
  varchar,
  integer,
  boolean,
  bigint,
  text,
  timestamp,
  pgEnum,
  index,
} from "drizzle-orm/pg-core";

// Enums
export const ticketStatusEnum = pgEnum("ticket_status", [
  "valid",
  "used",
  "refunded",
  "cancelled",
]);

export const waitingStatusEnum = pgEnum("waiting_status", [
  "waiting",
  "offered",
  "purchased",
  "expired",
]);

export const payoutStatusEnum = pgEnum("payout_status", [
  "pending",
  "processed",
]);

export const verificationStatusEnum = pgEnum("verification_status", [
  "not_submitted",
  "pending",
  "verified",
  "rejected",
]);

export const accountTypeEnum = pgEnum("account_type", [
  "cheque",
  "savings",
  "current",
]);

// --- Tables ---

export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description").notNull(),
  location: varchar("location", { length: 255 }).notNull(),
  eventDate: bigint("event_date", { mode: "number" }).notNull(),
  price: integer("price").notNull(), // 0 for free events, stored in cents
  totalTickets: integer("total_tickets").notNull(),
  userId: varchar("user_id", { length: 255 }).notNull(),
  imageUrl: text("image_url"),
  isCancelled: boolean("is_cancelled").default(false),
  isFree: boolean("is_free").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const tickets = pgTable(
  "tickets",
  {
    id: serial("id").primaryKey(),
    eventId: integer("event_id")
      .notNull()
      .references(() => events.id),
    userId: varchar("user_id", { length: 255 }).notNull(),
    purchasedAt: bigint("purchased_at", { mode: "number" }).notNull(), // unix ms
    status: ticketStatusEnum("status").notNull().default("valid"),
    paymentIntentId: varchar("payment_intent_id", { length: 255 }),
    amount: integer("amount"), // ticket price in cents
    serviceFee: integer("service_fee").notNull().default(0), // R5 = 500 for paid, 0 for free
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    byEvent: index("tickets_by_event").on(t.eventId),
    byUser: index("tickets_by_user").on(t.userId),
    byUserEvent: index("tickets_by_user_event").on(t.userId, t.eventId),
    byPaymentIntent: index("tickets_by_payment_intent").on(t.paymentIntentId),
  })
);

export const waitingList = pgTable(
  "waiting_list",
  {
    id: serial("id").primaryKey(),
    eventId: integer("event_id")
      .notNull()
      .references(() => events.id),
    userId: varchar("user_id", { length: 255 }).notNull(),
    status: waitingStatusEnum("status").notNull().default("waiting"),
    offerExpiresAt: bigint("offer_expires_at", { mode: "number" }), // unix ms
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    byEventStatus: index("wl_by_event_status").on(t.eventId, t.status),
    byUserEvent: index("wl_by_user_event").on(t.userId, t.eventId),
    byUser: index("wl_by_user").on(t.userId),
  })
);

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    userId: varchar("user_id", { length: 255 }).notNull().unique(),
    stripeConnectId: varchar("stripe_connect_id", { length: 255 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    byUserId: index("users_by_user_id").on(t.userId),
    byEmail: index("users_by_email").on(t.email),
  })
);

// Rate limiter table (DB-based)
export const rateLimitBuckets = pgTable("rate_limit_buckets", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 512 }).notNull().unique(),
  count: integer("count").notNull().default(0),
  windowStart: bigint("window_start", { mode: "number" }).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Payouts — tracks platform payout to seller per event (processed on event day)
export const payouts = pgTable(
  "payouts",
  {
    id: serial("id").primaryKey(),
    eventId: integer("event_id")
      .notNull()
      .references(() => events.id),
    sellerId: varchar("seller_id", { length: 255 }).notNull(),
    totalRevenue: integer("total_revenue").notNull(), // sum of ticket prices in cents
    platformFee: integer("platform_fee").notNull(),   // 5% of totalRevenue
    netAmount: integer("net_amount").notNull(),        // totalRevenue - platformFee
    status: payoutStatusEnum("status").notNull().default("pending"),
    processedAt: timestamp("processed_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    byEvent: index("payouts_by_event").on(t.eventId),
    bySeller: index("payouts_by_seller").on(t.sellerId),
  })
);

// Seller profiles — identity & SA banking details for payout verification
export const sellerProfiles = pgTable(
  "seller_profiles",
  {
    id: serial("id").primaryKey(),
    userId: varchar("user_id", { length: 255 }).notNull().unique(),
    fullName: varchar("full_name", { length: 255 }).notNull(),
    idNumber: varchar("id_number", { length: 13 }).notNull(), // 13-digit SA ID
    bankName: varchar("bank_name", { length: 100 }).notNull(),
    accountNumber: varchar("account_number", { length: 30 }).notNull(),
    accountType: accountTypeEnum("account_type").notNull(),
    verificationStatus: verificationStatusEnum("verification_status")
      .notNull()
      .default("not_submitted"),
    rejectionReason: text("rejection_reason"),
    submittedAt: timestamp("submitted_at"),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => ({
    byUserId: index("seller_profiles_by_user").on(t.userId),
  })
);

// Type exports
export type Event = typeof events.$inferSelect;
export type NewEvent = typeof events.$inferInsert;
export type Ticket = typeof tickets.$inferSelect;
export type NewTicket = typeof tickets.$inferInsert;
export type WaitingListEntry = typeof waitingList.$inferSelect;
export type NewWaitingListEntry = typeof waitingList.$inferInsert;
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Payout = typeof payouts.$inferSelect;
export type NewPayout = typeof payouts.$inferInsert;
export type SellerProfile = typeof sellerProfiles.$inferSelect;
export type NewSellerProfile = typeof sellerProfiles.$inferInsert;
