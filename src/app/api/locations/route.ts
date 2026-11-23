import type { NextRequest } from "next/server";
import { getAreas, getZones } from "@/lib/catalog";

/** GET /api/locations?city=1 -> zones, /api/locations?zone=5 -> areas */
export async function GET(request: NextRequest) {
  const city = request.nextUrl.searchParams.get("city");
  const zone = request.nextUrl.searchParams.get("zone");
  const isId = (v: string | null): v is string => !!v && /^\d{1,9}$/.test(v);

  let data;
  if (isId(city)) data = await getZones(Number(city));
  else if (isId(zone)) data = await getAreas(Number(zone));
  else return Response.json({ error: "city or zone is required" }, { status: 400 });

  return Response.json(data, {
    headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" },
  });
}
