import type { Request } from "express";
import { clerkClient, getAuth } from "@clerk/express";
import { eq } from "drizzle-orm";
import { db, usersTable, workshopsTable } from "@workspace/db";
import { HttpError } from "./http";

export type User = typeof usersTable.$inferSelect;
export type Role = NonNullable<User["role"]>;
export const isDev = process.env.NODE_ENV === "development";

const adminEmails = () =>
  (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);

export async function currentUser(req: Request): Promise<User> {
  const clerkId = getAuth(req).userId;
  if (!clerkId) throw new HttpError(401, "سجّل الدخول أولاً");
  let [user] = await db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId));
  if (!user) {
    const profile = await clerkClient.users.getUser(clerkId);
    const primary = profile.primaryEmailAddress;
    await db
      .insert(usersTable)
      .values({
        clerkId,
        name: [profile.firstName, profile.lastName].filter(Boolean).join(" "),
        // Only verified addresses are stored, because they can grant admin access.
        email: primary?.verification?.status === "verified" ? primary.emailAddress.toLowerCase() : null,
      })
      .onConflictDoNothing();
    [user] = await db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId));
  }
  if (user!.role !== "admin" && user!.email && adminEmails().includes(user!.email)) {
    [user] = await db.update(usersTable).set({ role: "admin" }).where(eq(usersTable.id, user!.id)).returning();
  }
  return user!;
}

export async function requireRole(req: Request, role: Role): Promise<User> {
  const user = await currentUser(req);
  if (user.role !== role) throw new HttpError(403, "ليست لديك صلاحية لهذا الإجراء");
  return user;
}

export async function myWorkshop(req: Request) {
  const user = await requireRole(req, "workshop");
  const [workshop] = await db.select().from(workshopsTable).where(eq(workshopsTable.ownerId, user.id));
  if (!workshop) throw new HttpError(404, "لا توجد ورشة مرتبطة بحسابك");
  return { user, workshop };
}
