import { pgTable, text, serial, integer, numeric, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const bookingsTable = pgTable("bookings", {
  id: serial("id").primaryKey(),
  bookingId: text("booking_id").notNull().unique(),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  customerEmail: text("customer_email").notNull(),
  customerAddress: text("customer_address").notNull(),
  icNumber: text("ic_number").notNull(),
  drivingLicenseUrl: text("driving_license_url"),
  icUrl: text("ic_url"),
  status: text("status", { enum: ["pending", "approved", "rejected", "active", "completed"] }).notNull().default("pending"),
  rejectionReason: text("rejection_reason"),
  vehicleNumber: text("vehicle_number"),
  vehicleModel: text("vehicle_model"),
  rentalAmount: numeric("rental_amount", { precision: 10, scale: 2 }),
  depositPaid: numeric("deposit_paid", { precision: 10, scale: 2 }),
  startDateTime: text("start_date_time"),
  endDateTime: text("end_date_time"),
  pdfUrl: text("pdf_url"),
  signedPdfUrl: text("signed_pdf_url"),
  signatureData: text("signature_data"),
  emailSent: boolean("email_sent").notNull().default(false),
  signedEmailSent: boolean("signed_email_sent").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertBookingSchema = createInsertSchema(bookingsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type Booking = typeof bookingsTable.$inferSelect;
