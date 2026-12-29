import { Router, type IRouter, type Request } from "express";
import { and, eq, inArray, sql, arrayOverlaps, type SQL } from "drizzle-orm";
import { db, bookingsTable, complaintsTable, reviewsTable, servicesTable, uploadsTable, vehiclesTable, workshopsTable } from "@workspace/db";
import {
  AcceptQuoteBody, CompleteBookingBody, CreateBookingBody, CreateBookingResponse, FileComplaintBody,
  GetBookingParams, GetBookingResponse, ListBookingsQueryParams, ListBookingsResponse, QuoteBookingBody,
  RejectBookingBody, ReviewBookingBody,
} from "@workspace/api-zod";
import { currentUser, isDev, myWorkshop, requireRole } from "../lib/auth";
import { HttpError, parse } from "../lib/http";
import { bookingViews } from "../lib/views";

const router: IRouter = Router();
type Status = (typeof bookingsTable.$inferSelect)["status"];
const bookingId = (req: Request) => parse(GetBookingParams, req.params).bookingId;

async function scope(req: Request): Promise<SQL | undefined> {
  const user = await currentUser(req);
  if (user.role === "admin") return undefined;
  if (user.role === "customer") return eq(bookingsTable.userId, user.id);
  const { workshop } = await myWorkshop(req);
  return eq(bookingsTable.workshopId, workshop.id);
}

async function view(id: number) {
  const [row] = await bookingViews(eq(bookingsTable.id, id));
  return GetBookingResponse.parse(row);
}

/** Atomic status change: applies only if the booking is still in an allowed state. */
async function transition(id: number, owner: SQL, from: Status[], values: Partial<typeof bookingsTable.$inferInsert>) {
  const [row] = await db.update(bookingsTable).set(values)
    .where(and(eq(bookingsTable.id, id), owner, inArray(bookingsTable.status, from))).returning();
  if (!row) throw new HttpError(409, "لا يمكن تنفيذ هذا الإجراء على الطلب بحالته الحالية");
  return row;
}

function future(date: Date) {
  if (date.getTime() < Date.now()) throw new HttpError(400, "اختر موعداً في المستقبل");
  return date;
}

router.get("/bookings", async (req, res): Promise<void> => {
  const where = await scope(req);
  const { status } = parse(ListBookingsQueryParams, req.query);
  const rows = await bookingViews(and(where, status ? eq(bookingsTable.status, status) : undefined));
  res.json(ListBookingsResponse.parse(rows));
});

router.get("/bookings/:bookingId", async (req, res): Promise<void> => {
  const [row] = await bookingViews(and(await scope(req), eq(bookingsTable.id, bookingId(req))));
  if (!row) throw new HttpError(404, "الطلب غير موجود");
  res.json(GetBookingResponse.parse(row));
});

router.post("/bookings", async (req, res): Promise<void> => {
  const user = await requireRole(req, "customer");
  const body = parse(CreateBookingBody, req.body);
  const [workshop] = await db.select().from(workshopsTable).where(eq(workshopsTable.id, body.workshopId));
  if (!workshop || workshop.status !== "approved") throw new HttpError(400, "الورشة غير متاحة للحجز");
  if (!isDev && workshop.ownerId === user.id) throw new HttpError(400, "لا يمكنك الحجز في ورشتك");
  const [service] = await db.select().from(servicesTable).where(and(
    eq(servicesTable.id, body.serviceId), eq(servicesTable.workshopId, workshop.id), eq(servicesTable.active, true)));
  if (!service) throw new HttpError(400, "الخدمة غير متاحة");
  const [vehicle] = await db.select().from(vehiclesTable)
    .where(and(eq(vehiclesTable.id, body.vehicleId), eq(vehiclesTable.userId, user.id)));
  if (!vehicle) throw new HttpError(400, "اختر سيارة من سياراتك");
  const photos = [...new Set(body.photos ?? [])];
  if (photos.length) {
    const owned = await db.select().from(uploadsTable)
      .where(and(inArray(uploadsTable.path, photos), eq(uploadsTable.userId, user.id)));
    const used = await db.select({ id: bookingsTable.id }).from(bookingsTable)
      .where(arrayOverlaps(bookingsTable.photos, photos));
    if (owned.length !== photos.length || used.length) throw new HttpError(400, "أعد رفع الصور");
  }
  const [created] = await db.insert(bookingsTable).values({
    userId: user.id,
    workshopId: workshop.id,
    serviceName: service.name,
    servicePrice: service.basePrice,
    vehicleName: `${vehicle.make} ${vehicle.model} ${vehicle.year}`,
    plateNumber: vehicle.plateNumber,
    description: body.description,
    preferredDate: future(body.preferredDate),
    photos,
  }).returning();
  const [row] = await bookingViews(eq(bookingsTable.id, created!.id));
  res.status(201).json(CreateBookingResponse.parse(row));
});

async function approvedWorkshop(req: Request) {
  const { workshop } = await myWorkshop(req);
  if (workshop.status !== "approved") throw new HttpError(403, "الورشة غير مفعّلة حالياً");
  return workshop;
}

router.post("/bookings/:bookingId/quote", async (req, res): Promise<void> => {
  const workshop = await approvedWorkshop(req);
  const id = bookingId(req);
  const body = parse(QuoteBookingBody, req.body);
  await transition(id, eq(bookingsTable.workshopId, workshop.id), ["pending"], {
    status: "quote_sent", estimatedPrice: body.estimatedPrice,
    quoteNote: body.note || null, quoteDuration: body.duration || null,
  });
  res.json(await view(id));
});

router.post("/bookings/:bookingId/accept", async (req, res): Promise<void> => {
  const user = await requireRole(req, "customer");
  const id = bookingId(req);
  const body = parse(AcceptQuoteBody, req.body);
  await transition(id, eq(bookingsTable.userId, user.id), ["quote_sent"], {
    status: "accepted", scheduledDate: future(body.scheduledDate),
  });
  res.json(await view(id));
});

router.post("/bookings/:bookingId/cancel", async (req, res): Promise<void> => {
  const user = await requireRole(req, "customer");
  const id = bookingId(req);
  await transition(id, eq(bookingsTable.userId, user.id), ["pending", "quote_sent", "accepted"], { status: "cancelled" });
  res.json(await view(id));
});

router.post("/bookings/:bookingId/reject", async (req, res): Promise<void> => {
  const { workshop } = await myWorkshop(req);
  const id = bookingId(req);
  const body = parse(RejectBookingBody, req.body ?? {});
  await transition(id, eq(bookingsTable.workshopId, workshop.id), ["pending"], {
    status: "rejected", rejectReason: body.reason || null,
  });
  res.json(await view(id));
});

router.post("/bookings/:bookingId/start", async (req, res): Promise<void> => {
  const workshop = await approvedWorkshop(req);
  const id = bookingId(req);
  await transition(id, eq(bookingsTable.workshopId, workshop.id), ["accepted"], { status: "in_progress" });
  res.json(await view(id));
});

router.post("/bookings/:bookingId/complete", async (req, res): Promise<void> => {
  const { workshop } = await myWorkshop(req);
  const id = bookingId(req);
  const body = parse(CompleteBookingBody, req.body);
  const raw = workshop.commissionType === "flat"
    ? workshop.commissionValue
    : (body.finalPrice * workshop.commissionValue) / 100;
  const commission = Math.round(raw * 100) / 100;
  await db.transaction(async (tx) => {
    const [row] = await tx.update(bookingsTable).set({
      status: "completed", finalPrice: body.finalPrice, commissionAmount: commission,
      repairNotes: body.repairNotes || null, completedAt: new Date(),
    }).where(and(eq(bookingsTable.id, id), eq(bookingsTable.workshopId, workshop.id), eq(bookingsTable.status, "in_progress")))
      .returning();
    if (!row) throw new HttpError(409, "لا يمكن إنهاء الطلب بحالته الحالية");
    await tx.update(workshopsTable)
      .set({ outstandingBalance: sql`${workshopsTable.outstandingBalance} + ${commission}` })
      .where(eq(workshopsTable.id, workshop.id));
  });
  res.json(await view(id));
});

async function ownBooking(req: Request) {
  const user = await requireRole(req, "customer");
  const [booking] = await db.select().from(bookingsTable)
    .where(and(eq(bookingsTable.id, bookingId(req)), eq(bookingsTable.userId, user.id)));
  if (!booking) throw new HttpError(404, "الطلب غير موجود");
  return booking;
}

router.post("/bookings/:bookingId/review", async (req, res): Promise<void> => {
  const booking = await ownBooking(req);
  const body = parse(ReviewBookingBody, req.body);
  if (booking.status !== "completed") throw new HttpError(409, "التقييم متاح بعد اكتمال الخدمة");
  const [row] = await db.insert(reviewsTable)
    .values({ bookingId: booking.id, rating: body.rating, comment: body.comment ?? "" })
    .onConflictDoNothing().returning();
  if (!row) throw new HttpError(409, "سبق أن قيّمت هذا الطلب");
  res.json(await view(booking.id));
});

router.post("/bookings/:bookingId/complaint", async (req, res): Promise<void> => {
  const booking = await ownBooking(req);
  const body = parse(FileComplaintBody, req.body);
  const [open] = await db.select().from(complaintsTable)
    .where(and(eq(complaintsTable.bookingId, booking.id), eq(complaintsTable.status, "open")));
  if (open) throw new HttpError(409, "لديك شكوى مفتوحة على هذا الطلب");
  await db.insert(complaintsTable).values({ bookingId: booking.id, message: body.message });
  res.json(await view(booking.id));
});

export default router;
