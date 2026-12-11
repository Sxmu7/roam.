import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { createClient } from "@supabase/supabase-js";
import { getDestination, setPlaceLocale } from "@/data/destinations";
import { languageName } from "@/data/places";
import { Photo } from "@/components/ui/Photo";
import { Wordmark } from "@/components/ui/Wordmark";
import { CITY_PAGES, demoCityStats, isCityPage } from "@/lib/cities";

type Props = { params: Promise<{ slug: string }> };

// Rebuilt at most every hour, so live numbers stay fresh without a request per visit.
export const revalidate = 3600;
export const generateStaticParams = () => CITY_PAGES.map((c) => ({ slug: c.id }));

async function liveStats(id: string): Promise<{ upcoming: number; groups: number } | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return null;
  try {
    const sb = createClient(url, anon, { auth: { persistSession: false } });
    const { data, error } = await sb.rpc("city_stats", { p_destination: id });
    const row = (data as { upcoming: number; groups: number }[] | null)?.[0];
    return error || !row ? null : row;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isCityPage(slug)) return {};
  setPlaceLocale(await getLocale());
  const d = getDestination(slug)!;
  const t = await getTranslations("city");
  const title = t("title", { city: d.name });
  return {
    title, description: t("description", { city: d.name }), alternates: { canonical: `/city/${slug}` },
    openGraph: { title, images: [{ url: `/api/og?d=${slug}`, width: 1200, height: 630 }] },
  };
}

export default async function CityPage({ params }: Props) {
  const { slug } = await params;
  if (!isCityPage(slug)) notFound();
  const locale = await getLocale();
  setPlaceLocale(locale);
  const d = getDestination(slug)!;
  const t = await getTranslations("city");
  const tl = await getTranslations("labels");
  const live = await liveStats(slug);
  const demo = demoCityStats(slug);
  const localTime = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", timeZone: d.timeZone, timeZoneName: "short" }).format(new Date());

  return (
    <main className="mx-auto max-w-[480px] px-6 pb-[calc(32px+var(--safe-bottom))] pt-[calc(20px+var(--safe-top))]">
      <div className="flex items-center justify-between">
        <Link href="/" aria-label="roam."><Wordmark size={22} /></Link>
        <Link href="/city" className="text-[14px] font-semibold underline underline-offset-4">{t("allCities")}</Link>
      </div>
      <Photo src={d.photo} fallback={d.fallback} alt="" seed={d.id} className="mt-8 aspect-[4/5] w-full" priority />
      <p className="t-label mt-8 text-secondary">{d.country}</p>
      <h1 className="t-hero mt-2">{t("headline", { city: d.name })}</h1>
      <p className="t-body mt-4 text-muted">{t("intro", { city: d.name })}</p>

      <dl className="mt-8 grid grid-cols-2 gap-3">
        <div className="rounded-[20px] bg-matcha p-5">
          <dt className="t-label text-secondary">{t("upcoming")}</dt>
          <dd className="mt-2 font-serif text-[36px] leading-none">{live ? (live.upcoming || "–") : demo.upcoming}</dd>
        </div>
        <div className="rounded-[20px] bg-white p-5">
          <dt className="t-label text-muted">{t("localTime")}</dt>
          <dd className="mt-2 text-[20px] font-semibold">{localTime}</dd>
        </div>
      </dl>
      <p className="t-small mt-3 text-muted">{live ? t("liveNote") : t("demoNote")}</p>

      {!live && demo.upcoming > 0 && (
        <section className="mt-8 rounded-[24px] border border-line bg-white p-6">
          <h2 className="t-h2">{t("vibe")}</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {demo.intentions.map((i) => <li key={i} className="rounded-full bg-matcha px-3 py-1.5 text-[14px] font-semibold">{tl(`intentions.${i}`)}</li>)}
            {demo.styles.map((s) => <li key={s} className="rounded-full bg-sand px-3 py-1.5 text-[14px] font-semibold">{tl(`styles.${s}`)}</li>)}
          </ul>
          {demo.languages.length > 0 && <p className="t-small mt-4 text-muted">{t("languages", { list: demo.languages.map(languageName).join(", ") })}</p>}
        </section>
      )}

      <section className="mt-8 rounded-[24px] bg-forest p-6 text-white">
        <h2 className="font-serif text-[26px] leading-tight">{t("ctaTitle", { city: d.name })}</h2>
        <p className="mt-2 text-[15px] text-white/75">{t("ctaBody")}</p>
        <Link href="/" className="mt-5 flex h-14 items-center justify-center rounded-full bg-white text-[16px] font-semibold text-forest">{t("cta")}</Link>
      </section>
    </main>
  );
}
