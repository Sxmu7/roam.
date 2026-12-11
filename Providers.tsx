"use client";

import { MotionConfig } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, type ReactNode } from "react";
import { setPlaceLocale } from "@/data/destinations";
import { claimPendingInvite } from "@/lib/community";
import { localNotify } from "@/lib/push";
import { hydrate, isLive, useApp } from "@/lib/store";
import { initPwa } from "@/lib/pwa";
import { startLive } from "@/lib/sync";
import { ToastProvider } from "./ui/Toast";

export function Providers({ children }: { children: ReactNode }) {
  // Set before children render so every place name below uses the current language.
  setPlaceLocale(useLocale());
  useEffect(() => {
    hydrate();
    if (isLive()) startLive();
    initPwa();
  }, []);
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>{children}<DemoNotifications /><InviteClaimer /></ToastProvider>
    </MotionConfig>
  );
}

/** Demo: show a notification for new matches and replies while the app is in the background. Live mode uses real push. */
function DemoNotifications() {
  const t = useTranslations("notifications");
  const session = useApp((s) => s.session);
  const matchCount = useApp((s) => s.matches.length);
  const lastIncoming = useApp((s) => Object.values(s.messages).flat().filter((m) => m.from !== "me").reduce((a, m) => Math.max(a, m.createdAt), 0));
  const seen = useRef<{ m: number; msg: number } | null>(null);
  useEffect(() => {
    if (session !== "demo") return;
    const prev = seen.current;
    seen.current = { m: matchCount, msg: lastIncoming };
    if (!prev) return;
    if (matchCount > prev.m) void localNotify("roam.", t("match"), "/chats");
    else if (lastIncoming > prev.msg) void localNotify("roam.", t("message"), "/chats");
  }, [session, matchCount, lastIncoming, t]);
  return null;
}

/** Live mode: credit whoever invited this member, once their profile exists. */
function InviteClaimer() {
  const ready = useApp((s) => s.session === "member" && !!s.me);
  useEffect(() => { if (ready && isLive()) void claimPendingInvite(); }, [ready]);
  return null;
}
