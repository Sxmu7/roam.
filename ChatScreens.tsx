"use client";

import { ArrowLeft, MessageCircle, MoreHorizontal, Plus, SendHorizontal, Flag, Ban } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { getDestination } from "@/data/destinations";
import { asDate } from "@/lib/dates";
import { actions, useApp, useLookup } from "@/lib/store";
import { ActivityInvitation, InvitationComposer } from "./ActivityInvitation";
import { ChatBubble } from "./ChatBubble";
import { GroupsSection } from "./GroupScreens";
import { BlockSheet, ReportSheet } from "./SafetySheets";
import { IconButton, PrimaryButton } from "./ui/Buttons";
import { SectionLabel } from "./ui/Controls";
import { Photo } from "./ui/Photo";
import { Sheet } from "./ui/Sheet";

function useSharedLine(profileId: string) {
  const t = useTranslations("chats");
  const format = useFormatter();
  const match = useApp((s) => s.matches.find((m) => m.profileId === profileId));
  const d = match?.destinationId ? getDestination(match.destinationId) : undefined;
  if (!d) return "";
  const r = match?.overlap ? format.dateTimeRange(asDate(match.overlap.start), asDate(match.overlap.end), { day: "numeric", month: "short" }) : "";
  return r ? t("shared", { city: d.name, range: r }) : d.name;
}

export function ChatList() {
  const profileOf = useLookup();
  const t = useTranslations("chats");
  const matches = useApp((s) => s.matches);
  const messages = useApp((s) => s.messages);
  const readAt = useApp((s) => s.readAt);
  const fresh = matches.filter((m) => !messages[m.profileId]?.length);
  const convos = matches.filter((m) => messages[m.profileId]?.length)
    .sort((a, b) => (messages[b.profileId].at(-1)!.createdAt - messages[a.profileId].at(-1)!.createdAt));

  return (
    <div className="px-6 pt-[calc(20px+var(--safe-top))] lg:px-0 lg:pt-8">
      <h1 className="t-h1 mb-6">{t("title")}</h1>
      <GroupsSection />
      {matches.length === 0 ? (
        <div className="flex flex-col items-center rounded-[24px] border border-line bg-white px-6 py-12 text-center">
          <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-matcha"><MessageCircle size={28} className="text-secondary" /></span>
          <h2 className="t-h2">{t("emptyTitle")}</h2>
          <p className="t-body mt-2 max-w-[300px] text-muted">{t("emptyBody")}</p>
          <Link href="/discover" className="mt-6"><PrimaryButton full={false} tabIndex={-1}>{t("emptyCta")}</PrimaryButton></Link>
        </div>
      ) : (
        <>
          {fresh.length > 0 && (
            <section className="mb-8">
              <SectionLabel className="mb-3">{t("newMatches")}</SectionLabel>
              <ul className="no-scrollbar -mx-6 flex gap-4 overflow-x-auto px-6 lg:mx-0 lg:px-0">
                {fresh.map((m) => {
                  const p = profileOf(m.profileId);
                  if (!p) return null;
                  return (
                    <li key={m.id}>
                      <Link href={`/chats/${p.id}`} className="flex w-20 flex-col items-center gap-2">
                        <span className="rounded-full p-[3px] ring-2 ring-papaya"><Photo src={p.photos[0]?.src} alt="" seed={`${p.id}-0`} className="h-[68px] w-[68px] !rounded-full" grain={false} /></span>
                        <span className="text-[13px] font-semibold">{p.name}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          {convos.length > 0 && (
            <section>
              <SectionLabel className="mb-3">{t("conversations")}</SectionLabel>
              <ul className="flex flex-col">
                {convos.map((m) => {
                  const p = profileOf(m.profileId);
                  if (!p) return null;
                  const last = messages[p.id].at(-1)!;
                  const unread = last.from !== "me" && last.createdAt > (readAt[p.id] ?? 0);
                  const preview = last.invitation ? `✦ ${last.invitation.title}` : last.text;
                  return (
                    <li key={m.id}>
                      <Link href={`/chats/${p.id}`} className="flex items-center gap-4 border-b border-line py-4">
                        <Photo src={p.photos[0]?.src} alt="" seed={`${p.id}-0`} className="h-14 w-14 shrink-0 !rounded-full" grain={false} />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="font-semibold">{p.name}</span>
                            {unread && <span className="h-2.5 w-2.5 rounded-full bg-papaya" aria-label="unread" />}
                          </span>
                          <SharedLine id={p.id} />
                          <span className={`block truncate text-[15px] ${unread ? "font-semibold text-forest" : "text-muted"}`}>{last.from === "me" ? `${t("you")}: ` : ""}{preview}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function SharedLine({ id }: { id: string }) {
  const line = useSharedLine(id);
  return line ? <span className="block text-[12px] font-semibold text-secondary">{line}</span> : null;
}

export function Conversation({ id }: { id: string }) {
  const profileOf = useLookup();
  const t = useTranslations("chats");
  const tc = useTranslations("common");
  const td = useTranslations("discover");
  const router = useRouter();
  const p = profileOf(id);
  const matched = useApp((s) => s.matches.some((m) => m.profileId === id));
  const msgs = useApp((s) => s.messages[id] ?? []);
  const consent = useApp((s) => s.privacy.translationConsent);
  const shared = useSharedLine(id);
  const match = useApp((s) => s.matches.find((m) => m.profileId === id));
  const [text, setText] = useState("");
  const [inviting, setInviting] = useState(false);
  const [consentAsk, setConsentAsk] = useState<null | (() => void)>(null);
  const [menu, setMenu] = useState(false);
  const [report, setReport] = useState(false);
  const [block, setBlock] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { actions.markRead(id); end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [id, msgs.length]);

  if (!p || !matched) {
    return (
      <div className="px-6 pt-16 text-center">
        <p className="t-h2">{t("notFound")}</p>
        <Link href="/chats" className="mt-6 inline-block font-semibold underline underline-offset-4">{t("title")}</Link>
      </div>
    );
  }
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const v = text.trim();
    if (!v) return;
    actions.sendMessage(id, v);
    setText("");
  };

  return (
    <div className="flex min-h-[calc(100dvh-var(--h-nav)-var(--safe-bottom)-24px)] flex-col lg:min-h-dvh">
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-sand/95 px-4 pb-3 pt-[calc(8px+var(--safe-top))] backdrop-blur lg:pt-6">
        <IconButton label={tc("back")} onClick={() => router.push("/chats")}><ArrowLeft size={22} /></IconButton>
        <Photo src={p.photos[0]?.src} alt="" seed={`${p.id}-0`} className="h-11 w-11 shrink-0 !rounded-full" grain={false} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[17px] font-bold">{p.name}</h1>
          {shared && <p className="truncate text-[13px] font-semibold text-secondary">{shared}</p>}
        </div>
        <IconButton label={t("options")} onClick={() => setMenu(true)}><MoreHorizontal size={22} /></IconButton>
      </header>

      <div className="flex flex-1 flex-col gap-3 px-4 py-6" aria-live="polite">
        {msgs.length === 0 && (
          <div className="mx-auto my-10 max-w-[300px] text-center">
            <Photo src={p.photos[0]?.src} alt="" seed={`${p.id}-0`} className="mx-auto mb-4 h-24 w-24 !rounded-full" />
            <p className="t-h2">{t("sayHi", { name: p.name })}</p>
            {match?.destinationId && <p className="t-body mt-2 text-muted">{t("sayHiBody", { city: getDestination(match.destinationId)?.name ?? "" })}</p>}
          </div>
        )}
        {msgs.map((m) =>
          m.invitation ? (
            <ActivityInvitation key={m.id} invitation={m.invitation} mine={m.from === "me"} onRespond={(s) => actions.respondInvitation(id, m.id, s)} />
          ) : (
            <ChatBubble key={m.id} message={m} mine={m.from === "me"} consent={consent} requestConsent={(then) => setConsentAsk(() => then)} />
          ),
        )}
        <div ref={end} />
      </div>

      <form onSubmit={send} className="sticky bottom-[calc(var(--h-nav)+var(--safe-bottom))] z-20 flex items-center gap-2 bg-sand px-4 py-3 lg:bottom-0">
        <IconButton type="button" label={t("invite")} onClick={() => setInviting(true)} className="border border-line bg-white"><Plus size={22} /></IconButton>
        <label className="sr-only" htmlFor="msg">{t("placeholder")}</label>
        <input id="msg" value={text} onChange={(e) => setText(e.target.value)} placeholder={t("placeholder")} autoComplete="off" maxLength={1000}
          className="h-12 min-w-0 flex-1 rounded-full border border-line bg-white px-5 text-[16px] outline-none placeholder:text-muted focus:border-forest" />
        <IconButton type="submit" label={t("send")} disabled={!text.trim()} className="bg-white text-papaya disabled:text-track"><SendHorizontal size={22} /></IconButton>
      </form>

      <InvitationComposer open={inviting} onClose={() => setInviting(false)} onSend={(inv) => { actions.sendInvitation(id, inv); setInviting(false); }} />
      <Sheet open={!!consentAsk} onClose={() => setConsentAsk(null)} title={t("consentTitle")}
        footer={<PrimaryButton onClick={() => { actions.setPrivacy({ translationConsent: true }); consentAsk?.(); setConsentAsk(null); }}>{t("consentAgree")}</PrimaryButton>}>
        <p className="t-body text-muted">{t("consentBody")}</p>
      </Sheet>
      <Sheet open={menu} onClose={() => setMenu(false)} title={p.name}>
        <div className="flex flex-col gap-2">
          <button type="button" onClick={() => { setMenu(false); setReport(true); }} className="flex min-h-14 items-center gap-3 rounded-[16px] bg-white px-4 font-semibold"><Flag size={20} className="text-papaya" />{td("report")}</button>
          <button type="button" onClick={() => { setMenu(false); setBlock(true); }} className="flex min-h-14 items-center gap-3 rounded-[16px] bg-white px-4 font-semibold"><Ban size={20} className="text-papaya" />{td("block")}</button>
        </div>
      </Sheet>
      <ReportSheet profile={report ? p : null} onClose={() => setReport(false)} onDone={() => router.push("/chats")} />
      <BlockSheet profile={block ? p : null} onClose={() => setBlock(false)} onDone={() => router.push("/chats")} />
    </div>
  );
}
