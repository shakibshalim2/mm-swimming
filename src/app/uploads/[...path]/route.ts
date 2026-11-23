import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { resolveUploadPath } from "@/lib/storage";

const TYPES: Record<string, string> = {
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".avif": "image/avif",
};

/**
 * Serves uploaded images from the VPS disk (UPLOAD_DIR).
 * In production Nginx can serve this folder directly; this route is the fallback.
 */
export async function GET(_request: Request, ctx: RouteContext<"/uploads/[...path]">) {
  const { path: segments } = await ctx.params;
  const filePath = resolveUploadPath(segments);
  const type = filePath ? TYPES[path.extname(filePath).toLowerCase()] : undefined;
  if (!filePath || !type) return new Response("Not found", { status: 404 });

  try {
    const info = await stat(filePath);
    if (!info.isFile()) return new Response("Not found", { status: 404 });
    const body = await readFile(filePath);
    return new Response(body, {
      headers: {
        "Content-Type": type,
        "Content-Length": String(info.size),
        // Uploaded files get unique names, so they never change
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
