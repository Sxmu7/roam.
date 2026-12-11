"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { reportClientError } from "@/lib/report-error";
import { Wordmark } from "@/components/ui/Wordmark";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => reportClientError(error, "error-boundary"), [error]);
  const t = useTranslations("errors");
  const tc = useTranslations("common");
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col justify-center px-6" role="alert">
      <Wordmark size={22} />
      <h1 className="t-hero mt-8">{t("generic")}</h1>
      <p className="t-body mt-3 text-muted">{t("genericBody")}</p>
      <button onClick={reset} className="mt-10 h-14 rounded-full bg-forest font-semibold text-white">{tc("retry")}</button>
    </main>
  );
}
