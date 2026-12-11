import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Wordmark } from "@/components/ui/Wordmark";
import { LEGAL_PAGES, legalDoc, type LegalPage } from "@/content/legal";

type Props = { params: Promise<{ page: string }> };
const isPage = (p: string): p is LegalPage => (LEGAL_PAGES as string[]).includes(p);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { page } = await params;
  if (!isPage(page)) return {};
  return { title: legalDoc(page, await getLocale()).title };
}

export default async function LegalPageView({ params }: Props) {
  const { page } = await params;
  if (!isPage(page)) notFound();
  const locale = await getLocale();
  const doc = legalDoc(page, locale);
  const t = await getTranslations("legal");
  return (
    <main className="mx-auto max-w-[680px] px-6 pb-[calc(40px+var(--safe-bottom))] pt-[calc(20px+var(--safe-top))]">
      <Link href="/" aria-label="roam."><Wordmark size={22} /></Link>
      <nav className="mt-8 flex flex-wrap gap-2" aria-label={t("nav")}>
        {LEGAL_PAGES.map((p) => (
          <Link key={p} href={`/legal/${p}`} aria-current={p === page ? "page" : undefined}
            className={`flex min-h-11 items-center rounded-full px-4 text-[14px] font-semibold ${p === page ? "bg-forest text-white" : "border border-line bg-white"}`}>
            {t(p)}
          </Link>
        ))}
      </nav>
      <h1 className="t-h1 mt-10">{doc.title}</h1>
      {doc.intro && <p className="t-body mt-3 text-muted">{doc.intro}</p>}
      {locale !== "de" && locale !== "en" && <p className="t-small mt-3 rounded-[16px] bg-papaya-soft px-4 py-3">{t("englishOnly")}</p>}
      {doc.sections.map((s) => (
        <section key={s.h} className="mt-8">
          <h2 className="text-[18px] font-bold">{s.h}</h2>
          {s.p.map((x, i) => <p key={i} className="t-body mt-2 text-forest/85">{x}</p>)}
        </section>
      ))}
    </main>
  );
}
