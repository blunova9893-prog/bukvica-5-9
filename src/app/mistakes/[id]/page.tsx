import { MistakeDetailView } from "@/components/mistakes/mistakes-pages";

export default async function MistakeDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ edit?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  return <MistakeDetailView id={id} initialEdit={sp.edit === "1"} />;
}
