/** Social networks the admin can link from Admin → Settings (each with its own on/off switch). */
export const SOCIAL_PLATFORMS = [
  { id: "facebook", label: "Facebook", hosts: ["facebook.com", "fb.com", "fb.me"], example: "https://facebook.com/yourpage" },
  { id: "messenger", label: "Messenger", hosts: ["m.me", "messenger.com"], example: "https://m.me/yourpage" },
  { id: "youtube", label: "YouTube", hosts: ["youtube.com", "youtu.be"], example: "https://youtube.com/@yourchannel" },
  { id: "instagram", label: "Instagram", hosts: ["instagram.com"], example: "https://instagram.com/yourname" },
  { id: "tiktok", label: "TikTok", hosts: ["tiktok.com"], example: "https://tiktok.com/@yourname" },
  { id: "x", label: "X (Twitter)", hosts: ["x.com", "twitter.com"], example: "https://x.com/yourname" },
  { id: "pinterest", label: "Pinterest", hosts: ["pinterest.com", "pin.it"], example: "https://pinterest.com/yourname" },
  { id: "threads", label: "Threads", hosts: ["threads.net", "threads.com"], example: "https://threads.net/@yourname" },
] as const;

export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number]["id"];
export type SocialLink = { platform: SocialPlatform; url: string; enabled: boolean };

export const isSocialPlatform = (v: unknown): v is SocialPlatform => SOCIAL_PLATFORMS.some((p) => p.id === v);

/** True when the URL is https and on one of the platform's own domains. */
export function isPlatformUrl(platform: SocialPlatform, url: string): boolean {
  try {
    const u = new URL(url);
    const hosts = SOCIAL_PLATFORMS.find((p) => p.id === platform)?.hosts ?? [];
    return u.protocol === "https:" && hosts.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

/** Reads the saved JSON safely; the old single Facebook field is used if nothing else is saved. */
export function parseSocialLinks(raw: unknown, legacyFacebook?: string | null): SocialLink[] {
  const list = Array.isArray(raw)
    ? raw.flatMap((r): SocialLink[] =>
        r && typeof r === "object" && isSocialPlatform((r as SocialLink).platform) && typeof (r as SocialLink).url === "string"
          ? [{ platform: (r as SocialLink).platform, url: (r as SocialLink).url, enabled: !!(r as SocialLink).enabled }]
          : [],
      )
    : [];
  if (!list.length && legacyFacebook) list.push({ platform: "facebook", url: legacyFacebook, enabled: true });
  return list;
}
