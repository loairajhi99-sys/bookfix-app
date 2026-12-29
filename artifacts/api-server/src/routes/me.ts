import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, servicesTable, usersTable, workshopsTable } from "@workspace/db";
import { CompleteOnboardingBody, GetMeResponse, SwitchDevRoleBody, UpdateProfileBody } from "@workspace/api-zod";
import { currentUser, isDev, type User } from "../lib/auth";
import { HttpError, parse } from "../lib/http";

const router: IRouter = Router();

async function me(user: User) {
  const [workshop] = await db.select({ id: workshopsTable.id }).from(workshopsTable).where(eq(workshopsTable.ownerId, user.id));
  return GetMeResponse.parse({
    ...user,
    workshopId: workshop?.id ?? null,
    devRoleSwitch: isDev,
    photoUploadsEnabled: Boolean(process.env.PRIVATE_OBJECT_DIR),
  });
}

router.get("/me", async (req, res): Promise<void> => {
  res.json(await me(await currentUser(req)));
});

router.patch("/me", async (req, res): Promise<void> => {
  const user = await currentUser(req);
  const body = parse(UpdateProfileBody, req.body);
  const [updated] = await db.update(usersTable).set(body).where(eq(usersTable.id, user.id)).returning();
  res.json(await me(updated!));
});

router.post("/me/onboarding", async (req, res): Promise<void> => {
  const user = await currentUser(req);
  const { role, name, phone, workshop } = parse(CompleteOnboardingBody, req.body);
  if (user.role) throw new HttpError(409, "تم إعداد حسابك مسبقاً");
  if (role === "workshop" && !workshop) throw new HttpError(400, "أدخل بيانات الورشة");
  const updated = await db.transaction(async (tx) => {
    const [row] = await tx.update(usersTable).set({ role, name, phone }).where(eq(usersTable.id, user.id)).returning();
    if (role === "workshop") {
      await tx.insert(workshopsTable).values({ ...workshop!, ownerId: user.id }).onConflictDoNothing();
    }
    return row!;
  });
  res.json(await me(updated));
});

// Preview-only helper so one tester can try all three interfaces.
router.post("/me/dev-role", async (req, res): Promise<void> => {
  if (!isDev) throw new HttpError(404, "غير متاح");
  const user = await currentUser(req);
  const { role } = parse(SwitchDevRoleBody, req.body);
  const [updated] = await db
    .update(usersTable)
    .set({ role, name: user.name || "مستخدم تجريبي", phone: user.phone ?? "0500000000" })
    .where(eq(usersTable.id, user.id))
    .returning();
  if (role === "workshop") {
    const [created] = await db
      .insert(workshopsTable)
      .values({
        ownerId: user.id, name: "ورشتي التجريبية", phone: "0500000000", crNumber: "0000000000",
        city: "الرياض", address: "عنوان تجريبي", specialty: "صيانة عامة",
        description: "ورشة تجريبية لتجربة المنصة.", workingHours: "السبت - الخميس، 8 ص - 8 م",
        status: "approved",
      })
      .onConflictDoNothing()
      .returning();
    if (created) {
      await db.insert(servicesTable).values([
        { workshopId: created.id, name: "تغيير زيت وفلتر", basePrice: 150, durationMinutes: 30 },
        { workshopId: created.id, name: "فحص شامل", basePrice: 100, durationMinutes: 60 },
      ]);
    }
  }
  res.json(await me(updated!));
});

export default router;
