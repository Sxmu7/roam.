import { ImageResponse } from "next/og";
import { getDestination } from "@/data/destinations";

/**
 * Social preview image (1200×630) for the home page and shared trip links.
 * /api/og?d=medellin&from=2027-01-16&to=2027-01-22  — no personal data, only the destination and dates.
 */
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const fmt = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const dest = getDestination(q.get("d") ?? "");
  const from = q.get("from") ?? "", to = q.get("to") ?? "";
  const dates = ISO.test(from) && ISO.test(to) ? `${fmt(from)} – ${fmt(to)}` : "";
  const headline = dest ? `${dest.name}, ${dest.country}` : "Good places. Better people.";

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#F5F2EB", padding: "72px 80px", color: "#242923" }}>
        <div style={{ display: "flex", fontSize: 44, fontWeight: 800, color: "#FF593D", letterSpacing: -1 }}>roam.</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          {dest && <div style={{ display: "flex", fontSize: 26, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase", color: "#526448" }}>Who else is going?</div>}
          <div style={{ display: "flex", fontSize: dest ? 92 : 84, fontWeight: 800, lineHeight: 1.02, letterSpacing: -2, marginTop: 16 }}>{headline}</div>
          {dates && <div style={{ display: "flex", marginTop: 28, alignSelf: "flex-start", background: "#DCE4C9", borderRadius: 999, padding: "14px 30px", fontSize: 34, fontWeight: 700 }}>{dates}</div>}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, color: "#777970" }}>
          <span>Go solo. Never alone.</span>
          <span style={{ display: "flex", width: 120, height: 8, borderRadius: 8, background: "#FF593D", alignSelf: "center" }} />
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800" } },
  );
}
