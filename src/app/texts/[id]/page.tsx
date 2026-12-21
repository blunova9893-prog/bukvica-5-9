import { TextDetailView } from "@/components/texts/texts-pages";

export default async function TextDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TextDetailView id={id} />;
}
