import { EditTextView } from "@/components/texts/texts-pages";

export default async function EditTextPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditTextView id={id} />;
}
