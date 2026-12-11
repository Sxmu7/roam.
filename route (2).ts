import { createClient } from "@supabase/supabase-js";
import { sendNotification, setVapidDetails } from "web-push";
import { z } from "zod";

/**
 * Sends push notifications. Called by a Supabase Database Webhook on INSERT into public.notifications
 * (see README → "Push notifications"). Protected by a shared secret header.
 * Notifications contain no message text — only who and what kind, so lock screens stay private.
 */
export const runtime = "nodejs";

const Body = z.object({
  type: z.literal("INSERT"),
  table: z.literal("notifications"),
  record: z.object({ recipient: z.string().uuid(), kind: z.enum(["like", "match", "message", "invitation"]), payload: z.record(z.string(), z.unknown()).optional() }),
});

const TEXT: Record<string, Record<string, string>> = {
  en: { like: "Someone liked your profile", match: "It's a match — same place, same vibe.", message: "You have a new message", invitation: "You've been invited to something" },
  de: { like: "Jemand hat dein Profil geliked", match: "Neues Match – gleicher Ort, gleicher Vibe.", message: "Du hast eine neue Nachricht", invitation: "Du hast eine Einladung bekommen" },
  es: { like: "A alguien le gustó tu perfil", match: "¡Match! Mismo lugar, mismo rollo.", message: "Tienes un mensaje nuevo", invitation: "Tienes una invitación" },
  "pt-PT": { like: "Alguém gostou do teu perfil", match: "Match! Mesmo sítio, mesma vibe.", message: "Tens uma nova mensagem", invitation: "Recebeste um convite" },
  "pt-BR": { like: "Alguém curtiu seu perfil", match: "Deu match! Mesmo lugar, mesma vibe.", message: "Você tem uma nova mensagem", invitation: "Você recebeu um convite" },
  fr: { like: "Quelqu'un a aimé ton profil", match: "C'est un match — même lieu, même vibe.", message: "Tu as un nouveau message", invitation: "Tu as reçu une invitation" },
  it: { like: "A qualcuno è piaciuto il tuo profilo", match: "È un match — stesso posto, stessa vibe.", message: "Hai un nuovo messaggio", invitation: "Hai ricevuto un invito" },
  nl: { like: "Iemand vond je profiel leuk", match: "Het is een match — zelfde plek, zelfde vibe.", message: "Je hebt een nieuw bericht", invitation: "Je hebt een uitnodiging" },
};
const URL_FOR: Record<string, string> = { like: "/likes", match: "/chats", message: "/chats", invitation: "/chats" };

export async function POST(req: Request) {
  const secret = process.env.PUSH_WEBHOOK_SECRET;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!secret || !url || !service || !pub || !priv) return new Response("push not configured", { status: 501 });
  if (req.headers.get("x-roam-secret") !== secret) return new Response("forbidden", { status: 403 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 204 }); // not for us
  const { recipient, kind } = parsed.data.record;

  setVapidDetails(process.env.VAPID_SUBJECT || "mailto:hello@example.com", pub, priv);
  const sb = createClient(url, service, { auth: { persistSession: false } });
  const { data: subs } = await sb.from("push_subscriptions").select("endpoint, p256dh, auth, locale").eq("profile_id", recipient);

  let sent = 0;
  await Promise.all((subs ?? []).map(async (s) => {
    const text = TEXT[s.locale ?? "en"] ?? TEXT.en;
    try {
      await sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify({ title: "roam.", body: text[kind], url: URL_FOR[kind], tag: kind }),
        { TTL: 60 * 60 * 24 },
      );
      sent++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await sb.from("push_subscriptions").delete().eq("endpoint", s.endpoint); // expired
    }
  }));
  return Response.json({ sent });
}
