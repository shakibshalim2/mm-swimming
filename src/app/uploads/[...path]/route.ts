import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { resolveUploadPath } from "@/lib/storage";

const TYPES: Record<string, string> = {
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

const headersFor = (type: string, length: number) => ({
  "Content-Type": type,
  "Content-Length": String(length),
  // Uploaded files get unique names, so they never change
  "Cache-Control": "public, max-age=31536000, immutable",
  "X-Content-Type-Options": "nosniff",
  "Accept-Ranges": "bytes",
});

/**
 * Serves uploaded images and product videos from the VPS disk (UPLOAD_DIR).
 * In production Nginx serves this folder directly; this route is the fallback.
 * Videos answer Range requests so the player can seek.
 */
export async function GET(request: Request, ctx: RouteContext<"/uploads/[...path]">) {
  const { path: segments } = await ctx.params;
  const filePath = resolveUploadPath(segments);
  const type = filePath ? TYPES[path.extname(filePath).toLowerCase()] : undefined;
  if (!filePath || !type || path.basename(filePath).startsWith(".")) return new Response("Not found", { status: 404 });

  try {
    const info = await stat(filePath);
    if (!info.isFile()) return new Response("Not found", { status: 404 });

    if (type.startsWith("video/")) {
      const range = request.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
      if (range && (range[1] || range[2])) {
        let start = range[1] ? Number(range[1]) : info.size - Number(range[2]);
        let end = range[1] && range[2] ? Number(range[2]) : info.size - 1;
        start = Math.max(0, start);
        end = Math.min(end, info.size - 1);
        if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${info.size}` } });
        const stream = Readable.toWeb(createReadStream(filePath, { start, end })) as ReadableStream;
        return new Response(stream, { status: 206, headers: { ...headersFor(type, end - start + 1), "Content-Range": `bytes ${start}-${end}/${info.size}` } });
      }
      return new Response(Readable.toWeb(createReadStream(filePath)) as ReadableStream, { headers: headersFor(type, info.size) });
    }

    return new Response(await readFile(filePath), { headers: headersFor(type, info.size) });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
