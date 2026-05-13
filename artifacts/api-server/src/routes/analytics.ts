import { Router } from "express";
import { desc, gte, lte, and, eq, sql } from "drizzle-orm";
import { db, bookingsTable } from "@workspace/db";
import { requireAuth } from "../lib/session";
import { GetRevenueAnalyticsQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/analytics/revenue", async (req, res) => {
  const email = requireAuth(req, res);
  if (!email) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const parsed = GetRevenueAnalyticsQueryParams.safeParse(req.query);
  const params = parsed.success ? parsed.data : {};

  const period = params.period ?? "monthly";

  const now = new Date();
  let dateFrom: Date | null = null;
  let dateTo: Date | null = null;

  if (params.dateFrom) dateFrom = new Date(params.dateFrom);
  if (params.dateTo) dateTo = new Date(params.dateTo);

  if (!dateFrom && !dateTo) {
    if (period === "daily") {
      dateFrom = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else if (period === "weekly") {
      dateFrom = new Date(now.getTime() - 12 * 7 * 24 * 60 * 60 * 1000);
    } else if (period === "monthly") {
      dateFrom = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    }
  }

  const conditions = [];
  if (dateFrom) conditions.push(gte(bookingsTable.createdAt, dateFrom));
  if (dateTo) {
    const to = new Date(dateTo);
    to.setHours(23, 59, 59);
    conditions.push(lte(bookingsTable.createdAt, to));
  }

  const rows = await db
    .select()
    .from(bookingsTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(bookingsTable.createdAt));

  const approvedRows = rows.filter((r) => ["approved", "active", "completed"].includes(r.status));

  const totalRevenue = approvedRows.reduce((sum, r) => sum + (r.rentalAmount ? Number(r.rentalAmount) : 0), 0);
  const totalBookings = approvedRows.length;

  type DataPoint = { label: string; revenue: number; bookings: number };
  const dataMap = new Map<string, DataPoint>();

  for (const row of approvedRows) {
    const d = new Date(row.createdAt);
    let label: string;
    if (period === "daily") {
      label = d.toLocaleDateString("en-MY", { day: "2-digit", month: "short" });
    } else if (period === "weekly") {
      const weekStart = new Date(d);
      weekStart.setDate(d.getDate() - d.getDay());
      label = weekStart.toLocaleDateString("en-MY", { day: "2-digit", month: "short" });
    } else {
      label = d.toLocaleDateString("en-MY", { month: "short", year: "numeric" });
    }

    const existing = dataMap.get(label) ?? { label, revenue: 0, bookings: 0 };
    existing.revenue += row.rentalAmount ? Number(row.rentalAmount) : 0;
    existing.bookings += 1;
    dataMap.set(label, existing);
  }

  const dataPoints = Array.from(dataMap.values());

  res.json({ totalRevenue, totalBookings, dataPoints });
});

router.get("/analytics/summary", async (req, res) => {
  const email = requireAuth(req, res);
  if (!email) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const rows = await db.select().from(bookingsTable).orderBy(desc(bookingsTable.createdAt));

  const totalBookings = rows.length;
  const pendingBookings = rows.filter((r) => r.status === "pending").length;
  const activeBookings = rows.filter((r) => r.status === "active").length;

  const approvedRows = rows.filter((r) => ["approved", "active", "completed"].includes(r.status));
  const totalRevenue = approvedRows.reduce((sum, r) => sum + (r.rentalAmount ? Number(r.rentalAmount) : 0), 0);
  const depositCollected = approvedRows.reduce((sum, r) => sum + (r.depositPaid ? Number(r.depositPaid) : 0), 0);

  const recentBookings = rows.slice(0, 5).map((b) => ({
    ...b,
    rentalAmount: b.rentalAmount != null ? Number(b.rentalAmount) : null,
    depositPaid: b.depositPaid != null ? Number(b.depositPaid) : null,
    createdAt: b.createdAt.toISOString(),
    updatedAt: b.updatedAt.toISOString(),
  }));

  res.json({
    totalBookings,
    pendingBookings,
    activeBookings,
    totalRevenue,
    depositCollected,
    recentBookings,
  });
});

export default router;
