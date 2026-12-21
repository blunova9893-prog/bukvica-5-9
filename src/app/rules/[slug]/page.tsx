import { RuleDetailView } from "@/components/rules/rules-pages";

export default async function RuleDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <RuleDetailView slug={slug} />;
}
