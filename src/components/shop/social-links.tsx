import { connection } from "next/server";
import { SOCIAL_PLATFORMS, type SocialPlatform } from "@/config/social";
import { getSettings } from "@/lib/catalog";
import { SocialIcon } from "./social-icons";

const BRAND: Record<SocialPlatform, string> = {
  facebook: "#0866FF",
  messenger: "#0866FF",
  youtube: "#FF0000",
  instagram: "#E1306C",
  tiktok: "#000000",
  x: "#000000",
  pinterest: "#BD081C",
  threads: "#000000",
};

/** Social media icons switched on in Admin → Settings. Renders nothing when none are on. */
export async function SocialLinks({
  className,
  title,
}: {
  className?: string;
  title?: string;
}) {
  await connection();
  const { socials } = await getSettings();
  if (!socials.length) return null;
  return (
    <div className={className}>
      {title && (
        <p className="mb-2 font-bangla text-sm font-semibold text-muted-foreground">
          {title}
        </p>
      )}
      <ul className="flex flex-wrap gap-2.5" aria-label="Social media">
        {socials.map((s) => {
          const label =
            SOCIAL_PLATFORMS.find((p) => p.id === s.platform)?.label ??
            s.platform;
          return (
            <li key={s.platform}>
              <a
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                title={label}
                className="grid size-11 place-items-center rounded-xl bg-white shadow-[0_0_0_1px_var(--border)] transition-transform hover:-translate-y-0.5"
                style={{ color: BRAND[s.platform] }}
              >
                <SocialIcon platform={s.platform} className="size-5" />
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
