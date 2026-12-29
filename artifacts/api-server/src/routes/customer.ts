import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db, bookingsTable, reviewsTable, servicesTable, usersTable, vehiclesTable, workshopsTable } from "@workspace/db";
import {
  CreateVehicleBody, CreateVehicleResponse, DeleteVehicleParams, GetWorkshopParams, GetWorkshopResponse,
  ListVehiclesResponse, ListWorkshopsQueryParams, ListWorkshopsResponse, UpdateVehicleBody,
  UpdateVehicleParams, UpdateVehicleResponse,
} from "@workspace/api-zod";
import { requireRole } from "../lib/auth";
import { HttpError, parse } from "../lib/http";
import { workshopViews } from "../lib/views";

const router: IRouter = Router();

router.get("/workshops", async (req, res): Promise<void> => {
  const { search } = parse(ListWorkshopsQueryParams, req.query);
  const [workshops, services] = await Promise.all([
    workshopViews(eq(workshopsTable.status, "approved")),
    db.select().from(servicesTable).where(eq(servicesTable.active, true)),
  ]);
  const q = search?.trim().toLowerCase();
  const matches = q
    ? workshops.filter((w) =>
        [w.name, w.city, w.address, w.specialty, ...services.filter((s) => s.workshopId === w.id).map((s) => s.name)]
          .some((text) => text.toLowerCase().includes(q)))
    : workshops;
  res.json(ListWorkshopsResponse.parse(matches));
});

router.get("/workshops/:workshopId", async (req, res): Promise<void> => {
  const { workshopId } = parse(GetWorkshopParams, req.params);
  const [workshop] = await workshopViews(and(eq(workshopsTable.id, workshopId), eq(workshopsTable.status, "approved")));
  if (!workshop) throw new HttpError(404, "الورشة غير موجودة");
  const services = await db.select().from(servicesTable)
    .where(and(eq(servicesTable.workshopId, workshopId), eq(servicesTable.active, true)));
  const reviews = await db
    .select({ r: reviewsTable, name: usersTable.name })
    .from(reviewsTable)
    .innerJoin(bookingsTable, eq(reviewsTable.bookingId, bookingsTable.id))
    .innerJoin(usersTable, eq(bookingsTable.userId, usersTable.id))
    .where(eq(bookingsTable.workshopId, workshopId))
    .orderBy(desc(reviewsTable.createdAt));
  res.json(GetWorkshopResponse.parse({
    workshop, services,
    reviews: reviews.map(({ r, name }) => ({ ...r, customerName: name.split(" ")[0] ?? "" })),
  }));
});

router.get("/vehicles", async (req, res): Promise<void> => {
  const user = await requireRole(req, "customer");
  const rows = await db.select().from(vehiclesTable).where(eq(vehiclesTable.userId, user.id));
  res.json(ListVehiclesResponse.parse(rows));
});

router.post("/vehicles", async (req, res): Promise<void> => {
  const user = await requireRole(req, "customer");
  const body = parse(CreateVehicleBody, req.body);
  const [row] = await db.insert(vehiclesTable).values({ ...body, userId: user.id }).returning();
  res.status(201).json(CreateVehicleResponse.parse(row));
});

router.patch("/vehicles/:vehicleId", async (req, res): Promise<void> => {
  const user = await requireRole(req, "customer");
  const { vehicleId } = parse(UpdateVehicleParams, req.params);
  const body = parse(UpdateVehicleBody, req.body);
  const [row] = await db.update(vehiclesTable).set(body)
    .where(and(eq(vehiclesTable.id, vehicleId), eq(vehiclesTable.userId, user.id))).returning();
  if (!row) throw new HttpError(404, "السيارة غير موجودة");
  res.json(UpdateVehicleResponse.parse(row));
});

router.delete("/vehicles/:vehicleId", async (req, res): Promise<void> => {
  const user = await requireRole(req, "customer");
  const { vehicleId } = parse(DeleteVehicleParams, req.params);
  await db.delete(vehiclesTable).where(and(eq(vehiclesTable.id, vehicleId), eq(vehiclesTable.userId, user.id)));
  res.sendStatus(204);
});

export default router;
