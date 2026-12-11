/**
 * Photography sources.
 * Remote demo photography is served from Unsplash (Unsplash License — free to use,
 * hotlinking via images.unsplash.com is the recommended integration).
 * Every <Photo> has a locally rendered analogue-style fallback scene, so the
 * app stays fully usable offline or if a remote image is unavailable.
 */
import LOCAL from "./local-photos.json";

const local = new Set<string>(LOCAL as string[]);

/**
 * Photo URL for an Unsplash photo id. After `npm run photos` the images live in
 * public/photos (faster, offline-ready, independent of Unsplash) and are served from there.
 */
export const unsplash = (id: string, w = 900) =>
  local.has(id) ? `/photos/${id}.jpg` : `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=72`;

export type Scene = "sea" | "mountain" | "city" | "jungle" | "desert" | "portrait";

export type SceneSpec = { scene: Scene; palette: [string, string, string] };

/** Warm, sun-faded palettes that read like 35mm film. */
export const PALETTES = {
  dusk: ["#F4B183", "#F7D9B5", "#3D4A3A"],
  tropic: ["#9CC9C2", "#F3E3C3", "#2F5D50"],
  andes: ["#B9C7D6", "#EFE4D2", "#5B6B4E"],
  golden: ["#F2A65A", "#F8E1B9", "#6A4B3A"],
  coast: ["#8FB8CF", "#F1E6D0", "#C9A77C"],
  city: ["#D9B8A0", "#F2E6D9", "#4C4A48"],
  rose: ["#E8A9A0", "#F6DCD2", "#7A5A57"],
  sage: ["#B7C4A3", "#EEF0E2", "#4F5F45"],
} as const satisfies Record<string, [string, string, string]>;
