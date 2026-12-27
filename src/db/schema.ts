/**
 * ============================================================================
 * SECTION: POSTGRESQL DATABASE SCHEMA (DRIZZLE ORM)
 * FILE:    src/db/schema.ts
 * PURPOSE: Defines all relational tables for Fam2Home (users, sessions, payment intents, products, orders, app state).
 * API/ENV: PostgreSQL dialect via drizzle-orm/pg-core. Applied with drizzle-kit push.
 * EDIT:    Add new columns/tables here and run Cloud SQL UpdateSchema to push changes.
 * ============================================================================
 */
import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  accountKey: text('account_key').notNull().unique(),
  email: text('email').notNull(),
  name: text('name').notNull(),
  role: text('role').notNull().default('customer'),
  authProvider: text('auth_provider').notNull().default('firebase'),
  passwordSalt: text('password_salt'),
  passwordHash: text('password_hash'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const sessions = pgTable('sessions', {
  id: serial('id').primaryKey(),
  sessionId: text('session_id').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  role: text('role').notNull(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const paymentIntents = pgTable('payment_intents', {
  id: serial('id').primaryKey(),
  transactionRef: text('transaction_ref').notNull().unique(),
  provider: text('provider').notNull(),
  amount: doublePrecision('amount').notNull(),
  currency: text('currency').notNull().default('INR'),
  upiVpa: text('upi_vpa').notNull(),
  payerVpa: text('payer_vpa'),
  upiUri: text('upi_uri').notNull(),
  appDeepLink: text('app_deep_link').notNull(),
  qrDataUrl: text('qr_data_url').notNull(),
  mode: text('mode').notNull().default('sandbox'),
  status: text('status').notNull().default('pending'),
  gatewayReference: text('gateway_reference'),
  expiresAt: timestamp('expires_at').notNull(),
  verifiedAt: timestamp('verified_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const products = pgTable('products', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  price: doublePrecision('price').notNull(),
  unit: text('unit').notNull(),
  stockQty: integer('stock_qty').notNull().default(0),
  farmerId: text('farmer_id').notNull(),
  organic: boolean('organic').notNull().default(false),
  data: jsonb('data').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: text('id').primaryKey(),
  status: text('status').notNull(),
  total: doublePrecision('total').notNull(),
  currency: text('currency').notNull().default('INR'),
  paymentMethod: text('payment_method').notNull(),
  transactionRef: text('transaction_ref'),
  customerEmail: text('customer_email'),
  data: jsonb('data').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const appState = pgTable('app_state', {
  id: serial('id').primaryKey(),
  scope: text('scope').notNull().unique(),
  payload: jsonb('payload').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));
