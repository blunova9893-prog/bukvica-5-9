import { EditRuleView } from "@/components/rules/rules-pages";

export default async function EditRulePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <EditRuleView slug={slug} />;
}
