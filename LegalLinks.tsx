import Link from "next/link";
import { useTranslations } from "next-intl";
import { LEGAL_PAGES } from "@/content/legal";

/** Impressum · Datenschutz · Nutzungsbedingungen — small footer links. */
export function LegalLinks({ className = "" }: { className?: string }) {
  const t = useTranslations("legal");
  return (
    <nav aria-label={t("nav")} className={`flex flex-wrap justify-center gap-x-4 text-[13px] text-muted ${className}`}>
      {LEGAL_PAGES.map((p) => <Link key={p} href={`/legal/${p}`} className="flex min-h-11 items-center underline-offset-4 hover:underline">{t(p)}</Link>)}
    </nav>
  );
}
