import { GroupScreen } from "@/components/GroupScreens";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <GroupScreen id={decodeURIComponent(id)} />;
}
