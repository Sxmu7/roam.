"use client";

import { absoluteUrl } from "./site";
import type { Stop } from "./types";

/** Public link for one planned stop: /share?d=medellin&from=…&to=…&n=Alex */
export function stopShareUrl(stop: Stop, name?: string): string {
  const q = new URLSearchParams({ d: stop.destinationId });
  if (!stop.flexible && stop.arrival && stop.departure) { q.set("from", stop.arrival); q.set("to", stop.departure); }
  if (name) q.set("n", name.slice(0, 40));
  return absoluteUrl(`/share?${q}`);
}

/** Native share sheet where available, otherwise copy to the clipboard. Returns what happened. */
export async function shareLink(url: string, text: string): Promise<"shared" | "copied" | "failed"> {
  try {
    if (typeof navigator !== "undefined" && navigator.share) {
      await navigator.share({ url, text });
      return "shared";
    }
  } catch (e) {
    if ((e as Error)?.name === "AbortError") return "failed";
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    return "copied";
  } catch {
    return "failed";
  }
}
