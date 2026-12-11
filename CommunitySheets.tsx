"use client";

import { BadgeCheck, Camera, Copy, Hand, Share2, ThumbsUp } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { GESTURES, loadInvite, rememberInvite, refreshVerification, submitVerification, useCommunity, type Gesture } from "@/lib/community";
import { disablePush, enablePush, pushSupport, type PushSupport } from "@/lib/push";
import { shareLink } from "@/lib/share";
import { absoluteUrl } from "@/lib/site";
import { actions, isLive, useApp } from "@/lib/store";
import { PrimaryButton, SecondaryButton } from "./ui/Buttons";
import { Toggle } from "./ui/Controls";
import { Sheet } from "./ui/Sheet";
import { useToast } from "./ui/Toast";
import { Wordmark } from "./ui/Wordmark";

/** Invites: three friends who join earn the "Founding roamer" badge. */
export const INVITE_GOAL = 3;

export function InviteSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations("invite");
  const toast = useToast();
  const invite = useCommunity((s) => s.invite);
  useEffect(() => { if (open) void loadInvite(); }, [open]);
  const url = invite ? absoluteUrl(`/invite/${invite.code}`) : "";
  const joined = invite?.joined ?? 0;
  const share = async () => {
    const r = await shareLink(url, t("shareText"));
    if (r === "copied") toast(t("copied"));
  };
  return (
    <Sheet open={open} onClose={onClose} title={t("title")}
      footer={<PrimaryButton disabled={!invite} onClick={share}><Share2 size={18} />{t("share")}</PrimaryButton>}>
      <p className="t-body text-muted">{t("body", { goal: INVITE_GOAL })}</p>
      <div className="mt-5 flex items-center gap-2 rounded-[16px] border border-line bg-white p-2 pl-4">
        <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{url || "…"}</span>
        <button type="button" aria-label={t("copy")} disabled={!invite}
          onClick={async () => { try { await navigator.clipboard.writeText(url); toast(t("copied")); } catch { /* blocked */ } }}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-sand"><Copy size={18} /></button>
      </div>
      <div className="mt-6 rounded-[20px] bg-matcha p-5">
        <p className="t-label text-secondary">{t("progress", { joined: Math.min(joined, INVITE_GOAL), goal: INVITE_GOAL })}</p>
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/70"><div className="h-full rounded-full bg-papaya transition-[width] duration-300" style={{ width: `${Math.min(1, joined / INVITE_GOAL) * 100}%` }} /></div>
        <p className="t-small mt-3 font-medium">{joined >= INVITE_GOAL ? t("badgeEarned") : t("badgeHint")}</p>
      </div>
      {!isLive() && <p className="t-small mt-4 text-muted">{t("demoNote")}</p>}
    </Sheet>
  );
}

const GESTURE_ICON: Record<Gesture, string> = { thumbsUp: "👍", peace: "✌️", wave: "👋", pointUp: "☝️" };

export function VerifySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations("verify");
  const toast = useToast();
  const status = useCommunity((s) => s.verification);
  const verified = useApp((s) => s.me?.verified ?? false);
  const [gesture, setGesture] = useState<Gesture>("thumbsUp");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setGesture(GESTURES[Math.floor(Math.random() * GESTURES.length)]);
    setFile(null); setPreview("");
    void refreshVerification();
  }, [open]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const pick = (f: File | undefined) => {
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size > 5 * 1024 * 1024) { toast(t("badFile")); return; }
    setFile(f); setPreview(URL.createObjectURL(f));
  };
  const submit = async () => {
    if (!file) return;
    setBusy(true);
    const ok = await submitVerification(file, gesture, () => actions.updateMe({ verified: true }));
    setBusy(false);
    if (!ok) toast(t("failed"));
  };

  const done = verified || status === "approved";
  return (
    <Sheet open={open} onClose={onClose} title={t("title")}
      footer={done || status === "pending" ? <PrimaryButton onClick={onClose}>{t("close")}</PrimaryButton>
        : file ? <div className="flex gap-3"><SecondaryButton full={false} onClick={() => input.current?.click()}>{t("retake")}</SecondaryButton><PrimaryButton loading={busy} onClick={submit}>{t("submit")}</PrimaryButton></div>
        : <PrimaryButton onClick={() => input.current?.click()}><Camera size={18} />{t("take")}</PrimaryButton>}>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" capture="user" className="sr-only" tabIndex={-1} aria-hidden
        onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      {done ? (
        <div className="flex flex-col items-center py-6 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-matcha"><BadgeCheck size={32} className="text-papaya" /></span>
          <p className="t-h2 mt-4">{t("doneTitle")}</p>
          <p className="t-body mt-2 text-muted">{isLive() ? t("doneBody") : t("demoDone")}</p>
        </div>
      ) : status === "pending" ? (
        <div className="flex flex-col items-center py-6 text-center">
          <span className="flex h-16 w-16 animate-pulse items-center justify-center rounded-full bg-matcha"><Hand size={30} className="text-secondary" /></span>
          <p className="t-h2 mt-4">{t("pendingTitle")}</p>
          <p className="t-body mt-2 text-muted">{isLive() ? t("pendingBody") : t("demoPending")}</p>
        </div>
      ) : (
        <>
          {status === "rejected" && <p className="t-small mb-4 rounded-[16px] bg-papaya-soft px-4 py-3 font-medium">{t("rejected")}</p>}
          <p className="t-body text-muted">{t("body")}</p>
          <div className="mt-5 flex items-center gap-4 rounded-[20px] bg-forest p-5 text-white">
            <span className="text-[44px] leading-none" aria-hidden>{GESTURE_ICON[gesture]}</span>
            <span><span className="t-label block text-matcha">{t("yourGesture")}</span><span className="mt-1 block text-[18px] font-semibold">{t(`gestures.${gesture}`)}</span></span>
          </div>
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt={t("preview")} className="mt-4 aspect-square w-full rounded-[20px] object-cover" />
          )}
          <p className="t-small mt-4 flex gap-2 text-muted"><ThumbsUp size={16} className="mt-0.5 shrink-0" />{t("privacy")}</p>
        </>
      )}
    </Sheet>
  );
}

export function PushToggle() {
  const t = useTranslations("notifications");
  const locale = useLocale();
  const toast = useToast();
  const on = useCommunity((s) => s.push);
  const [support, setSupport] = useState<PushSupport>("available");
  useEffect(() => setSupport(pushSupport()), []);
  const hint = support === "needsInstall" ? t("needsInstall") : support === "denied" ? t("denied") : support === "unsupported" ? t("unsupported") : t("hint");
  return (
    <Toggle checked={on} disabled={support !== "available" && !on} label={t("toggle")} hint={hint}
      onChange={async (v) => {
        if (!v) { await disablePush(); return; }
        const ok = await enablePush(locale);
        if (!ok) { setSupport(pushSupport()); toast(t("failed")); }
      }} />
  );
}

export function InviteLanding({ code }: { code: string }) {
  const t = useTranslations("invite");
  useEffect(() => { rememberInvite(code); }, [code]);
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-6 pb-[calc(24px+var(--safe-bottom))] pt-[calc(20px+var(--safe-top))]">
      <Wordmark size={22} />
      <p className="t-label mt-auto text-secondary">{t("landingLabel")}</p>
      <h1 className="t-hero mt-3">{t("landingTitle")}</h1>
      <p className="t-body mt-4 text-muted">{t("landingBody")}</p>
      <div className="mt-10 flex flex-col gap-3">
        <Link href="/onboarding/1" className="flex h-14 items-center justify-center rounded-full bg-forest text-[16px] font-semibold text-white">{t("landingCta")}</Link>
        <Link href="/login" className="flex h-14 items-center justify-center rounded-full border border-line bg-white text-[15px] font-semibold">{t("landingLogin")}</Link>
      </div>
    </main>
  );
}
