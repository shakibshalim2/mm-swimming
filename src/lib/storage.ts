import path from "node:path";

/**
 * Uploaded files live on the server's disk (the VPS), outside the code folder,
 * and are served by the /uploads/[...path] route.
 * (turbopackIgnore: the folder is only known at runtime, don't bundle it.)
 */
export function uploadRoot(): string {
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.UPLOAD_DIR || "./storage/uploads");
}

export const UPLOAD_URL_PREFIX = "/uploads";

/** Public URL for a file stored under the upload root, e.g. products/a.webp */
export function uploadUrl(relativePath: string): string {
  return `${UPLOAD_URL_PREFIX}/${relativePath.split(path.sep).join("/")}`;
}

/**
 * Resolves /uploads/... path segments to an absolute file path.
 * Returns null if the result would escape the upload folder.
 */
export function resolveUploadPath(segments: string[]): string | null {
  const root = uploadRoot();
  const target = path.resolve(/*turbopackIgnore: true*/ root, ...segments);
  if (target !== root && target.startsWith(root + path.sep)) return target;
  return null;
}
