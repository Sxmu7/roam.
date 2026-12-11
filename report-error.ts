/** Sends a crash report to /api/log (at most 5 per page load, never personal data). */
let sent = 0;

export function reportClientError(err: unknown, source: string) {
  if (typeof window === "undefined" || sent >= 5) return;
  sent++;
  const e = err instanceof Error ? err : new Error(typeof err === "string" ? err : "Unknown error");
  const body = JSON.stringify({
    message: e.message.slice(0, 500),
    stack: (e.stack ?? "").slice(0, 2000),
    source,
    // Path only — no query string, which could contain invite codes or other identifiers.
    path: window.location.pathname.slice(0, 200),
    release: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local",
  });
  try {
    if (!navigator.sendBeacon?.("/api/log", new Blob([body], { type: "application/json" }))) {
      void fetch("/api/log", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true });
    }
  } catch { /* ignore */ }
}
