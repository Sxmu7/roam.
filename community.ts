"use client";

import { useRef, useSyncExternalStore } from "react";
import { DEMO_PROFILES } from "@/data/profiles";
import { addDays, todayUTC } from "./dates";
import { isStopPast } from "./matching";
import { getState, isLive } from "./store";
import { supabase } from "./supabase/client";
import type { Stop } from "./types";

/**
 * Travel groups (one per destination and month), meetups inside them,
 * invites and selfie verification.
 *
 * Demo mode keeps everything on this device with scripted travellers.
 * Live mode reads and writes the Supabase tables from migrations 0003 and 0004;
 * the database checks membership, capacity and who may see what.
 */

export type GroupMessage = { id: string; from: string; text: string; at: number };
export type Meetup = {
  id: string; groupId: string; host: string; title: string; date: string; time: string;
  place: string; capacity: number; attendees: string[];
};
export type TravelGroup = { id: string; destinationId: string; month: string; members: string[] };
export type VerificationState = "none" | "pending" | "approved" | "rejected";

type CommunityState = {
  v: 1;
  joined: string[];
  messages: Record<string, GroupMessage[]>;
  meetups: Meetup[];
  /** Live mode: members per group as loaded from the database. */
  members: Record<string, string[]>;
  verification: VerificationState;
  invite: { code: string; joined: number } | null;
  pendingInvite: string | null;
  push: boolean;
};

const KEY = "roam:community:v1";
const fresh = (): CommunityState => ({
  v: 1, joined: [], messages: {}, meetups: [], members: {}, verification: "none", invite: null, pendingInvite: null, push: false,
});
let state = fresh();
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const p = JSON.parse(raw); if (p?.v === 1) state = { ...fresh(), ...p }; }
  } catch { /* start fresh */ }
}
function set(fn: (s: CommunityState) => CommunityState) {
  load();
  state = fn(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* full */ }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => { load(); listeners.add(l); return () => listeners.delete(l); };
const SERVER = fresh();

export function useCommunity<T>(sel: (s: CommunityState) => T): T {
  const cache = useRef<{ v: T } | null>(null);
  const get = (s: CommunityState) => {
    const v = sel(s);
    if (cache.current && JSON.stringify(cache.current.v) === JSON.stringify(v)) return cache.current.v;
    cache.current = { v };
    return v;
  };
  return useSyncExternalStore(subscribe, () => { load(); return get(state); }, () => get(SERVER));
}

const uid = () => Math.random().toString(36).slice(2, 10);

// ── Groups ─────────────────────────────────────────────────────────────────

/** "2027-01" for a stop: its arrival month, or this month for flexible plans. */
export function stopMonth(stop: Stop): string {
  return (stop.arrival ?? todayUTC()).slice(0, 7);
}
export const groupId = (destinationId: string, month: string) => `${destinationId}:${month}`;
export function parseGroupId(id: string): { destinationId: string; month: string } | null {
  const m = /^([a-z0-9-]+):(\d{4}-\d{2})$/.exec(id);
  return m ? { destinationId: m[1], month: m[2] } : null;
}

const monthEnd = (month: string) => addDays(`${month}-01`, 40).slice(0, 7) + "-01";
function touchesMonth(stop: Stop, month: string) {
  if (stop.flexible || !stop.arrival || !stop.departure) return true;
  return stop.arrival < monthEnd(month) && stop.departure >= `${month}-01`;
}

/** Groups the user can join: one per upcoming stop. */
export function groupsForMe(): TravelGroup[] {
  const s = getState();
  if (!s.me) return [];
  const seen = new Set<string>();
  const out: TravelGroup[] = [];
  for (const stop of s.me.trips.flatMap((t) => t.stops)) {
    if (isStopPast(stop)) continue;
    const id = groupId(stop.destinationId, stopMonth(stop));
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ id, destinationId: stop.destinationId, month: stopMonth(stop), members: membersOf(id) });
  }
  return out;
}

/** Demo: fictional travellers with a stop there that month. Live: as loaded. */
export function membersOf(id: string): string[] {
  load();
  if (isLive()) return state.members[id] ?? [];
  const g = parseGroupId(id);
  if (!g) return [];
  return DEMO_PROFILES.filter((p) => p.trips.some((t) => t.stops.some((st) => st.destinationId === g.destinationId && touchesMonth(st, g.month))))
    .map((p) => p.id);
}

const DEMO_LINES = [
  "Anyone up for a sunset walk tomorrow?",
  "Just landed — which hostels are you all staying at?",
  "Found a great little taco place near the centre, happy to share the pin later.",
  "Free walking tour at 10:00 on Saturday, who's in?",
  "Coffee recommendations very welcome ☕",
];
const DEMO_MEETUPS = ["Sunset drinks", "Free walking tour", "Street food crawl"];

function seedDemoGroup(id: string) {
  if (state.messages[id]) return;
  const members = membersOf(id);
  const g = parseGroupId(id)!;
  const hash = [...id].reduce((a, c) => a + c.charCodeAt(0), 0);
  const msgs: GroupMessage[] = members.slice(0, 3).map((m, i) => ({
    id: `seed-${id}-${i}`, from: m, text: DEMO_LINES[(hash + i) % DEMO_LINES.length], at: Date.now() - (3 - i) * 3_600_000,
  }));
  const meetups: Meetup[] = members.length ? [{
    id: `seed-${id}`, groupId: id, host: members[0], title: DEMO_MEETUPS[hash % DEMO_MEETUPS.length],
    date: `${g.month}-01` < todayUTC() ? addDays(todayUTC(), 2) : `${g.month}-${String(10 + (hash % 15)).padStart(2, "0")}`,
    time: "19:00", place: "Main square", capacity: 8, attendees: members.slice(0, 3),
  }] : [];
  set((s) => ({ ...s, messages: { ...s.messages, [id]: msgs }, meetups: [...s.meetups, ...meetups] }));
}

export async function joinGroup(id: string): Promise<boolean> {
  const g = parseGroupId(id);
  if (!g) return false;
  if (isLive()) {
    const sb = supabase()!;
    const { error } = await sb.rpc("join_group", { p_destination: g.destinationId, p_month: `${g.month}-01` });
    if (error) return false;
    set((s) => ({ ...s, joined: [...new Set([...s.joined, id])] }));
    await refreshGroup(id);
    return true;
  }
  seedDemoGroup(id);
  set((s) => ({ ...s, joined: [...new Set([...s.joined, id])] }));
  return true;
}

export function leaveGroup(id: string) {
  set((s) => ({ ...s, joined: s.joined.filter((x) => x !== id) }));
  if (isLive()) void (async () => {
    const sb = supabase()!;
    const { data } = await sb.auth.getUser();
    if (data.user) await sb.from("group_members").delete().eq("group_id", id).eq("profile_id", data.user.id);
  })();
}

export async function sendGroupMessage(id: string, text: string) {
  const body = text.trim().slice(0, 2000);
  if (!body) return;
  const msg: GroupMessage = { id: uid(), from: "me", text: body, at: Date.now() };
  set((s) => ({ ...s, messages: { ...s.messages, [id]: [...(s.messages[id] ?? []), msg] } }));
  if (isLive()) {
    const sb = supabase()!;
    const { data } = await sb.auth.getUser();
    if (data.user) await sb.from("group_messages").insert({ group_id: id, sender: data.user.id, body });
  }
}

export async function createMeetup(m: Omit<Meetup, "id" | "host" | "attendees">): Promise<boolean> {
  if (isLive()) {
    const sb = supabase()!;
    const { error } = await sb.rpc("create_event", {
      p_group: m.groupId, p_title: m.title, p_date: m.date, p_time: m.time, p_place: m.place, p_capacity: m.capacity,
    });
    if (error) return false;
    await refreshGroup(m.groupId);
    return true;
  }
  set((s) => ({ ...s, meetups: [...s.meetups, { ...m, id: uid(), host: "me", attendees: ["me"] }] }));
  return true;
}

/** Returns false when the meetup is full. */
export async function joinMeetup(id: string): Promise<boolean> {
  const m = state.meetups.find((x) => x.id === id);
  if (!m) return false;
  if (isLive()) {
    const { data, error } = await supabase()!.rpc("join_event", { p_event: id });
    await refreshGroup(m.groupId);
    return !error && data === true;
  }
  if (m.attendees.includes("me")) return true;
  if (m.attendees.length >= m.capacity) return false;
  set((s) => ({ ...s, meetups: s.meetups.map((x) => (x.id === id ? { ...x, attendees: [...x.attendees, "me"] } : x)) }));
  return true;
}

export async function leaveMeetup(id: string) {
  set((s) => ({ ...s, meetups: s.meetups.map((x) => (x.id === id ? { ...x, attendees: x.attendees.filter((a) => a !== "me") } : x)) }));
  if (isLive()) {
    const sb = supabase()!;
    const { data } = await sb.auth.getUser();
    if (data.user) await sb.from("event_attendees").delete().eq("event_id", id).eq("profile_id", data.user.id);
  }
}

/** Live mode: load members, messages and meetups of one group. My own id is shown as "me". */
export async function refreshGroup(id: string) {
  const sb = supabase();
  if (!sb || !isLive()) return;
  const { data: auth } = await sb.auth.getUser();
  const meId = auth.user?.id;
  const swap = (x: string) => (x === meId ? "me" : x);
  const [mem, msgs, evs] = await Promise.all([
    sb.from("group_members").select("profile_id").eq("group_id", id),
    sb.from("group_messages").select("id, sender, body, created_at").eq("group_id", id).order("created_at").limit(300),
    sb.from("events").select("id, group_id, host, title, date, time, place, capacity, event_attendees(profile_id)").eq("group_id", id).order("date"),
  ]);
  if (mem.error) return;
  const members = (mem.data ?? []).map((r) => String(r.profile_id)).filter((x) => x !== meId);
  const isMember = (mem.data ?? []).some((r) => r.profile_id === meId);
  set((s) => ({
    ...s,
    joined: isMember ? [...new Set([...s.joined, id])] : s.joined.filter((x) => x !== id),
    members: { ...s.members, [id]: members },
    messages: { ...s.messages, [id]: (msgs.data ?? []).map((r) => ({ id: String(r.id), from: swap(String(r.sender)), text: String(r.body), at: Date.parse(String(r.created_at)) })) },
    meetups: [
      ...s.meetups.filter((m) => m.groupId !== id),
      ...(evs.data ?? []).map((r) => ({
        id: String(r.id), groupId: id, host: swap(String(r.host)), title: String(r.title), date: String(r.date), time: String(r.time),
        place: String(r.place), capacity: Number(r.capacity),
        attendees: ((r.event_attendees as { profile_id: string }[] | null) ?? []).map((a) => swap(a.profile_id)),
      })),
    ],
  }));
}

/** Live mode: subscribe to one group's chat and meetups while its screen is open. */
export function watchGroup(id: string): () => void {
  const sb = supabase();
  if (!sb || !isLive()) return () => {};
  void refreshGroup(id);
  let t: ReturnType<typeof setTimeout> | undefined;
  const soon = () => { clearTimeout(t); t = setTimeout(() => void refreshGroup(id), 250); };
  const ch = sb.channel(`group-${id}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "group_messages", filter: `group_id=eq.${id}` }, soon)
    .on("postgres_changes", { event: "*", schema: "public", table: "events", filter: `group_id=eq.${id}` }, soon)
    .on("postgres_changes", { event: "*", schema: "public", table: "event_attendees" }, soon)
    .subscribe();
  return () => { clearTimeout(t); void sb.removeChannel(ch); };
}

// ── Invites ────────────────────────────────────────────────────────────────

/** Remembers an invite code from /invite/<code> until the profile exists. */
export function rememberInvite(code: string) {
  const clean = code.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 16);
  if (clean) set((s) => ({ ...s, pendingInvite: clean }));
}

/** Live mode: credits the inviter once the new member's profile is saved. */
export async function claimPendingInvite() {
  load();
  const code = state.pendingInvite;
  if (!code || !isLive()) return;
  const { error } = await supabase()!.rpc("claim_invite", { p_code: code });
  if (!error) set((s) => ({ ...s, pendingInvite: null }));
}

export async function loadInvite(): Promise<{ code: string; joined: number }> {
  if (isLive()) {
    const { data } = await supabase()!.rpc("my_invites");
    const row = (data as { invite_code: string; joined: number }[] | null)?.[0];
    if (row) {
      const inv = { code: row.invite_code, joined: Number(row.joined) };
      set((s) => ({ ...s, invite: inv }));
      return inv;
    }
  }
  load();
  if (state.invite) return state.invite;
  const inv = { code: `demo${uid().slice(0, 4)}`, joined: 0 };
  set((s) => ({ ...s, invite: inv }));
  return inv;
}

// ── Selfie verification ───────────────────────────────────────────────────

export const GESTURES = ["thumbsUp", "peace", "wave", "pointUp"] as const;
export type Gesture = (typeof GESTURES)[number];

/**
 * Demo: approved after a short pause, clearly labelled as simulated.
 * Live: the selfie goes to a private bucket only admins can read, and an admin approves it.
 */
export async function submitVerification(file: Blob, gesture: Gesture, onApproved: () => void): Promise<boolean> {
  if (isLive()) {
    const sb = supabase()!;
    const { data } = await sb.auth.getUser();
    if (!data.user) return false;
    const path = `${data.user.id}/${Date.now()}.jpg`;
    const up = await sb.storage.from("verifications").upload(path, file, { contentType: file.type || "image/jpeg" });
    if (up.error) return false;
    const { error } = await sb.from("verification_requests").insert({ profile_id: data.user.id, image_path: path, gesture });
    if (error) return false;
    set((s) => ({ ...s, verification: "pending" }));
    return true;
  }
  set((s) => ({ ...s, verification: "pending" }));
  setTimeout(() => { set((s) => ({ ...s, verification: "approved" })); onApproved(); }, 2500);
  return true;
}

export async function refreshVerification() {
  const sb = supabase();
  if (!sb || !isLive()) return;
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return;
  const { data } = await sb.from("verification_requests").select("status").eq("profile_id", auth.user.id).order("created_at", { ascending: false }).limit(1);
  const st = data?.[0]?.status as VerificationState | undefined;
  if (st) set((s) => ({ ...s, verification: st }));
}

export function setPushEnabled(on: boolean) { set((s) => ({ ...s, push: on })); }
export function resetCommunity() { set(() => fresh()); }
