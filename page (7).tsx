import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { getDestination, setPlaceLocale } from "@/data/destinations";
import { Photo } from "@/components/ui/Photo";
import { Wordmark } from "@/components/ui/Wordmark";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function read(props: Props) {
  const sp = await props.searchParams;
  const locale = await getLocale();
  setPlaceLocale(locale);
  const dest = getDestination(one(sp.d));
  const from = one(sp.from), to = one(sp.to);
  const dated = ISO.test(from) && ISO.test(to) && from <= to;
  // Only a first name, letters only — the link never carries anything else about the person.
  const name = one(sp.n).replace(/[^\p{L}\p{M} '-]/gu, "").trim().slice(0, 30);
  const range = dated
    ? new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" }).formatRange(new Date(`${from}T12:00:00Z`), new Date(`${to}T12:00:00Z`))
    : "";
  return { dest, from: dated ? from : "", to: dated ? to : "", name, range };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const t = await getTranslations("share");
  const { dest, from, to, name } = await read(props);
  const title = dest ? (name ? t("titleNamed", { name, city: dest.name }) : t("title", { city: dest.name })) : "roam.";
  const og = `/api/og?${new URLSearchParams({ ...(dest ? { d: dest.id } : {}), ...(from ? { from, to } : {}) })}`;
  return {
    title, description: t("description"),
    openGraph: { title, description: t("description"), images: [{ url: og, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, images: [og] },
    robots: { index: false },
  };
}

export default async function SharePage(props: Props) {
  const t = await getTranslations("share");
  const { dest, name, range } = await read(props);
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-6 pb-[calc(24px+var(--safe-bottom))] pt-[calc(20px+var(--safe-top))]">
      <Wordmark size={22} />
      {dest ? (
        <>
          <Photo src={dest.photo} fallback={dest.fallback} alt="" seed={dest.id} className="mt-8 aspect-[4/5] w-full" priority />
          <p className="t-label mt-8 text-secondary">{t("label")}</p>
          <h1 className="t-h1 mt-3">{name ? t("headlineNamed", { name, city: dest.name }) : t("headline", { city: dest.name })}</h1>
          {range && <p className="mt-4 self-start rounded-full bg-matcha px-4 py-2 text-[15px] font-semibold">{range}</p>}
          <p className="t-body mt-4 text-muted">{t("body")}</p>
        </>
      ) : (
        <h1 className="t-hero mt-16">{t("fallback")}</h1>
      )}
      <div className="mt-auto flex flex-col gap-3 pt-10">
        <Link href="/" className="flex h-14 items-center justify-center rounded-full bg-forest text-[16px] font-semibold text-white">{t("cta")}</Link>
        {dest && <Link href={`/city/${dest.id}`} className="flex h-14 items-center justify-center rounded-full border border-line bg-white text-[15px] font-semibold">{t("cityCta", { city: dest.name })}</Link>}
      </div>
    </main>
  );
}
