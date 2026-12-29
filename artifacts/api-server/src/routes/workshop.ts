import { Router, type IRouter } from "express";
import { and, eq } from "drizzle-orm";
import { db, bookingsTable, servicesTable, workshopsTable } from "@workspace/db";
import {
  CreateServiceBody, CreateServiceResponse, DeleteServiceParams, GetMyWorkshopResponse,
  GetWorkshopSummaryResponse, ListMyServicesResponse, UpdateMyWorkshopBody, UpdateServiceBody,
  UpdateServiceParams, UpdateServiceResponse,
} from "@workspace/api-zod";
import { myWorkshop } from "../lib/auth";
import { HttpError, parse } from "../lib/http";
import { bookingViews, workshopViews } from "../lib/views";
import { riyadhPeriods } from "../lib/time";

const router: IRouter = Router();

async function account(id: number) {
  const [row] = await workshopViews(eq(workshopsTable.id, id));
  return GetMyWorkshopResponse.parse(row);
}

router.get("/workshop/profile", async (req, res): Promise<void> => {
  const { workshop } = await myWorkshop(req);
  res.json(await account(workshop.id));
});

router.patch("/workshop/profile", async (req, res): Promise<void> => {
  const { workshop } = await myWorkshop(req);
  const body = parse(UpdateMyWorkshopBody, req.body);
  // A changed commercial register, or a resubmitted rejection, needs verification again.
  const reverify = workshop.status === "rejected" || (workshop.status === "approved" && body.crNumber !== workshop.crNumber);
  await db.update(workshopsTable).set({ ...body, ...(reverify ? { status: "pending" as const } : {}) })
    .where(eq(workshopsTable.id, workshop.id));
  res.json(await account(workshop.id));
});

router.get("/workshop/summary", async (req, res): Promise<void> => {
  const { workshop } = await myWorkshop(req);
  const [bookings, info] = await Promise.all([
    bookingViews(eq(bookingsTable.workshopId, workshop.id)),
    account(workshop.id),
  ]);
  const n = (status: string) => bookings.filter((b) => b.status === status).length;
  const periods = riyadhPeriods();
  const earned = (since: Date) => bookings
    .filter((b) => b.completedAt && b.completedAt >= since)
    .reduce((sum, b) => sum + (b.finalPrice ?? 0), 0);
  res.json(GetWorkshopSummaryResponse.parse({
    newRequests: n("pending"), quoted: n("quote_sent"), upcoming: n("accepted"),
    inProgress: n("in_progress"), completed: n("completed"),
    earningsToday: earned(periods.day), earningsWeek: earned(periods.week),
    earningsMonth: earned(periods.month), earningsTotal: earned(new Date(0)),
    commissionOwed: workshop.outstandingBalance, ratingAvg: info.ratingAvg,
    reviewCount: info.reviewCount, status: workshop.status, recent: bookings.slice(0, 5),
  }));
});

router.get("/workshop/services", async (req, res): Promise<void> => {
  const { workshop } = await myWorkshop(req);
  const rows = await db.select().from(servicesTable).where(eq(servicesTable.workshopId, workshop.id)).orderBy(servicesTable.id);
  res.json(ListMyServicesResponse.parse(rows));
});

router.post("/workshop/services", async (req, res): Promise<void> => {
  const { workshop } = await myWorkshop(req);
  const body = parse(CreateServiceBody, req.body);
  const [row] = await db.insert(servicesTable).values({ ...body, workshopId: workshop.id }).returning();
  res.status(201).json(CreateServiceResponse.parse(row));
});

router.patch("/workshop/services/:serviceId", async (req, res): Promise<void> => {
  const { workshop } = await myWorkshop(req);
  const { serviceId } = parse(UpdateServiceParams, req.params);
  const body = parse(UpdateServiceBody, req.body);
  const [row] = await db.update(servicesTable).set(body)
    .where(and(eq(servicesTable.id, serviceId), eq(servicesTable.workshopId, workshop.id))).returning();
  if (!row) throw new HttpError(404, "الخدمة غير موجودة");
  res.json(UpdateServiceResponse.parse(row));
});

router.delete("/workshop/services/:serviceId", async (req, res): Promise<void> => {
  const { workshop } = await myWorkshop(req);
  const { serviceId } = parse(DeleteServiceParams, req.params);
  await db.delete(servicesTable).where(and(eq(servicesTable.id, serviceId), eq(servicesTable.workshopId, workshop.id)));
  res.sendStatus(204);
});

export default router;
