import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, rename, rm } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { getCurrentAdmin } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { uploadRoot, uploadUrl } from "@/lib/storage";

/**
 * Product video upload (MP4 / WebM, up to 60 MB), saved on the VPS disk under uploads/videos.
 * The browser sends the file itself as the request body; it is streamed to disk, never held in memory.
 * Lives outside /api/admin so the admin proxy doesn't buffer (and cut) large bodies; it checks the admin itself.
 */

export const MAX_VIDEO_BYTES = 60 * 1024 * 1024;
const TYPES = { "video/mp4": ".mp4", "video/webm": ".webm" } as const;

/** MP4: "ftyp" box at byte 4. WebM: EBML header 1A 45 DF A3. */
function looksLikeVideo(head: Buffer, ext: string): boolean {
  if (ext === ".mp4") return head.length >= 12 && head.subarray(4, 8).toString("latin1") === "ftyp";
  return head.length >= 4 && head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3;
}

export async function POST(request: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(admin, "products")) return Response.json({ error: "Forbidden" }, { status: 403 });

  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host) return Response.json({ error: "Forbidden" }, { status: 403 });

  const type = (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  const ext = TYPES[type as keyof typeof TYPES];
  if (!ext) return Response.json({ error: "শুধু MP4 বা WebM ভিডিও দেওয়া যাবে" }, { status: 415 });
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (!declared || declared > MAX_VIDEO_BYTES) return Response.json({ error: "ভিডিও ৬০ MB-এর কম হতে হবে" }, { status: 413 });
  if (!request.body) return Response.json({ error: "No file" }, { status: 400 });

  const dir = path.join(/*turbopackIgnore: true*/ uploadRoot(), "videos");
  await mkdir(dir, { recursive: true });
  const name = `${randomUUID()}${ext}`;
  const temp = path.join(/*turbopackIgnore: true*/ dir, `.${name}.part`);

  let size = 0;
  let head = Buffer.alloc(0);
  try {
    const counted = Readable.fromWeb(request.body as import("node:stream/web").ReadableStream<Uint8Array>);
    counted.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (head.length < 16) head = Buffer.concat([head, chunk]).subarray(0, 16);
      if (size > MAX_VIDEO_BYTES) counted.destroy(new Error("too large"));
    });
    await pipeline(counted, createWriteStream(temp, { flags: "wx" }));
    if (!looksLikeVideo(head, ext)) throw new Error("not a video");
    await rename(temp, path.join(/*turbopackIgnore: true*/ dir, name));
  } catch (e) {
    await rm(temp, { force: true });
    const msg = e instanceof Error && e.message === "too large" ? "ভিডিও ৬০ MB-এর কম হতে হবে" : e instanceof Error && e.message === "not a video" ? "ফাইলটি সঠিক ভিডিও নয়" : "আপলোড হয়নি, আবার চেষ্টা করুন";
    return Response.json({ error: msg }, { status: 400 });
  }
  return Response.json({ url: uploadUrl(`videos/${name}`) });
}
