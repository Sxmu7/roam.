"use client";

import { ArrowLeft, CalendarPlus, ChevronRight, LogOut, MapPin, SendHorizontal, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { getDestination } from "@/data/destinations";
import {
  createMeetup, groupsForMe, joinGroup, joinMeetup, leaveGroup, leaveMeetup, membersOf, parseGroupId,
  sendGroupMessage, useCommunity, watchGroup, type Meetup,
} from "@/lib/community";
import { addDays, asDate, todayUTC } from "@/lib/dates";
import { useApp, useLookup } from "@/lib/store";
import { IconButton, PrimaryButton, SecondaryButton } from "./ui/Buttons";
import { Segmented, SectionLabel, TextInput } from "./ui/Controls";
import { Photo } from "./ui/Photo";
import { Sheet } from "./ui/Sheet";
import { useToast } from "./ui/Toast";

function useMonthLabel() {
  const format = useFormatter();
  return (month: string) => format.dateTime(asDate(`${month}-15`), { month: "short", year: "numeric" });
}

/** "Your travel groups" — shown at the top of Chats. One group per upcoming destination and month. */
export function GroupsSection() {
  const t = useTranslations("groups");
  const monthLabel = useMonthLabel();
  const trips = useApp((s) => s.me?.trips);
  const joined = useCommunity((s) => s.joined);
  const groups = useMemo(() => (trips ? groupsForMe() : []), [trips]);
  if (!groups.length) return null;
  return (
    <section className="mb-8">
      <SectionLabel className="mb-3">{t("section")}</SectionLabel>
      <ul className="flex flex-col gap-3">
        {groups.map((g) => {
          const d = getDestination(g.destinationId);
          return (
            <li key={g.id}>
              <Link href={`/chats/group/${encodeURIComponent(g.id)}`} className="flex items-center gap-4 rounded-[20px] border border-line bg-white p-3 pr-4">
                <Photo src={d?.photo} fallback={d?.fallback} alt="" seed={g.id} className="h-14 w-14 shrink-0 !rounded-[14px]" grain={false} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{d?.name ?? g.destinationId}</span>
                  <span className="block truncate text-[13px] font-semibold text-secondary">{monthLabel(g.month)} · {t("members", { count: g.members.length + (joined.includes(g.id) ? 1 : 0) })}</span>
                </span>
                {joined.includes(g.id) ? <ChevronRight size={18} className="text-muted" /> : <span className="rounded-full bg-matcha px-3 py-1.5 text-[13px] font-semibold">{t("join")}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function GroupScreen({ id }: { id: string }) {
  const t = useTranslations("groups");
  const tc = useTranslations("common");
  const router = useRouter();
  const toast = useToast();
  const monthLabel = useMonthLabel();
  const profileOf = useLookup();
  const g = parseGroupId(id);
  const d = g ? getDestination(g.destinationId) : undefined;
  const joined = useCommunity((s) => s.joined.includes(id));
  const msgs = useCommunity((s) => s.messages[id] ?? []);
  const meetups = useCommunity((s) => s.meetups.filter((m) => m.groupId === id).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)));
  useCommunity((s) => s.members[id]);
  const members = g ? membersOf(id) : [];
  const [tab, setTab] = useState<"chat" | "meetups">("chat");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => watchGroup(id), [id]);
  useEffect(() => { if (tab === "chat") end.current?.scrollIntoView({ block: "end" }); }, [msgs.length, tab]);

  if (!g || !d) {
    return <div className="px-6 pt-16 text-center"><p className="t-h2">{t("notFound")}</p><Link href="/chats" className="mt-6 inline-block font-semibold underline underline-offset-4">{tc("back")}</Link></div>;
  }
  const nameOf = (pid: string) => (pid === "me" ? t("you") : profileOf(pid)?.name ?? t("traveller"));
  const join = async () => {
    setBusy(true);
    const ok = await joinGroup(id);
    setBusy(false);
    if (!ok) toast(t("joinFailed"));
  };
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    void sendGroupMessage(id, text);
    setText("");
  };

  return (
    <div className="flex min-h-[calc(100dvh-var(--h-nav)-var(--safe-bottom)-24px)] flex-col lg:min-h-dvh">
      <header className="sticky top-0 z-20 border-b border-line bg-sand/95 px-4 pb-3 pt-[calc(8px+var(--safe-top))] backdrop-blur lg:pt-6">
        <div className="flex items-center gap-3">
          <IconButton label={tc("back")} onClick={() => router.push("/chats")}><ArrowLeft size={22} /></IconButton>
          <Photo src={d.photo} fallback={d.fallback} alt="" seed={id} className="h-11 w-11 shrink-0 !rounded-[12px]" grain={false} />
          <button type="button" onClick={() => setShowMembers(true)} className="min-w-0 flex-1 text-left">
            <h1 className="truncate text-[17px] font-bold">{d.name}</h1>
            <p className="flex items-center gap-1 truncate text-[13px] font-semibold text-secondary"><Users size={14} className="shrink-0" />{monthLabel(g.month)} · {t("members", { count: members.length + (joined ? 1 : 0) })}</p>
          </button>
          {joined && <IconButton label={t("leave")} onClick={() => { leaveGroup(id); router.push("/chats"); }}><LogOut size={20} /></IconButton>}
        </div>
        {joined && <div className="mt-3"><Segmented label={t("section")} value={tab} onChange={setTab} options={[{ value: "chat", label: t("chat") }, { value: "meetups", label: t("meetups") }]} /></div>}
      </header>

      {!joined ? (
        <div className="mx-auto flex max-w-[360px] flex-1 flex-col items-center justify-center px-6 py-12 text-center">
          <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-matcha"><Users size={28} className="text-secondary" /></span>
          <h2 className="t-h2">{t("joinTitle", { city: d.name })}</h2>
          <p className="t-body mt-2 text-muted">{t("joinBody")}</p>
          <div className="mt-6 w-full"><PrimaryButton loading={busy} onClick={join}>{t("joinCta")}</PrimaryButton></div>
        </div>
      ) : tab === "chat" ? (
        <>
          <div className="flex flex-1 flex-col gap-3 px-4 py-6" aria-live="polite">
            {msgs.length === 0 && <p className="t-body mx-auto my-10 max-w-[280px] text-center text-muted">{t("emptyChat")}</p>}
            {msgs.map((m) => {
              const mine = m.from === "me";
              return (
                <div key={m.id} className={`flex max-w-[82%] flex-col ${mine ? "self-end items-end" : "self-start"}`}>
                  {!mine && <span className="mb-1 px-2 text-[12px] font-semibold text-secondary">{nameOf(m.from)}</span>}
                  <p className={`rounded-[20px] px-4 py-3 text-[15px] leading-snug ${mine ? "rounded-br-[6px] bg-matcha" : "rounded-bl-[6px] bg-white"}`}>{m.text}</p>
                </div>
              );
            })}
            <div ref={end} />
          </div>
          <form onSubmit={send} className="sticky bottom-[calc(var(--h-nav)+var(--safe-bottom))] z-20 flex items-center gap-2 bg-sand px-4 py-3 lg:bottom-0">
            <label className="sr-only" htmlFor="gmsg">{t("placeholder")}</label>
            <input id="gmsg" value={text} onChange={(e) => setText(e.target.value)} placeholder={t("placeholder")} autoComplete="off" maxLength={2000}
              className="h-12 min-w-0 flex-1 rounded-full border border-line bg-white px-5 text-[16px] outline-none placeholder:text-muted focus:border-forest" />
            <IconButton type="submit" label={t("send")} disabled={!text.trim()} className="bg-white text-papaya disabled:text-track"><SendHorizontal size={22} /></IconButton>
          </form>
        </>
      ) : (
        <div className="flex flex-col gap-4 px-4 py-6">
          <p className="t-small rounded-[16px] bg-matcha px-4 py-3 font-medium text-secondary">{t("safety")}</p>
          {meetups.length === 0 && <p className="t-body py-6 text-center text-muted">{t("noMeetups")}</p>}
          {meetups.map((m) => <MeetupCard key={m.id} m={m} nameOf={nameOf} />)}
          <SecondaryButton onClick={() => setCreating(true)}><CalendarPlus size={18} />{t("create")}</SecondaryButton>
        </div>
      )}

      <CreateMeetup open={creating} onClose={() => setCreating(false)} groupId={id} month={g.month} />
      <Sheet open={showMembers} onClose={() => setShowMembers(false)} title={t("membersTitle")}>
        <ul className="flex flex-col">
          {joined && <li className="flex min-h-14 items-center border-b border-line font-semibold">{t("you")}</li>}
          {members.map((pid) => {
            const p = profileOf(pid);
            return (
              <li key={pid} className="flex min-h-14 items-center gap-3 border-b border-line last:border-0">
                <Photo src={p?.photos[0]?.src} alt="" seed={`${pid}-0`} className="h-10 w-10 !rounded-full" grain={false} />
                <span className="font-semibold">{p?.name ?? t("traveller")}</span>
              </li>
            );
          })}
        </ul>
      </Sheet>
    </div>
  );
}

function MeetupCard({ m, nameOf }: { m: Meetup; nameOf: (id: string) => string }) {
  const t = useTranslations("groups");
  const format = useFormatter();
  const toast = useToast();
  const going = m.attendees.includes("me");
  const full = m.attendees.length >= m.capacity;
  return (
    <article className="rounded-[24px] border border-line bg-white p-5">
      <p className="t-label text-secondary">{format.dateTime(asDate(m.date), { weekday: "long", day: "numeric", month: "long" })} · {m.time}</p>
      <h3 className="mt-2 font-serif text-[24px] leading-tight">{m.title}</h3>
      <p className="mt-2 flex items-center gap-1.5 text-[14px] text-muted"><MapPin size={16} />{m.place}</p>
      <p className="mt-1 text-[14px] text-muted">{t("hostedBy", { name: nameOf(m.host) })} · {t("spots", { taken: m.attendees.length, total: m.capacity })}</p>
      <div className="mt-4">
        {going ? (
          m.host === "me" ? <p className="t-small font-semibold text-success">{t("hosting")}</p>
            : <SecondaryButton onClick={() => void leaveMeetup(m.id)}>{t("notGoing")}</SecondaryButton>
        ) : (
          <PrimaryButton disabled={full} onClick={async () => { if (!(await joinMeetup(m.id))) toast(t("full")); }}>{full ? t("full") : t("going")}</PrimaryButton>
        )}
      </div>
    </article>
  );
}

function CreateMeetup({ open, onClose, groupId, month }: { open: boolean; onClose: () => void; groupId: string; month: string }) {
  const t = useTranslations("groups");
  const toast = useToast();
  const minDate = `${month}-01` < todayUTC() ? todayUTC() : `${month}-01`;
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(minDate);
  const [time, setTime] = useState("19:00");
  const [place, setPlace] = useState("");
  const [capacity, setCapacity] = useState(8);
  const [busy, setBusy] = useState(false);
  const valid = title.trim().length >= 2 && place.trim().length >= 2 && date >= todayUTC() && /^\d{2}:\d{2}$/.test(time);
  const submit = async () => {
    if (!valid) return;
    setBusy(true);
    const ok = await createMeetup({ groupId, title: title.trim(), date, time, place: place.trim(), capacity });
    setBusy(false);
    if (!ok) { toast(t("createFailed")); return; }
    setTitle(""); setPlace(""); onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title={t("create")}
      footer={<PrimaryButton disabled={!valid} loading={busy} onClick={submit}>{t("createCta")}</PrimaryButton>}>
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-2"><span className="t-label">{t("titleLabel")}</span>
          <TextInput value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("titlePlaceholder")} maxLength={80} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-2"><span className="t-label">{t("date")}</span>
            <TextInput type="date" value={date} min={todayUTC()} max={addDays(todayUTC(), 365)} onChange={(e) => setDate(e.target.value)} /></label>
          <label className="flex flex-col gap-2"><span className="t-label">{t("time")}</span>
            <TextInput type="time" value={time} onChange={(e) => setTime(e.target.value)} /></label>
        </div>
        <label className="flex flex-col gap-2"><span className="t-label">{t("place")}</span>
          <TextInput value={place} onChange={(e) => setPlace(e.target.value)} placeholder={t("placePlaceholder")} maxLength={120} /></label>
        <label className="flex flex-col gap-2"><span className="t-label">{t("capacity", { n: capacity })}</span>
          <input type="range" min={2} max={20} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} className="accent-papaya" /></label>
        <p className="t-small text-muted">{t("safety")}</p>
      </div>
    </Sheet>
  );
}
