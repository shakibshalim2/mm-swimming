import { connection } from "next/server";
import { getSettings } from "@/lib/catalog";
import { MetaPixel, GoogleTagManager } from "./tracking-client";

const PIXEL_ID = /^\d{5,20}$/;
const GTM_ID = /^GTM-[A-Z0-9]{4,12}$/;

/**
 * Loads Meta Pixel and Google Tag Manager when their IDs are saved
 * in Admin → Settings. Nothing is loaded while the IDs are empty.
 */
export async function TrackingScripts() {
  await connection();
  const { metaPixelId, gtmId } = await getSettings();
  const pixel = metaPixelId && PIXEL_ID.test(metaPixelId) ? metaPixelId : null;
  const gtm = gtmId && GTM_ID.test(gtmId) ? gtmId : null;

  return (
    <>
      {pixel && <MetaPixel pixelId={pixel} />}
      {gtm && <GoogleTagManager gtmId={gtm} />}
    </>
  );
}
