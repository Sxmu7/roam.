/**
 * Public base URL of the app, used for share links, sitemaps and social previews.
 * Set NEXT_PUBLIC_SITE_URL once you have your own domain (e.g. https://getroam.app).
 * On Vercel it falls back to the production domain automatically.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL
  || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "")
  || "http://localhost:3000"
).replace(/\/$/, "");

/** Absolute URL in the browser (current origin) or on the server (SITE_URL). */
export function absoluteUrl(path: string): string {
  const base = typeof window !== "undefined" ? window.location.origin : SITE_URL;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}
