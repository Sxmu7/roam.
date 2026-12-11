"use client";

import { ArrowLeft, Check, ShieldAlert, X } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { getProfile, isLive, useApp, useHydrated } from "@/lib/store";
import { supabase } from "@/lib/supabase/client";
import { PrimaryButton, SecondaryButton } from "./ui/Buttons";
import { Segmented } from "./ui/Controls";
import { useToast } from "./ui/Toast";

type ReportRow = {
  id: string; reported: string; reported_name: string; reporter_name: string; reason: string; details: string | null;
  status: "open" | "dismissed" | "actioned"; created_at: string; reports_against: number; suspended: boolean;
};
type VerificationRow = { id: string; profile_id: string; image_path: string; gesture: string; created_at: string; name: string; photos: string[]; selfie?: string };

/**
 * Moderation for admins (see README: "Make yourself an admin").
 * Everything is enforced in the database — this page only calls the admin RPCs.
 */
export function AdminScreen() {
  const t = useTranslations("admin");
  const hydrated = useHydrated();
  const session = useApp((s) => s.session);
  const localReports = useApp((s) => s.reports);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [tab, setTab] = useState<"reports" | "verifications">("reports");
  const live = hydrated && isLive();

  useEffect(() => {
    if (!live) return;
    void supabase()!.rpc("is_admin").then(({ data }) => setAllowed(data === true));
  }, [live, session]);

  return (
    <main className="mx-auto max-w-[720px] px-6 pb-16 pt-[calc(20px+var(--safe-top))]">
      <Link href="/you" className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full" aria-label={t("back")}><ArrowLeft size={22} /></Link>
      <h1 className="t-h1 mt-4">{t("title")}</h1>
      {!hydrated ? null : !live ? (
        <section className="mt-6 rounded-[24px] border border-line bg-white p-6">
          <p className="t-body">{t("demoOnly")}</p>
          <h2 className="t-label mt-6 text-muted">{t("localReports")}</h2>
          {localReports.length === 0 ? <p className="t-small mt-2 text-muted">{t("none")}</p> : (
            <ul className="mt-2">
              {localReports.map((r) => <li key={r.at} className="border-b border-line py-3 last:border-0"><span className="font-semibold">{getProfile(r.profileId)?.name ?? r.profileId}</span> · {r.reason}</li>)}
            </ul>
          )}
        </section>
      ) : allowed === null ? (
        <p className="t-body mt-6 text-muted">{t("checking")}</p>
      ) : !allowed ? (
        <section className="mt-6 rounded-[24px] bg-papaya-soft p-6">
          <p className="flex items-center gap-2 font-semibold"><ShieldAlert size={20} />{t("noAccess")}</p>
          <p className="t-small mt-2">{t("howTo")}</p>
          <pre className="mt-3 overflow-x-auto rounded-[12px] bg-white p-3 text-[12px]">insert into public.admins (user_id) select id from auth.users where email = &apos;you@example.com&apos;;</pre>
        </section>
      ) : (
        <>
          <div className="mt-6"><Segmented label={t("title")} value={tab} onChange={setTab} options={[{ value: "reports", label: t("reports") }, { value: "verifications", label: t("verifications") }]} /></div>
          {tab === "reports" ? <Reports /> : <Verifications />}
        </>
      )}
    </main>
  );
}

function Reports() {
  const t = useTranslations("admin");
  const tr = useTranslations("discover");
  const format = useFormatter();
  const toast = useToast();
  const [rows, setRows] = useState<ReportRow[] | null>(null);
  const load = useCallback(async () => {
    const { data, error } = await supabase()!.rpc("admin_reports");
    if (error) toast(t("error"));
    setRows((data as ReportRow[]) ?? []);
  }, [t, toast]);
  useEffect(() => { void load(); }, [load]);
  const act = async (id: string, action: "dismiss" | "suspend" | "unsuspend") => {
    const { error } = await supabase()!.rpc("admin_resolve_report", { p_report: id, p_action: action });
    toast(error ? t("error") : t("done"));
    void load();
  };
  if (!rows) return <p className="t-body mt-6 text-muted">{t("checking")}</p>;
  if (!rows.length) return <p className="t-body mt-6 text-muted">{t("none")}</p>;
  return (
    <ul className="mt-6 flex flex-col gap-3">
      {rows.map((r) => (
        <li key={r.id} className={`rounded-[24px] border border-line bg-white p-5 ${r.status !== "open" ? "opacity-60" : ""}`}>
          <p className="t-label text-muted">{format.dateTime(new Date(r.created_at), { dateStyle: "medium", timeStyle: "short" })} · {t(`status.${r.status}`)}</p>
          <p className="mt-2 text-[17px] font-semibold">{r.reported_name} {r.suspended && <span className="ml-1 rounded-full bg-papaya px-2 py-0.5 text-[12px] text-white">{t("suspended")}</span>}</p>
          <p className="t-small mt-1 text-muted">{t("reportedBy", { name: r.reporter_name, count: r.reports_against })}</p>
          <p className="mt-2 font-semibold">{tr.has(`reportReasons.${r.reason}`) ? tr(`reportReasons.${r.reason}`) : r.reason}</p>
          {r.details && <p className="t-small mt-1">{r.details}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            {r.status === "open" && <SecondaryButton full={false} onClick={() => act(r.id, "dismiss")}>{t("dismiss")}</SecondaryButton>}
            {r.suspended
              ? <SecondaryButton full={false} onClick={() => act(r.id, "unsuspend")}>{t("unsuspend")}</SecondaryButton>
              : <PrimaryButton full={false} tone="papaya" onClick={() => act(r.id, "suspend")}>{t("suspend")}</PrimaryButton>}
          </div>
        </li>
      ))}
    </ul>
  );
}

function Verifications() {
  const t = useTranslations("admin");
  const tv = useTranslations("verify");
  const toast = useToast();
  const [rows, setRows] = useState<VerificationRow[] | null>(null);
  const load = useCallback(async () => {
    const sb = supabase()!;
    const { data, error } = await sb.from("verification_requests")
      .select("id, profile_id, image_path, gesture, created_at, profiles(name, photos)").eq("status", "pending").order("created_at").limit(50);
    if (error) { toast(t("error")); setRows([]); return; }
    const list = await Promise.all((data ?? []).map(async (r) => {
      const p = r.profiles as unknown as { name: string; photos: { src: string }[] } | null;
      const signed = await sb.storage.from("verifications").createSignedUrl(String(r.image_path), 600);
      return {
        id: String(r.id), profile_id: String(r.profile_id), image_path: String(r.image_path), gesture: String(r.gesture), created_at: String(r.created_at),
        name: p?.name ?? "?", photos: (p?.photos ?? []).map((x) => x.src).slice(0, 3), selfie: signed.data?.signedUrl,
      };
    }));
    setRows(list);
  }, [t, toast]);
  useEffect(() => { void load(); }, [load]);
  const review = async (r: VerificationRow, approve: boolean) => {
    const sb = supabase()!;
    const { error } = await sb.rpc("admin_review_verification", { p_request: r.id, p_approve: approve });
    if (!error) await sb.storage.from("verifications").remove([r.image_path]); // selfie is not kept after the decision
    toast(error ? t("error") : t("done"));
    void load();
  };
  if (!rows) return <p className="t-body mt-6 text-muted">{t("checking")}</p>;
  if (!rows.length) return <p className="t-body mt-6 text-muted">{t("none")}</p>;
  return (
    <ul className="mt-6 flex flex-col gap-3">
      {rows.map((r) => (
        <li key={r.id} className="rounded-[24px] border border-line bg-white p-5">
          <p className="text-[17px] font-semibold">{r.name}</p>
          <p className="t-small text-muted">{t("gesture")}: {tv(`gestures.${r.gesture}`)}</p>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {r.selfie && <img src={r.selfie} alt={t("selfie")} className="col-span-2 row-span-2 aspect-square w-full rounded-[16px] object-cover ring-2 ring-papaya" />}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {r.photos.map((src) => <img key={src} src={src} alt="" className="aspect-square w-full rounded-[12px] object-cover" />)}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <SecondaryButton onClick={() => review(r, false)}><X size={18} />{t("reject")}</SecondaryButton>
            <PrimaryButton onClick={() => review(r, true)}><Check size={18} />{t("approve")}</PrimaryButton>
          </div>
        </li>
      ))}
    </ul>
  );
}
