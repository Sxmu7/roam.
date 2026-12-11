import { describe, expect, it } from "vitest";
import { groupId, membersOf, parseGroupId, stopMonth } from "@/lib/community";
import { CITY_PAGES, demoCityStats, isCityPage } from "@/lib/cities";
import { legalDoc, LEGAL_PAGES } from "@/content/legal";
import { WORLD } from "@/data/world-dots";
import { DEMO_PROFILES } from "@/data/profiles";

describe("travel groups", () => {
  it("builds and parses group ids per destination and month", () => {
    expect(groupId("medellin", "2027-01")).toBe("medellin:2027-01");
    expect(parseGroupId("rio-de-janeiro:2027-02")).toEqual({ destinationId: "rio-de-janeiro", month: "2027-02" });
    expect(parseGroupId("medellin")).toBeNull();
    expect(parseGroupId("x:2027-1")).toBeNull();
  });
  it("uses the arrival month of a stop", () => {
    expect(stopMonth({ id: "s", destinationId: "lisbon", arrival: "2027-04-28", departure: "2027-05-03", flexible: false, activities: [] })).toBe("2027-04");
  });
  it("finds demo members whose stop touches that month", () => {
    const p = DEMO_PROFILES.find((x) => x.trips.some((t) => t.stops.some((s) => s.arrival)))!;
    const s = p.trips.flatMap((t) => t.stops).find((x) => x.arrival)!;
    expect(membersOf(groupId(s.destinationId, s.arrival!.slice(0, 7)))).toContain(p.id);
    expect(membersOf(groupId(s.destinationId, "1999-01"))).not.toContain(p.id);
  });
});

describe("city pages", () => {
  it("only lists cities and counts demo travellers", () => {
    expect(CITY_PAGES.length).toBeGreaterThan(5);
    expect(CITY_PAGES.every((c) => c.kind === "city")).toBe(true);
    expect(isCityPage("medellin")).toBe(true);
    expect(isCityPage("../etc")).toBe(false);
    expect(demoCityStats("medellin").upcoming).toBeGreaterThan(0);
  });
});

describe("legal and map data", () => {
  it("has German and English legal texts for every page", () => {
    for (const p of LEGAL_PAGES) {
      expect(legalDoc(p, "de").sections.length).toBeGreaterThan(0);
      expect(legalDoc(p, "fr").title).toBe(legalDoc(p, "en").title);
    }
  });
  it("has a full dot grid", () => {
    expect(WORLD.rows.every((r) => r.length === WORLD.cols / 4)).toBe(true);
  });
});
