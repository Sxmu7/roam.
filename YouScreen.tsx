"use client";

import { BadgeCheck, ChevronRight, Eye, Gift, Globe, LogOut, ScrollText, ShieldCheck, Smartphone, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { LOCALE_NAMES, type Locale } from "@/i18n/config";
import { ageFrom } from "@/lib/dates";
import { actions, useApp, useLookup } from "@/lib/store";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { stopLive } from "@/lib/sync";
import { usePwaInstall } from "@/lib/pwa";
import { InviteSheet, PushToggle, VerifySheet } from "./CommunitySheets";
import { InstallSheet } from "./InstallPrompt";
import { LEGAL_PAGES } from "@/content/legal";
import { resetCommunity, useCommunity } from "@/lib/community";
import { LanguageList } from "./LanguageSelector";
import { ProfileCard } from "./ProfileCard";
import { PrimaryButton, SecondaryButton } from "./ui/Buttons";
import { SectionLabel, Toggle } from "./ui/Controls";
import { Photo } from "./ui/Photo";
import { Sheet } from "./ui/Sheet";
import { homeCountryName } from "@/data/places";

export function YouScreen() {
  const profileOf = useLookup();
  const t = useTranslations("you");
  const to = useTranslations("onboarding");
  const tn = useTranslations("nav");
  const td = useTranslations("discover");
  const tl = useTranslations("labels");
  const router = useRouter();
  const locale = useLocale() as Locale;
  const me = useApp((s) => s.me)!;
  const session = useApp((s) => s.session);
  const privacy = useApp((s) => s.privacy);
  const blocked = useApp((s) => s.blocked);
  const [preview, setPreview] = useState(false);
  const [lang, setLang] = useState(false);
  const [del, setDel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [install, setInstall] = useState(false);
  const ti = useTranslations("install");
  const pwa = usePwaInstall();
  const [inviting, setInviting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const tc = useTranslations("community");
  const tlg = useTranslations("legal");
  const verification = useCommunity((s) => s.verification);

  const edit = (step: number) => { actions.loadDraftFromMe(); router.push(`/onboarding/${step}?edit=1`); };
  const rows: { label: string; value?: string; step: number }[] = [
    { label: to("name.placeholder"), value: me.name, step: 1 },
    { label: t("age"), value: String(ageFrom(me.birthday)), step: 2 },
    { label: t("home"), value: `${me.home.city}, ${homeCountryName(me.home.country)}`, step: 3 },
    { label: td("speaks"), value: String(me.languages.length), step: 4 },
    { label: t("travellingAs"), value: tl(`companions.${me.companions}`), step: 8 },
    { label: td("style"), value: String(me.styles.length), step: 9 },
    { label: td("lookingFor"), value: String(me.intentions.length), step: 10 },
    { label: t("preferences"), step: 11 },
    { label: td("chasing"), value: String(me.bucket.length), step: 12 },
    { label: t("prompts"), value: `${me.prompts.length}/3`, step: 13 },
    { label: t("photos"), value: `${me.photos.length}/6`, step: 14 },
  ];
  const logout = async () => {
    const sb = supabase();
    stopLive();
    if (sb) await sb.auth.signOut();
    actions.reset();
    resetCommunity();
    router.replace("/");
  };

  return (
    <div className="px-6 pt-[calc(20px+var(--safe-top))] lg:px-0 lg:pt-8">
      <h1 className="t-h1 mb-6">{t("title")}</h1>

      <section className="flex items-center gap-4 rounded-[24px] bg-white p-5">
        <Photo src={me.photos[0]?.src} alt="" seed="me" className="h-20 w-20 shrink-0 !rounded-full" />
        <div className="min-w-0 flex-1">
          <p className="t-name flex items-center gap-2"><span>{me.name}{!privacy.hideAge && <span className="text-muted">, {ageFrom(me.birthday)}</span>}</span>{me.verified && <BadgeCheck size={22} className="text-papaya" />}</p>
          <p className="t-small text-muted">{me.home.city}, {homeCountryName(me.home.country)}</p>
        </div>
      </section>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <SecondaryButton onClick={() => setPreview(true)}><Eye size={18} />{t("preview")}</SecondaryButton>
        <Link href="/trips" className="flex h-14 items-center justify-center rounded-full border border-line bg-white text-[15px] font-semibold">{tn("trips")}</Link>
      </div>
      {session === "demo" && <p className="t-small mt-4 rounded-[16px] bg-papaya-soft px-4 py-3 font-medium">{t("demoNotice")}</p>}

      <Group title={t("editProfile")}>
        {rows.map((r) => (
          <button type="button" key={r.step} onClick={() => edit(r.step)} className="flex min-h-14 w-full items-center justify-between gap-3 border-b border-line py-3 text-left last:border-0">
            <span className="text-[15px] font-medium">{r.label}</span>
            <span className="flex items-center gap-1 text-muted"><span className="max-w-[140px] truncate text-[14px]">{r.value}</span><ChevronRight size={18} /></span>
          </button>
        ))}
      </Group>

      <Group title={t("appLanguage")}>
        <button type="button" onClick={() => setLang(true)} className="flex min-h-14 w-full items-center justify-between py-3 text-left">
          <span className="flex flex-col"><span className="flex items-center gap-2 text-[15px] font-medium"><Globe size={18} />{LOCALE_NAMES[locale]}</span><span className="t-small text-muted">{t("appLanguageHint")}</span></span>
          <ChevronRight size={18} className="text-muted" />
        </button>
      </Group>

      <Group title={tc("section")}>
        <Row icon={<ShieldCheck size={18} />} label={me.verified ? tc("verified") : tc("verify")}
          hint={me.verified ? tc("verifiedHint") : verification === "pending" ? tc("verifyPending") : tc("verifyHint")} onClick={() => setVerifying(true)} />
        <Row icon={<Gift size={18} />} label={tc("invite")} hint={tc("inviteHint")} onClick={() => setInviting(true)} />
        <PushToggle />
      </Group>

      {pwa.available && (
        <Group title={ti("section")}>
          <button type="button" onClick={() => setInstall(true)} className="flex min-h-14 w-full items-center justify-between py-3 text-left">
            <span className="flex flex-col"><span className="flex items-center gap-2 text-[15px] font-medium"><Smartphone size={18} />{ti("row")}</span><span className="t-small text-muted">{ti("rowHint")}</span></span>
            <ChevronRight size={18} className="text-muted" />
          </button>
        </Group>
      )}

      <Group title={t("privacy")}>
        <Toggle checked={privacy.profileVisible} onChange={(v) => actions.setPrivacy({ profileVisible: v })} label={t("profileVisible")} hint={t("profileVisibleHint")} />
        <Toggle checked={privacy.nearbyVisible} onChange={(v) => actions.setPrivacy({ nearbyVisible: v })} label={t("nearbyVisible")} hint={t("nearbyVisibleHint")} />
        <Toggle checked={privacy.showApproxDistance} onChange={(v) => actions.setPrivacy({ showApproxDistance: v })} label={t("approxDistance")} />
        <Toggle checked={privacy.hideAge} onChange={(v) => actions.setPrivacy({ hideAge: v })} label={t("hideAge")} />
        <Toggle checked={privacy.translationConsent} onChange={(v) => actions.setPrivacy({ translationConsent: v })} label={t("translation")} hint={t("translationHint")} />
        <div className="flex min-h-14 items-center justify-between py-3">
          <span className="text-[15px] font-medium">{t("location")}</span>
          <span className="rounded-full bg-inactive px-3 py-1 text-[13px] font-semibold text-muted">{t(`locationState.${privacy.locationPermission}`)}</span>
        </div>
      </Group>

      <Group title={t("blocked")}>
        {blocked.length === 0 ? <p className="t-small py-3 text-muted">{t("noneBlocked")}</p> : blocked.map((id) => {
          const p = profileOf(id);
          return (
            <div key={id} className="flex min-h-14 items-center justify-between py-2">
              <span className="font-medium">{p?.name ?? id}</span>
              <button type="button" onClick={() => actions.unblock(id)} className="min-h-11 rounded-full px-3 text-[14px] font-semibold underline underline-offset-4">{t("unblock")}</button>
            </div>
          );
        })}
      </Group>

      <Group title={t("account")}>
        <button type="button" onClick={logout} className="flex min-h-14 w-full items-center gap-3 border-b border-line py-3 text-left font-medium"><LogOut size={18} />{t("logout")}</button>
        <button type="button" onClick={() => setDel(true)} className="flex min-h-14 w-full items-center gap-3 py-3 text-left font-medium text-papaya"><Trash2 size={18} />{t("deleteAccount")}</button>
      </Group>
      <Group title={tlg("nav")}>
        {LEGAL_PAGES.map((p) => (
          <Link key={p} href={`/legal/${p}`} className="flex min-h-14 items-center justify-between border-b border-line py-3 last:border-0">
            <span className="flex items-center gap-2 text-[15px] font-medium"><ScrollText size={18} />{tlg(p)}</span><ChevronRight size={18} className="text-muted" />
          </Link>
        ))}
        {session === "member" && (
          <Link href="/admin" className="flex min-h-14 items-center justify-between py-3"><span className="text-[15px] font-medium">{tc("moderation")}</span><ChevronRight size={18} className="text-muted" /></Link>
        )}
      </Group>
      <p className="t-small mt-6 text-center text-muted">roam. · {isSupabaseConfigured ? "Supabase" : "Local demo"}</p>
      <InviteSheet open={inviting} onClose={() => setInviting(false)} />
      <VerifySheet open={verifying} onClose={() => setVerifying(false)} />

      <InstallSheet open={install} onClose={() => setInstall(false)} />
      <Sheet open={preview} onClose={() => setPreview(false)} label={t("preview")}><ProfileCard profile={me} readOnly hideAge={privacy.hideAge} /></Sheet>
      <Sheet open={lang} onClose={() => setLang(false)} title={t("appLanguage")}><p className="t-small mb-4 text-muted">{t("appLanguageHint")}</p><LanguageList /></Sheet>
      <Sheet open={del} onClose={() => setDel(false)} title={t("deleteAccount")}
        footer={<PrimaryButton tone="papaya" loading={busy} onClick={async () => { setBusy(true); await actions.deleteAccount(); resetCommunity(); router.replace("/"); }}>{t("deleteCta")}</PrimaryButton>}>
        <p className="t-body text-muted">{t("deleteConfirm")}</p>
      </Sheet>
    </div>
  );
}

function Row({ icon, label, hint, onClick }: { icon: React.ReactNode; label: string; hint?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-14 w-full items-center justify-between gap-3 border-b border-line py-3 text-left">
      <span className="flex flex-col"><span className="flex items-center gap-2 text-[15px] font-medium">{icon}{label}</span>{hint && <span className="t-small text-muted">{hint}</span>}</span>
      <ChevronRight size={18} className="shrink-0 text-muted" />
    </button>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <SectionLabel className="mb-3">{title}</SectionLabel>
      <div className="rounded-[24px] border border-line bg-white px-5">{children}</div>
    </section>
  );
}
