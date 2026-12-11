import { z } from "zod";

const Report = z.object({
  message: z.string().max(500),
  stack: z.string().max(2000).optional(),
  source: z.string().max(50),
  path: z.string().max(200),
  release: z.string().max(20).optional(),
});

/** Receives browser crash reports. They appear in Vercel → your project → Logs, filtered by "[roam/client-error]". */
export async function POST(req: Request) {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > 4000) return new Response(null, { status: 413 });
  const parsed = Report.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  console.error("[roam/client-error]", JSON.stringify(parsed.data));
  return new Response(null, { status: 204 });
}
