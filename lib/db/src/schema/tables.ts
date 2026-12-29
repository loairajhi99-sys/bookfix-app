import { boolean, doublePrecision, index, integer, numeric, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const money = (name: string) => numeric(name, { precision: 12, scale: 2, mode: "number" });

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  clerkId: text("clerk_id").notNull().unique(),
  name: text("name").notNull().default(""),
  phone: text("phone"),
  email: text("email"),
  role: text("role").$type<"customer" | "workshop" | "admin">(),
  createdAt: createdAt(),
});

export const workshopsTable = pgTable("workshops", {
  id: serial("id").primaryKey(),
  ownerId: integer("owner_id").references(() => usersTable.id).unique(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  crNumber: text("cr_number").notNull(),
  city: text("city").notNull(),
  address: text("address").notNull(),
  specialty: text("specialty").notNull(),
  description: text("description").notNull(),
  workingHours: text("working_hours").notNull(),
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  status: text("status").$type<"pending" | "approved" | "rejected" | "suspended">().notNull().default("pending"),
  commissionType: text("commission_type").$type<"percentage" | "flat">().notNull().default("percentage"),
  commissionValue: money("commission_value").notNull().default(10),
  outstandingBalance: money("outstanding_balance").notNull().default(0),
  createdAt: createdAt(),
});

export const servicesTable = pgTable("services", {
  id: serial("id").primaryKey(),
  workshopId: integer("workshop_id").notNull().references(() => workshopsTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  basePrice: money("base_price").notNull(),
  durationMinutes: integer("duration_minutes").notNull(),
  active: boolean("active").notNull().default(true),
});

export const vehiclesTable = pgTable("vehicles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  make: text("make").notNull(),
  model: text("model").notNull(),
  year: integer("year").notNull(),
  plateNumber: text("plate_number").notNull(),
});

export const bookingsTable = pgTable("bookings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  workshopId: integer("workshop_id").notNull().references(() => workshopsTable.id),
  status: text("status").$type<"pending" | "quote_sent" | "accepted" | "in_progress" | "completed" | "cancelled" | "rejected">().notNull().default("pending"),
  // Snapshots, so later edits or deletions of a service or car don't change history.
  serviceName: text("service_name").notNull(),
  servicePrice: money("service_price").notNull(),
  vehicleName: text("vehicle_name").notNull(),
  plateNumber: text("plate_number").notNull(),
  description: text("description").notNull(),
  photos: text("photos").array().notNull().default([]),
  preferredDate: timestamp("preferred_date", { withTimezone: true }).notNull(),
  scheduledDate: timestamp("scheduled_date", { withTimezone: true }),
  estimatedPrice: money("estimated_price"),
  quoteNote: text("quote_note"),
  quoteDuration: text("quote_duration"),
  finalPrice: money("final_price"),
  commissionAmount: money("commission_amount"),
  commissionSettled: boolean("commission_settled").notNull().default(false),
  repairNotes: text("repair_notes"),
  rejectReason: text("reject_reason"),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [index("bookings_user_idx").on(t.userId), index("bookings_workshop_idx").on(t.workshopId)]);

export const reviewsTable = pgTable("reviews", {
  id: serial("id").primaryKey(),
  bookingId: integer("booking_id").notNull().unique().references(() => bookingsTable.id),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull().default(""),
  createdAt: createdAt(),
});

export const complaintsTable = pgTable("complaints", {
  id: serial("id").primaryKey(),
  bookingId: integer("booking_id").notNull().references(() => bookingsTable.id),
  message: text("message").notNull(),
  status: text("status").$type<"open" | "resolved">().notNull().default("open"),
  resolution: text("resolution"),
  createdAt: createdAt(),
});

export const uploadsTable = pgTable("uploads", {
  path: text("path").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  createdAt: createdAt(),
});
