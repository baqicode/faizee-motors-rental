import { Router } from "express";
import { eq, desc, gte, lte, and, type SQL } from "drizzle-orm";
import { db, bookingsTable } from "@workspace/db";
import { requireAuth } from "../lib/session";
import { generateRentalPdf } from "../lib/pdf";
import { sendRentalAgreementEmail, sendSignedCopyEmail } from "../lib/email";
import {
  CreateBookingBody,
  GetBookingsQueryParams,
  UpdateBookingStatusBody,
  UpdateBookingStatusParams,
  UpdateBookingAssignmentBody,
  UpdateBookingAssignmentParams,
  GetBookingParams,
  GetBookingPdfParams,
  SubmitSignatureBody,
  SubmitSignatureParams,
  SendBookingEmailBody,
  SendBookingEmailParams,
} from "@workspace/api-zod";

const router = Router();

function formatBooking(b: typeof bookingsTable.$inferSelect) {
  return {
    ...b,
    rentalAmount: b.rentalAmount != null ? Number(b.rentalAmount) : null,
    depositPaid: b.depositPaid != null ? Number(b.depositPaid) : null,
    createdAt: b.createdAt.toISOString(),
    updatedAt: b.updatedAt.toISOString(),
  };
}

// Generate unique booking ID
async function generateBookingId(): Promise<string> {
  const year = new Date().getFullYear();
  const rows = await db.select({ bookingId: bookingsTable.bookingId }).from(bookingsTable);
  const count = rows.length + 1;
  return `FM-${year}-${String(count).padStart(3, "0")}`;
}

// GET /bookings (admin only)
router.get("/bookings", async (req, res) => {
  const email = requireAuth(req, res);
  if (!email) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const parsed = GetBookingsQueryParams.safeParse(req.query);
  const params = parsed.success ? parsed.data : {};

  const conditions: SQL[] = [];
  if (params.status) {
    conditions.push(eq(bookingsTable.status, params.status as "pending" | "approved" | "rejected" | "active" | "completed"));
  }
  if (params.dateFrom) {
    conditions.push(gte(bookingsTable.createdAt, new Date(params.dateFrom)));
  }
  if (params.dateTo) {
    const to = new Date(params.dateTo);
    to.setHours(23, 59, 59);
    conditions.push(lte(bookingsTable.createdAt, to));
  }

  const rows = await db
    .select()
    .from(bookingsTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(bookingsTable.createdAt));

  res.json(rows.map(formatBooking));
});

// POST /bookings (public — customer submits form)
router.post("/bookings", async (req, res) => {
  const parsed = CreateBookingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const bookingId = await generateBookingId();
  const now = new Date();

  const [row] = await db
    .insert(bookingsTable)
    .values({
      bookingId,
      customerName: parsed.data.customerName,
      customerPhone: parsed.data.customerPhone,
      customerEmail: parsed.data.customerEmail,
      customerAddress: parsed.data.customerAddress,
      icNumber: parsed.data.icNumber,
      drivingLicenseUrl: parsed.data.drivingLicenseUrl ?? null,
      icUrl: parsed.data.icUrl ?? null,
      status: "pending",
      emailSent: false,
      signedEmailSent: false,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  res.status(201).json(formatBooking(row!));
});

// GET /bookings/:id
router.get("/bookings/:id", async (req, res) => {
  const parsed = GetBookingParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid booking ID" });
    return;
  }

  const [row] = await db
    .select()
    .from(bookingsTable)
    .where(eq(bookingsTable.id, parsed.data.id))
    .limit(1);

  if (!row) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  res.json(formatBooking(row));
});

// PATCH /bookings/:id/status (admin only)
router.patch("/bookings/:id/status", async (req, res) => {
  const email = requireAuth(req, res);
  if (!email) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const paramsParsed = UpdateBookingStatusParams.safeParse({ id: Number(req.params.id) });
  const bodyParsed = UpdateBookingStatusBody.safeParse(req.body);

  if (!paramsParsed.success || !bodyParsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const [row] = await db
    .update(bookingsTable)
    .set({
      status: bodyParsed.data.status,
      rejectionReason: bodyParsed.data.rejectionReason ?? null,
      updatedAt: new Date(),
    })
    .where(eq(bookingsTable.id, paramsParsed.data.id))
    .returning();

  if (!row) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  res.json(formatBooking(row));
});

// PATCH /bookings/:id/assignment (admin only)
router.patch("/bookings/:id/assignment", async (req, res) => {
  const email = requireAuth(req, res);
  if (!email) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const paramsParsed = UpdateBookingAssignmentParams.safeParse({ id: Number(req.params.id) });
  const bodyParsed = UpdateBookingAssignmentBody.safeParse(req.body);

  if (!paramsParsed.success || !bodyParsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const data = bodyParsed.data;

  const [row] = await db
    .update(bookingsTable)
    .set({
      vehicleNumber: data.vehicleNumber ?? null,
      vehicleModel: data.vehicleModel ?? null,
      rentalAmount: data.rentalAmount != null ? String(data.rentalAmount) : null,
      depositPaid: data.depositPaid != null ? String(data.depositPaid) : null,
      startDateTime: data.startDateTime ?? null,
      endDateTime: data.endDateTime ?? null,
      updatedAt: new Date(),
    })
    .where(eq(bookingsTable.id, paramsParsed.data.id))
    .returning();

  if (!row) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  res.json(formatBooking(row));
});

// GET /bookings/:id/pdf (returns PDF binary)
router.get("/bookings/:id/pdf", async (req, res) => {
  const parsed = GetBookingPdfParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [booking] = await db
    .select()
    .from(bookingsTable)
    .where(eq(bookingsTable.id, parsed.data.id))
    .limit(1);

  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  const includeSignature = !!booking.signatureData;
  const pdfBuffer = await generateRentalPdf(booking, includeSignature);

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `inline; filename="Rental-Agreement-${booking.bookingId}.pdf"`
  );
  res.send(pdfBuffer);
});

// POST /bookings/:id/signature
router.post("/bookings/:id/signature", async (req, res) => {
  const paramsParsed = SubmitSignatureParams.safeParse({ id: Number(req.params.id) });
  const bodyParsed = SubmitSignatureBody.safeParse(req.body);

  if (!paramsParsed.success || !bodyParsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const [booking] = await db
    .select()
    .from(bookingsTable)
    .where(eq(bookingsTable.id, paramsParsed.data.id))
    .limit(1);

  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  const [updated] = await db
    .update(bookingsTable)
    .set({
      signatureData: bodyParsed.data.signatureData,
      updatedAt: new Date(),
    })
    .where(eq(bookingsTable.id, paramsParsed.data.id))
    .returning();

  res.json(formatBooking(updated!));
});

// POST /bookings/:id/send-email (admin only)
router.post("/bookings/:id/send-email", async (req, res) => {
  const email = requireAuth(req, res);
  if (!email) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const paramsParsed = SendBookingEmailParams.safeParse({ id: Number(req.params.id) });
  const bodyParsed = SendBookingEmailBody.safeParse(req.body);

  if (!paramsParsed.success || !bodyParsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const [booking] = await db
    .select()
    .from(bookingsTable)
    .where(eq(bookingsTable.id, paramsParsed.data.id))
    .limit(1);

  if (!booking) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }

  const type = bodyParsed.data.type;
  const pdfBuffer = await generateRentalPdf(booking, type === "signed");

  if (type === "agreement") {
    await sendRentalAgreementEmail(
      booking.customerEmail,
      booking.customerName,
      booking.bookingId,
      pdfBuffer
    );
    await db
      .update(bookingsTable)
      .set({ emailSent: true, updatedAt: new Date() })
      .where(eq(bookingsTable.id, paramsParsed.data.id));
  } else {
    await sendSignedCopyEmail(
      booking.customerEmail,
      booking.customerName,
      booking.bookingId,
      pdfBuffer
    );
    await db
      .update(bookingsTable)
      .set({ signedEmailSent: true, updatedAt: new Date() })
      .where(eq(bookingsTable.id, paramsParsed.data.id));
  }

  res.json({ success: true, message: `${type === "agreement" ? "Agreement" : "Signed copy"} email sent to ${booking.customerEmail}` });
});

export default router;
