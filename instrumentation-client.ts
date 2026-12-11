// Lightweight crash reporting: uncaught errors in the browser are sent to /api/log,
// where they show up in the Vercel dashboard under Logs. No third-party service, no personal data.
import { reportClientError } from "@/lib/report-error";

try {
  window.addEventListener("error", (e) => reportClientError(e.error ?? e.message, "window.error"));
  window.addEventListener("unhandledrejection", (e) => reportClientError(e.reason, "unhandledrejection"));
} catch { /* never let monitoring break the app */ }
