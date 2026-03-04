import { pgTable, serial, varchar, integer, boolean, timestamp, pgEnum } from 'drizzle-orm/pg-core';

export const eventStatusEnum = pgEnum('event_status', ['valid', 'used', 'refunded', 'cancelled']);
export const waitingStatusEnum = pgEnum('waiting_status', ['waiting', 'offered', 'purchased', 'expired']);

export const events = pgTable('events', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  description: varchar('description', { length: 1024 }).notNull(),
  location: varchar('location', { length: 255 }).notNull(),
  eventDate: integer('event_date').notNull(),
  price: integer('price').notNull(),
  totalTickets: integer('total_tickets').notNull(),
  userId: varchar('user_id', { length: 255 }).notNull(),
  imageStorageId: varchar('image_storage_id', { length: 255 }),
  isCancelled: boolean('is_cancelled'),
});

export const tickets = pgTable('tickets', {
  id: serial('id').primaryKey(),
  eventId: integer('event_id').notNull().references(() => events.id),
  userId: varchar('user_id', { length: 255 }).notNull(),
  purchasedAt: integer('purchased_at').notNull(),
  status: eventStatusEnum('status').notNull(),
  paymentIntentId: varchar('payment_intent_id', { length: 255 }),
  amount: integer('amount'),
});

export const waitingList = pgTable('waiting_list', {
  id: serial('id').primaryKey(),
  eventId: integer('event_id').notNull().references(() => events.id),
  userId: varchar('user_id', { length: 255 }).notNull(),
  status: waitingStatusEnum('status').notNull(),
  offerExpiresAt: integer('offer_expires_at'),
});

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  userId: varchar('user_id', { length: 255 }).notNull(),
  stripeConnectId: varchar('stripe_connect_id', { length: 255 }),
});
