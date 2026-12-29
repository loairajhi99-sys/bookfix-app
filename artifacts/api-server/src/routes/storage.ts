import { Readable } from "node:stream";
import { Router, type IRouter } from "express";
import { and, arrayContains, eq } from "drizzle-orm";
import { db, bookingsTable, uploadsTable, workshopsTable } from "@workspace/db";
import { RequestUploadUrlBody, RequestUploadUrlResponse } from "@workspace/api-zod";
import { currentUser } from "../lib/auth";
import { HttpError, parse } from "../lib/http";
import { ObjectNotFoundError, ObjectStorageService } from "../lib/objectStorage";

const router: IRouter = Router();
const storage = new ObjectStorageService();
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

router.post("/storage/uploads/request-url", async (req, res): Promise<void> => {
  const user = await currentUser(req);
  const meta = parse(RequestUploadUrlBody, req.body);
  if (!process.env.PRIVATE_OBJECT_DIR) throw new HttpError(503, "رفع الصور غير مفعّل بعد");
  if (!IMAGE_TYPES.includes(meta.contentType) || meta.size > MAX_BYTES) {
    throw new HttpError(400, "ارفع صورة بصيغة JPG أو PNG أو WebP بحجم لا يتجاوز 5 ميجابايت");
  }
  const uploadURL = await storage.getObjectEntityUploadURL();
  const objectPath = storage.normalizeObjectEntityPath(uploadURL);
  await db.insert(uploadsTable).values({ path: objectPath, userId: user.id });
  res.json(RequestUploadUrlResponse.parse({ uploadURL, objectPath, metadata: meta }));
});

// Photos are private: visible to the uploader, the booked workshop and admins.
router.get("/storage/objects/*path", async (req, res): Promise<void> => {
  const user = await currentUser(req);
  const raw = (req.params as Record<string, string | string[]>)["path"]!;
  const objectPath = `/objects/${Array.isArray(raw) ? raw.join("/") : raw}`;
  const [upload] = await db.select().from(uploadsTable).where(eq(uploadsTable.path, objectPath));
  if (!upload) throw new HttpError(404, "الصورة غير موجودة");
  if (user.role !== "admin" && upload.userId !== user.id) {
    const [allowed] = await db.select({ id: bookingsTable.id }).from(bookingsTable)
      .innerJoin(workshopsTable, eq(bookingsTable.workshopId, workshopsTable.id))
      .where(and(eq(workshopsTable.ownerId, user.id), arrayContains(bookingsTable.photos, [objectPath])));
    if (!allowed) throw new HttpError(403, "ليست لديك صلاحية");
  }
  try {
    const response = await storage.downloadObject(await storage.getObjectEntityFile(objectPath));
    // The uploader chooses the stored type, so never serve anything but plain images.
    if (!IMAGE_TYPES.includes(response.headers.get("content-type") ?? "")) {
      throw new HttpError(415, "ملف غير مدعوم");
    }
    response.headers.forEach((value, key) => res.setHeader(key, value));
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (response.body) Readable.fromWeb(response.body as never).pipe(res);
    else res.end();
  } catch (error) {
    if (error instanceof ObjectNotFoundError) throw new HttpError(404, "الصورة غير موجودة");
    throw error;
  }
});

export default router;
