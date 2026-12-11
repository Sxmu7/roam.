import { DESTINATIONS, type Destination } from "@/data/destinations";
import { DEMO_PROFILES } from "@/data/profiles";
import { isStopPast } from "./matching";

/** Destinations that get a public city page (cities with a photo). */
export const CITY_PAGES: Destination[] = DESTINATIONS.filter((d) => d.kind === "city" && d.photo);

export const isCityPage = (id: string) => CITY_PAGES.some((d) => d.id === id);

/** Demo numbers for a city page, from the fictional travellers. Always labelled as demo data in the UI. */
export function demoCityStats(id: string) {
  const going = DEMO_PROFILES.filter((p) => p.trips.some((t) => t.stops.some((s) => s.destinationId === id && !isStopPast(s))));
  const tally = <T extends string>(xs: T[]) =>
    Object.entries(xs.reduce<Record<string, number>>((a, x) => ({ ...a, [x]: (a[x] ?? 0) + 1 }), {}))
      .sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => k as T);
  return {
    upcoming: going.length,
    intentions: tally(going.flatMap((p) => p.intentions)),
    styles: tally(going.flatMap((p) => p.styles)),
    languages: tally(going.flatMap((p) => p.languages.map((l) => l.code))),
  };
}
