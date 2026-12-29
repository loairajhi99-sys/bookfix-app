import { Router, type IRouter, type Request } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db, bookingsTable, complaintsTable, reviewsTable, usersTable, workshopsTable } from "@workspace/db";
import {
  GetAdminSummaryResponse, ListAdminWorkshopsQueryParams, ListAdminWorkshopsResponse, ListCommissionsResponse,
  ListComplaintsResponse, ListUsersResponse, ResolveComplaintBody, ResolveComplaintParams,
  ResolveComplaintResponse, SetWorkshopCommissionBody, SetWorkshopStatusBody, SetWorkshopStatusParams,
  SettleCommissionParams, SettleCommissionResponse, SetWorkshopStatusResponse,
} from "@workspace/api-zod";
import { requireRole } from "../lib/auth";
import { HttpError, parse } from "../lib/http";
import { bookingViews, workshopViews } from "../lib/views";

const router: IRouter = Router();
const admin = (req: Request) => requireRole(req, "admin");

router.get("/admin/summary", async (req, res): Promise<void> => {
  await admin(req);
  const [users, workshops, bookings, reviews, complaints] = await Promise.all([
    db.select().from(usersTable),
    db.select().from(workshopsTable),
    bookingViews(),
    db.select().from(reviewsTable),
    db.select().from(complaintsTable).where(eq(complaintsTable.status, "open")),
  ]);
  const completed = bookings.filter((b) => b.status === "completed");
  const closed = bookings.filter((b) => ["completed", "cancelled", "rejected"].includes(b.status));
  const services = new Map<string, number>();
  for (const b of bookings) services.set(b.serviceName, (services.get(b.serviceName) ?? 0) + 1);
  res.json(GetAdminSummaryResponse.parse({
    customers: users.filter((u) => u.role === "customer").length,
    workshops: workshops.filter((w) => w.status === "approved").length,
    pendingWorkshops: workshops.filter((w) => w.status === "pending").length,
    bookings: bookings.length,
    activeBookings: bookings.length - closed.length,
    completedBookings: completed.length,
    rejectedBookings: bookings.filter((b) => b.status === "rejected").length,
    revenue: completed.reduce((s, b) => s + (b.finalPrice ?? 0), 0),
    commissionTotal: completed.reduce((s, b) => s + (b.commissionAmount ?? 0), 0),
    commissionOutstanding: workshops.reduce((s, w) => s + w.outstandingBalance, 0),
    completionRate: closed.length ? Math.round((completed.length / closed.length) * 100) : 0,
    ratingAvg: reviews.length ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10 : null,
    openComplaints: complaints.length,
    topServices: [...services].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 5),
    recent: bookings.slice(0, 6),
  }));
});

router.get("/admin/workshops", async (req, res): Promise<void> => {
  await admin(req);
  const { status } = parse(ListAdminWorkshopsQueryParams, req.query);
  const rows = await workshopViews(status ? eq(workshopsTable.status, status) : undefined);
  res.json(ListAdminWorkshopsResponse.parse(rows));
});

async function updateWorkshop(id: number, values: Partial<typeof workshopsTable.$inferInsert>) {
  const [row] = await db.update(workshopsTable).set(values).where(eq(workshopsTable.id, id)).returning();
  if (!row) throw new HttpError(404, "الورشة غير موجودة");
  const [view] = await workshopViews(eq(workshopsTable.id, id));
  return SetWorkshopStatusResponse.parse(view);
}

router.post("/admin/workshops/:workshopId/status", async (req, res): Promise<void> => {
  await admin(req);
  const { workshopId } = parse(SetWorkshopStatusParams, req.params);
  const { status } = parse(SetWorkshopStatusBody, req.body);
  res.json(await updateWorkshop(workshopId, { status }));
});

router.patch("/admin/workshops/:workshopId/commission", async (req, res): Promise<void> => {
  await admin(req);
  const { workshopId } = parse(SetWorkshopStatusParams, req.params);
  const body = parse(SetWorkshopCommissionBody, req.body);
  if (body.commissionType === "percentage" && body.commissionValue > 100) {
    throw new HttpError(400, "النسبة لا يمكن أن تتجاوز 100%");
  }
  res.json(await updateWorkshop(workshopId, body));
});

async function commissions() {
  const [workshops, completed] = await Promise.all([
    db.select().from(workshopsTable),
    db.select().from(bookingsTable).where(eq(bookingsTable.status, "completed")),
  ]);
  return workshops.map((w) => {
    const rows = completed.filter((b) => b.workshopId === w.id);
    return {
      workshopId: w.id, workshopName: w.name, commissionType: w.commissionType,
      commissionValue: w.commissionValue, completedCount: rows.length,
      totalCommission: rows.reduce((s, b) => s + (b.commissionAmount ?? 0), 0),
      outstandingBalance: w.outstandingBalance,
    };
  });
}

router.get("/admin/commissions", async (req, res): Promise<void> => {
  await admin(req);
  res.json(ListCommissionsResponse.parse(await commissions()));
});

router.post("/admin/commissions/:workshopId/settle", async (req, res): Promise<void> => {
  await admin(req);
  const { workshopId } = parse(SettleCommissionParams, req.params);
  await db.transaction(async (tx) => {
    // Lock the workshop row so a job completing right now isn't wiped from the balance.
    const [w] = await tx.select().from(workshopsTable).where(eq(workshopsTable.id, workshopId)).for("update");
    if (!w) throw new HttpError(404, "الورشة غير موجودة");
    await tx.update(bookingsTable).set({ commissionSettled: true })
      .where(and(eq(bookingsTable.workshopId, workshopId), eq(bookingsTable.status, "completed")));
    await tx.update(workshopsTable).set({ outstandingBalance: 0 }).where(eq(workshopsTable.id, workshopId));
  });
  res.json(SettleCommissionResponse.parse((await commissions()).find((c) => c.workshopId === workshopId)));
});

router.get("/admin/users", async (req, res): Promise<void> => {
  await admin(req);
  const [users, bookings] = await Promise.all([
    db.select().from(usersTable).orderBy(desc(usersTable.createdAt)),
    db.select().from(bookingsTable),
  ]);
  res.json(ListUsersResponse.parse(users.map((u) => {
    const mine = bookings.filter((b) => b.userId === u.id);
    return { ...u, bookingCount: mine.length, completedCount: mine.filter((b) => b.status === "completed").length };
  })));
});

async function complaints(id?: number) {
  const rows = await db
    .select({ c: complaintsTable, customerName: usersTable.name, workshopName: workshopsTable.name })
    .from(complaintsTable)
    .innerJoin(bookingsTable, eq(complaintsTable.bookingId, bookingsTable.id))
    .innerJoin(usersTable, eq(bookingsTable.userId, usersTable.id))
    .innerJoin(workshopsTable, eq(bookingsTable.workshopId, workshopsTable.id))
    .where(id ? eq(complaintsTable.id, id) : undefined)
    .orderBy(desc(complaintsTable.createdAt));
  return rows.map(({ c, ...names }) => ({ ...c, ...names }));
}

router.get("/admin/complaints", async (req, res): Promise<void> => {
  await admin(req);
  res.json(ListComplaintsResponse.parse(await complaints()));
});

router.post("/admin/complaints/:complaintId/resolve", async (req, res): Promise<void> => {
  await admin(req);
  const { complaintId } = parse(ResolveComplaintParams, req.params);
  const { resolution } = parse(ResolveComplaintBody, req.body);
  await db.update(complaintsTable).set({ status: "resolved", resolution }).where(eq(complaintsTable.id, complaintId));
  const [row] = await complaints(complaintId);
  if (!row) throw new HttpError(404, "الشكوى غير موجودة");
  res.json(ResolveComplaintResponse.parse(row));
});

export default router;
