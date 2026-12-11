import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { getDestination, setPlaceLocale } from "@/data/destinations";
import { Photo } from "@/components/ui/Photo";
import { Wordmark } from "@/components/ui/Wordmark";
import { CITY_PAGES } from "@/lib/cities";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("city");
  return { title: t("indexTitle"), description: t("indexDescription"), alternates: { canonical: "/city" } };
}

export default async function CityIndex() {
  const t = await getTranslations("city");
  setPlaceLocale(await getLocale());
  const cities = CITY_PAGES.map((c) => getDestination(c.id)!);
  return (
    <main className="mx-auto max-w-[960px] px-6 pb-16 pt-[calc(20px+var(--safe-top))]">
      <Link href="/" aria-label="roam."><Wordmark size={22} /></Link>
      <h1 className="t-hero mt-10 max-w-[620px]">{t("indexTitle")}</h1>
      <p className="t-body mt-4 max-w-[520px] text-muted">{t("indexDescription")}</p>
      <ul className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3">
        {cities.map((c) => (
          <li key={c.id}>
            <Link href={`/city/${c.id}`} className="group block">
              <Photo src={c.photo} fallback={c.fallback} alt="" seed={c.id} className="aspect-[4/5] w-full" />
              <p className="mt-3 font-serif text-[22px] leading-tight">{c.name}</p>
              <p className="text-[14px] text-muted">{c.country}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
