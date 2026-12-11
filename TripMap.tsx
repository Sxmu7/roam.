"use client";

import { useMemo } from "react";
import { getDestination } from "@/data/destinations";
import { WORLD } from "@/data/world-dots";
import type { Stop } from "@/lib/types";

const W = WORLD.cols, H = WORLD.rows.length;
const toXY = (lat: number, lng: number) => ({ x: (lng + 180) / WORLD.step - 0.5, y: (WORLD.top - lat) / WORLD.step });

/** Dot-matrix world map with the trip's destinations and a Papaya route line. Decorative — the timeline carries the info. */
export function TripMap({ stops, label }: { stops: Stop[]; label: string }) {
  const dots = useMemo(() => {
    const out: { x: number; y: number }[] = [];
    WORLD.rows.forEach((row, y) => {
      [...row].forEach((hex, i) => {
        const n = parseInt(hex, 16);
        for (let b = 0; b < 4; b++) if (n & (8 >> b)) out.push({ x: i * 4 + b, y });
      });
    });
    return out;
  }, []);
  const pins = stops.map((s) => getDestination(s.destinationId)).filter((d): d is NonNullable<typeof d> => !!d).map((d) => ({ id: d.id, name: d.name, ...toXY(d.lat, d.lng) }));
  if (!pins.length) return null;

  // Zoom to the route with some padding, but never tighter than a region.
  const xs = pins.map((p) => p.x), ys = pins.map((p) => p.y);
  const pad = 8;
  let x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
  const minW = 40;
  if (x1 - x0 < minW) { const c = (x0 + x1) / 2; x0 = c - minW / 2; x1 = c + minW / 2; }
  if ((y1 - y0) < (x1 - x0) / 2) { const c = (y0 + y1) / 2, h = (x1 - x0) / 2; y0 = c - h / 2; y1 = c + h / 2; }
  x0 = Math.max(-1, x0); x1 = Math.min(W, x1); y0 = Math.max(-1, y0); y1 = Math.min(H, y1);
  const path = pins.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ");

  return (
    <figure className="overflow-hidden rounded-[24px] border border-line bg-white">
      <svg viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} role="img" aria-label={label} className="block aspect-[2/1] w-full">
        {dots.map((d) => (d.x >= x0 - 1 && d.x <= x1 + 1 && d.y >= y0 - 1 && d.y <= y1 + 1
          ? <circle key={`${d.x}-${d.y}`} cx={d.x} cy={d.y} r={0.32} fill="var(--color-track)" /> : null))}
        {pins.length > 1 && <path d={path} fill="none" stroke="var(--color-papaya)" strokeWidth={0.28} strokeDasharray="0.8 0.6" strokeLinecap="round" strokeLinejoin="round" />}
        {pins.map((p, i) => (
          <g key={`${p.id}-${i}`}>
            <circle cx={p.x} cy={p.y} r={0.95} fill="var(--color-papaya)" stroke="white" strokeWidth={0.3} />
            <text x={p.x} y={p.y + 0.38} textAnchor="middle" fontSize={1.05} fontWeight={700} fill="white">{i + 1}</text>
          </g>
        ))}
      </svg>
      <figcaption className="flex flex-wrap gap-x-3 gap-y-1 px-5 py-3 text-[13px] font-semibold text-secondary">
        {pins.map((p, i) => <span key={`${p.id}-${i}`}>{i + 1}. {p.name}</span>)}
      </figcaption>
    </figure>
  );
}
