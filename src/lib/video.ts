/** YouTube video id from a watch / youtu.be / shorts / embed link, or null. */
export function youtubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = url.trim().match(/^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?:[?&#/].*)?$/);
  return m ? m[1] : null;
}

/** A product video saved on our own disk. */
export const isUploadedVideo = (url: string | null | undefined) => !!url && /^\/uploads\/videos\/[a-f0-9-]{36}\.(mp4|webm)$/.test(url);
