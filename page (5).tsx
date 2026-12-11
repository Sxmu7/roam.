import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { InviteLanding } from "@/components/CommunitySheets";

type Props = { params: Promise<{ code: string }> };

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("invite");
  return { title: t("landingTitle"), description: t("landingBody"), robots: { index: false }, openGraph: { images: [{ url: "/api/og", width: 1200, height: 630 }] } };
}

export default async function Page({ params }: Props) {
  const { code } = await params;
  return <InviteLanding code={code} />;
}
