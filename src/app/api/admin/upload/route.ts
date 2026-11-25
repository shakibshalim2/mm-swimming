import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { getCurrentAdmin } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { uploadRoot, uploadUrl } from "@/lib/storage";

const MAX_BYTES = 8 * 1024 * 1024;

// ?folder=… → where the file goes, who may upload it, and the largest side in pixels
const FOLDERS = {
  products: { permission: "products", size: 1200 },
  gallery: { permission: "pages", size: 1800 },
} as const;

/**
 * Admin image upload (one file per request).
 * Every file is decoded and re-encoded as WebP, so only real images are stored.
 */
export async function POST(request: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const folderName = new URL(request.url).searchParams.get("folder") ?? "products";
  if (!(folderName in FOLDERS)) return Response.json({ error: "Unknown folder" }, { status: 400 });
  const folder = FOLDERS[folderName as keyof typeof FOLDERS];
  if (!hasPermission(admin, folder.permission)) return Response.json({ error: "Forbidden" }, { status: 403 });

  // Same-origin check against cross-site form posts
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && host && new URL(origin).host !== host) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  // Reject oversized uploads before reading the body into memory
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BYTES + 64 * 1024) {
    return Response.json({ error: "ছবি ৮ MB এর কম হতে হবে" }, { status: 413 });
  }

  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("file");
  } catch {
    return Response.json({ error: "Invalid upload" }, { status: 400 });
  }
  if (!(file instanceof File)) return Response.json({ error: "No file" }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "ছবি ৮ MB এর কম হতে হবে" }, { status: 413 });

  try {
    const input = Buffer.from(await file.arrayBuffer());
    const meta = await sharp(input, { limitInputPixels: 50_000_000 }).metadata();
    if (!meta.width || !meta.height) throw new Error("not an image");

    const dir = path.join(/*turbopackIgnore: true*/ uploadRoot(), folderName);
    await mkdir(dir, { recursive: true });
    const name = `${randomUUID()}.webp`;
    await sharp(input, { limitInputPixels: 50_000_000 })
      .rotate()
      .resize(folder.size, folder.size, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(path.join(dir, name));

    return Response.json({ url: uploadUrl(`${folderName}/${name}`) });
  } catch {
    return Response.json({ error: "এটি সঠিক ছবি নয় (JPG, PNG, WebP দিন)" }, { status: 400 });
  }
}
