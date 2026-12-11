"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { actions } from "@/lib/store";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { LanguageSelector } from "./LanguageSelector";
import { PrimaryButton, SecondaryButton } from "./ui/Buttons";
import { FieldError, TextInput } from "./ui/Controls";
import { LegalLinks } from "./LegalLinks";
import { Wordmark } from "./ui/Wordmark";

const schema = z.object({ email: z.email() });

export function LoginScreen() {
  const t = useTranslations("login");
  const tc = useTranslations("common");
  const router = useRouter();
  const [state, setState] = useState<"idle" | "sent" | "error">("idle");
  // Arrived from the end of onboarding: the profile is ready and only needs an account.
  const [saving, setSaving] = useState(false);
  useEffect(() => { setSaving(new URLSearchParams(window.location.search).has("save")); }, []);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<{ email: string }>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async ({ email }) => {
    const sb = supabase();
    if (!sb) return;
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: `${location.origin}/auth/callback` } });
    setState(error ? "error" : "sent");
  });

  return (
    <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-6 pb-[calc(24px+var(--safe-bottom))] pt-[calc(8px+var(--safe-top))]">
      <header className="-mx-2 flex items-center justify-between">
        <button type="button" onClick={() => router.push("/")} aria-label={tc("back")} className="flex h-11 w-11 items-center justify-center rounded-full"><ArrowLeft size={24} /></button>
        <Wordmark size={18} />
        <LanguageSelector />
      </header>
      <h1 className="t-hero mt-10">{saving ? t("saveTitle") : t("title")}</h1>
      <p className="t-body mt-3 text-muted">{saving ? t("saveBody") : t("subtitle")}</p>

      <form onSubmit={onSubmit} noValidate className="mt-8 flex flex-col gap-3">
        <label className="flex flex-col gap-2">
          <span className="t-label text-muted">{t("email")}</span>
          <TextInput type="email" autoComplete="email" placeholder={t("emailPlaceholder")} disabled={!isSupabaseConfigured} invalid={!!errors.email} {...register("email")} />
        </label>
        <FieldError>{errors.email && t("invalidEmail")}</FieldError>
        {state === "sent" && <p role="status" className="rounded-[16px] bg-matcha p-4 text-[14px] font-medium">{t("linkSent")}</p>}
        {state === "error" && <p role="alert" className="rounded-[16px] bg-papaya-soft p-4 text-[14px] font-medium">{t("error")}</p>}
        <PrimaryButton type="submit" disabled={!isSupabaseConfigured} loading={isSubmitting}>{t("sendLink")}</PrimaryButton>
        {!isSupabaseConfigured && <p className="t-small text-muted">{t("notConfigured")}</p>}
      </form>

      {!saving && <section className="mt-auto rounded-[24px] bg-forest p-6 text-white">
        <p className="t-label flex items-center gap-2 text-matcha"><Sparkles size={14} />{t("demoTitle")}</p>
        <p className="t-body mt-3 text-white/80">{t("demoBody")}</p>
        <SecondaryButton variant="light" className="mt-5" onClick={() => { actions.startDemo(); router.push("/discover"); }}>{t("demoCta")}</SecondaryButton>
      </section>}
      <LegalLinks className="mt-4" />
    </div>
  );
}
