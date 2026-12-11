"use client";

import { setPushEnabled } from "./community";
import { isLive } from "./store";
import { supabase } from "./supabase/client";

/**
 * Push notifications for likes, matches, messages and invitations.
 * Live mode: the browser's push subscription is saved in Supabase; the server
 * (/api/push, called by a Supabase database webhook) sends the notifications.
 * Demo: notifications are shown locally by the service worker.
 */
const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

export type PushSupport = "unsupported" | "needsInstall" | "denied" | "available";

export function pushSupport(): PushSupport {
  if (typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator)) {
    // iPhone/iPad only offer web push to apps added to the home screen.
    const ios = typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);
    return ios ? "needsInstall" : "unsupported";
  }
  if (!("PushManager" in window) && /iphone|ipad|ipod/i.test(navigator.userAgent)) return "needsInstall";
  if (Notification.permission === "denied") return "denied";
  return "available";
}

const b64ToBytes = (b64: string) => {
  const s = atob((b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};

async function registration() {
  return (await navigator.serviceWorker.getRegistration()) ?? navigator.serviceWorker.register("/sw.js");
}

/** Asks for permission and subscribes. Returns true when notifications are on. */
export async function enablePush(locale: string): Promise<boolean> {
  if (pushSupport() !== "available") return false;
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return false;
  const reg = await registration();
  if (isLive() && VAPID && "PushManager" in window) {
    try {
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(VAPID) });
      const json = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
      const sb = supabase()!;
      const { data } = await sb.auth.getUser();
      if (!data.user) return false;
      const { error } = await sb.from("push_subscriptions").upsert({ endpoint: json.endpoint, profile_id: data.user.id, p256dh: json.keys.p256dh, auth: json.keys.auth, locale });
      if (error) return false;
    } catch {
      return false;
    }
  }
  setPushEnabled(true);
  return true;
}

export async function disablePush() {
  setPushEnabled(false);
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager?.getSubscription();
    if (sub) {
      if (isLive()) await supabase()?.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
      await sub.unsubscribe();
    }
  } catch { /* already gone */ }
}

/** Demo and foreground fallback: show a notification through the service worker when the app is in the background. */
export async function localNotify(title: string, body: string, url: string) {
  try {
    if (typeof window === "undefined" || Notification.permission !== "granted" || document.visibilityState === "visible") return;
    const reg = await navigator.serviceWorker.getRegistration();
    await reg?.showNotification(title, { body, icon: "/icons/icon-192.png", data: { url }, tag: url });
  } catch { /* not supported */ }
}
