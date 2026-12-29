import { and, count, desc, eq, inArray, min, avg, type SQL } from "drizzle-orm";
import { db, bookingsTable, complaintsTable, reviewsTable, servicesTable, usersTable, workshopsTable } from "@workspace/db";

export async function bookingViews(where?: SQL) {
  const rows = await db
    .select({ b: bookingsTable, w: workshopsTable, u: usersTable, r: reviewsTable })
    .from(bookingsTable)
    .innerJoin(workshopsTable, eq(bookingsTable.workshopId, workshopsTable.id))
    .innerJoin(usersTable, eq(bookingsTable.userId, usersTable.id))
    .leftJoin(reviewsTable, eq(reviewsTable.bookingId, bookingsTable.id))
    .where(where)
    .orderBy(desc(bookingsTable.createdAt));
  const ids = rows.map((row) => row.b.id);
  const open = ids.length
    ? await db.select({ id: complaintsTable.bookingId }).from(complaintsTable)
        .where(and(eq(complaintsTable.status, "open"), inArray(complaintsTable.bookingId, ids)))
    : [];
  const openIds = new Set(open.map((c) => c.id));
  return rows.map(({ b, w, u, r }) => ({
    ...b,
    workshopName: w.name,
    workshopPhone: w.phone,
    workshopAddress: w.address,
    workshopLat: w.lat,
    workshopLng: w.lng,
    customerName: u.name,
    customerPhone: u.phone,
    review: r ? { ...r, customerName: u.name.split(" ")[0] ?? "" } : null,
    hasOpenComplaint: openIds.has(b.id),
  }));
}

export async function workshopViews(where?: SQL) {
  const [rows, ratings, prices, bookings] = await Promise.all([
    db.select().from(workshopsTable).where(where).orderBy(desc(workshopsTable.createdAt)),
    db.select({ id: bookingsTable.workshopId, avg: avg(reviewsTable.rating), n: count() })
      .from(reviewsTable).innerJoin(bookingsTable, eq(reviewsTable.bookingId, bookingsTable.id))
      .groupBy(bookingsTable.workshopId),
    db.select({ id: servicesTable.workshopId, min: min(servicesTable.basePrice) })
      .from(servicesTable).where(eq(servicesTable.active, true)).groupBy(servicesTable.workshopId),
    db.select({ id: bookingsTable.workshopId, n: count() }).from(bookingsTable).groupBy(bookingsTable.workshopId),
  ]);
  return rows.map((w) => {
    const rating = ratings.find((r) => r.id === w.id);
    const price = prices.find((p) => p.id === w.id)?.min;
    return {
      ...w,
      ratingAvg: rating?.avg == null ? null : Math.round(Number(rating.avg) * 10) / 10,
      reviewCount: rating?.n ?? 0,
      minPrice: price == null ? null : Number(price),
      bookingCount: bookings.find((b) => b.id === w.id)?.n ?? 0,
    };
  });
}
