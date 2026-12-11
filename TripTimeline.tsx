"use client";

import { ArrowLeft, CalendarDays, GripVertical, MessagesSquare, Pencil, Plus, Share2, Trash2, Users, X } from "lucide-react";
import { Reorder, useDragControls } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { getDestination } from "@/data/destinations";
import { isStopActive, isStopPast } from "@/lib/matching";
import { actions, useApp } from "@/lib/store";
import { tripStats } from "@/lib/trip-stats";
import type { Stop, Trip } from "@/lib/types";
import { groupId, stopMonth } from "@/lib/community";
import { shareLink, stopShareUrl } from "@/lib/share";
import { DestinationPicker } from "./DestinationPicker";
import { TripMap } from "./TripMap";
import { useRange } from "./ProfileCard";
import { TravelDatePicker } from "./TravelDatePicker";
import { useTripConnections } from "./TripsScreen";
import { IconButton, PrimaryButton, SecondaryButton } from "./ui/Buttons";
import { TextInput } from "./ui/Controls";
import { Photo } from "./ui/Photo";
import { Sheet } from "./ui/Sheet";
import { useToast } from "./ui/Toast";

export function TripDetail({ id }: { id: string }) {
  const t = useTranslations("trips");
  const tc = useTranslations("common");
  const router = useRouter();
  const toast = useToast();
  const trip = useApp((s) => s.me?.trips.find((x) => x.id === id));
  const connections = useTripConnections();
  const range = useRange();
  const [adding, setAdding] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState("");

  if (!trip) {
    return (
      <div className="px-6 pt-16 text-center">
        <p className="t-h2">{t("notFound")}</p>
        <Link href="/trips" className="mt-6 inline-block font-semibold underline underline-offset-4">{t("title")}</Link>
      </div>
    );
  }
  const s = tripStats(trip);
  const cover = getDestination(trip.stops[0]?.destinationId ?? "");
  const changed = () => toast(t("updated"));

  return (
    <div className="pb-8">
      <div className="relative">
        <Photo src={cover?.photo} alt="" fallback={cover?.fallback} seed={trip.id} rounded={false} className="h-72 w-full lg:mt-8 lg:!rounded-[24px]" />
        <span className="absolute inset-0 bg-gradient-to-t from-forest/85 via-forest/10 to-forest/30 lg:rounded-[24px]" aria-hidden />
        <div className="absolute inset-x-0 top-0 flex justify-between px-4 pt-[calc(8px+var(--safe-top))] lg:pt-3">
          <IconButton label={tc("back")} onClick={() => router.push("/trips")} className="bg-white/90"><ArrowLeft size={22} /></IconButton>
          <div className="flex gap-2">
            <IconButton label={t("rename")} onClick={() => { setName(trip.name); setRenaming(true); }} className="bg-white/90"><Pencil size={18} /></IconButton>
            <IconButton label={t("deleteTrip")} onClick={() => setConfirmDelete(true)} className="bg-white/90"><Trash2 size={18} className="text-papaya" /></IconButton>
          </div>
        </div>
        <div className="absolute inset-x-6 bottom-5 text-white">
          <h1 className="t-h1">{trip.name}</h1>
          <p className="mt-1 text-[15px] text-white/85">{s.start && s.end ? range(s.start, s.end) : t("undated")}</p>
        </div>
      </div>

      <div className="px-6 lg:px-0">
        <dl className="-mt-0 grid grid-cols-3 gap-2 py-5 text-center">
          <Stat label={t("countries", { count: s.countries })} />
          <Stat label={t("days", { count: s.days })} />
          <Stat label={t("connections", { count: connections(trip.stops.map((x) => x.id)) })} highlight />
        </dl>

        {trip.stops.length > 0 && <div className="mb-6"><TripMap stops={trip.stops} label={t("mapLabel", { name: trip.name })} /></div>}
        {trip.stops.length === 0 ? (
          <p className="rounded-[20px] border border-line bg-white p-6 text-center text-muted">{t("noStops")}</p>
        ) : (
          <TripTimeline trip={trip} onChanged={changed} />
        )}
        <div className="mt-6"><PrimaryButton onClick={() => setAdding(true)}><Plus size={20} />{t("addDestination")}</PrimaryButton></div>
      </div>

      <Sheet open={adding} onClose={() => setAdding(false)} title={t("addDestination")}>
        <DestinationPicker selected={[]} onToggle={(destId) => { actions.addStop(trip.id, { destinationId: destId, flexible: true, durationDays: 7, activities: [] }); setAdding(false); changed(); }} />
      </Sheet>
      <Sheet open={confirmDelete} onClose={() => setConfirmDelete(false)} title={t("deleteTrip")}
        footer={<PrimaryButton tone="papaya" onClick={() => { actions.deleteTrip(trip.id); router.push("/trips"); }}>{tc("delete")}</PrimaryButton>}>
        <p className="t-body text-muted">{t("deleteConfirm", { name: trip.name })}</p>
      </Sheet>
      <Sheet open={renaming} onClose={() => setRenaming(false)} title={t("rename")}
        footer={<PrimaryButton disabled={!name.trim()} onClick={() => { actions.updateTrip(trip.id, { name: name.trim() }); setRenaming(false); }}>{tc("save")}</PrimaryButton>}>
        <TextInput value={name} onChange={(e) => setName(e.target.value)} maxLength={60} aria-label={t("name")} />
      </Sheet>
    </div>
  );
}

function Stat({ label, highlight }: { label: string; highlight?: boolean }) {
  return <div className={`flex min-h-16 items-center justify-center rounded-[16px] px-2 text-[14px] font-semibold leading-tight ${highlight ? "bg-matcha text-forest" : "bg-white"}`}>{label}</div>;
}

/** Vertical destination timeline with drag-to-reorder. */
export function TripTimeline({ trip, onChanged }: { trip: Trip; onChanged: () => void }) {
  return (
    <Reorder.Group axis="y" values={trip.stops} onReorder={(stops) => actions.updateTrip(trip.id, { stops })} className="relative flex flex-col gap-4">
      <span className="absolute bottom-6 left-[27px] top-6 w-px bg-line" aria-hidden />
      {trip.stops.map((s, i) => <TimelineItem key={s.id} trip={trip} stop={s} index={i} onChanged={onChanged} />)}
    </Reorder.Group>
  );
}

function TimelineItem({ trip, stop, index, onChanged }: { trip: Trip; stop: Stop; index: number; onChanged: () => void }) {
  const t = useTranslations("trips");
  const tc = useTranslations("common");
  const range = useRange();
  const controls = useDragControls();
  const connections = useTripConnections();
  const d = getDestination(stop.destinationId);
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState(stop);
  const [activity, setActivity] = useState("");
  const active = isStopActive(stop);
  const past = isStopPast(stop);
  const n = connections([stop.id]);
  const move = (dir: -1 | 1) => {
    const j = index + dir;
    if (j < 0 || j >= trip.stops.length) return;
    const next = [...trip.stops];
    [next[index], next[j]] = [next[j], next[index]];
    actions.updateTrip(trip.id, { stops: next });
  };
  const toast = useToast();
  const meName = useApp((s) => s.me?.name);
  const dateErr = !draft.flexible && (!draft.arrival || !draft.departure || draft.departure < draft.arrival);

  return (
    <Reorder.Item value={stop} dragListener={false} dragControls={controls} className="relative flex gap-3">
      <div className="relative z-10 flex w-14 shrink-0 flex-col items-center pt-5">
        <span className={`flex h-4 w-4 items-center justify-center rounded-full ring-4 ring-sand ${active ? "bg-papaya" : past ? "bg-track" : "bg-forest"}`} aria-hidden />
      </div>
      <article className={`min-w-0 flex-1 overflow-hidden rounded-[24px] border border-line bg-white ${past ? "opacity-60" : ""}`}>
        <div className="relative">
          <Photo src={d?.photo} alt="" fallback={d?.fallback} seed={stop.destinationId} rounded={false} className="aspect-[16/9] w-full" />
          <button type="button" onPointerDown={(e) => controls.start(e)} onKeyDown={(e) => { if (e.key === "ArrowUp") { e.preventDefault(); move(-1); } if (e.key === "ArrowDown") { e.preventDefault(); move(1); } }}
            aria-label={`${t("reorder")} — ${d?.name}`} title={t("reorder")}
            className="absolute right-3 top-3 flex h-11 w-11 cursor-grab touch-none items-center justify-center rounded-full bg-white/90 active:cursor-grabbing">
            <GripVertical size={20} />
          </button>
          {active && <span className="t-label absolute left-3 top-3 rounded-full bg-papaya px-3 py-1.5 text-white">{t("now")}</span>}
        </div>
        <div className="p-5">
          <h3 className="font-serif text-[24px] leading-tight">{d?.name}</h3>
          <p className="mt-1 flex items-center gap-1.5 text-[14px] font-semibold text-secondary">
            <CalendarDays size={16} aria-hidden />{stop.flexible ? `${t("undated")}${stop.durationDays ? ` · ${tc("days", { count: stop.durationDays })}` : ""}` : range(stop.arrival, stop.departure)}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-[14px] text-muted"><Users size={16} aria-hidden />{t("connections", { count: n })}</p>

          <div className="mt-4">
            <p className="t-label mb-2 text-muted">{t("activities")}</p>
            <ul className="flex flex-wrap gap-2">
              {stop.activities.map((a) => (
                <li key={a} className="flex items-center gap-1 rounded-full bg-sand py-1.5 pl-3 pr-1 text-[14px]">
                  {a}
                  <button type="button" aria-label={`${tc("remove")} ${a}`} onClick={() => actions.updateStop(trip.id, stop.id, { activities: stop.activities.filter((x) => x !== a) })} className="flex h-7 w-7 items-center justify-center rounded-full"><X size={14} /></button>
                </li>
              ))}
            </ul>
            <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = activity.trim(); if (v && !stop.activities.includes(v)) actions.updateStop(trip.id, stop.id, { activities: [...stop.activities, v] }); setActivity(""); }}>
              <input value={activity} onChange={(e) => setActivity(e.target.value)} placeholder={t("activityPlaceholder")} aria-label={t("activities")} maxLength={60}
                className="h-11 min-w-0 flex-1 rounded-full border border-line bg-sand px-4 text-[14px] outline-none focus:border-forest" />
              <button type="submit" className="h-11 shrink-0 rounded-full bg-inactive px-4 text-[14px] font-semibold">{t("addActivity")}</button>
            </form>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {!past && <Link href={`/discover?stop=${stop.id}`} className="flex min-h-11 items-center gap-1.5 rounded-full bg-matcha px-4 text-[14px] font-semibold">{t("seeWho")}</Link>}
            {!past && <Link href={`/chats/group/${encodeURIComponent(groupId(stop.destinationId, stopMonth(stop)))}`} className="flex min-h-11 items-center gap-1.5 rounded-full border border-line px-4 text-[14px] font-semibold"><MessagesSquare size={16} />{t("group")}</Link>}
          </div>
          <div className="mt-2 flex gap-2">
            <IconButton label={t("editDates")} onClick={() => { setDraft(stop); setEdit(true); }} className="border border-line"><Pencil size={18} /></IconButton>
            {!past && <IconButton label={t("share")} onClick={async () => { const r = await shareLink(stopShareUrl(stop, meName), t("shareText", { city: d?.name ?? "" })); if (r === "copied") toast(t("linkCopied")); }} className="border border-line"><Share2 size={18} /></IconButton>}
            <IconButton label={`${t("removeStop")} — ${d?.name}`} onClick={() => { actions.removeStop(trip.id, stop.id); onChanged(); }} className="ml-auto text-papaya"><Trash2 size={18} /></IconButton>
          </div>
        </div>
      </article>

      <Sheet open={edit} onClose={() => setEdit(false)} title={d?.name}
        footer={<div className="flex gap-3"><SecondaryButton full={false} onClick={() => setEdit(false)}>{tc("cancel")}</SecondaryButton>
          <PrimaryButton disabled={dateErr} onClick={() => { actions.updateStop(trip.id, stop.id, { arrival: draft.arrival, departure: draft.departure, flexible: draft.flexible, durationDays: draft.durationDays ?? (draft.flexible ? 7 : undefined) }); setEdit(false); onChanged(); }}>{tc("save")}</PrimaryButton></div>}>
        <TravelDatePicker stop={draft} onChange={(p) => setDraft({ ...draft, ...p })} />
      </Sheet>
    </Reorder.Item>
  );
}
