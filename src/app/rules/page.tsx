import { RulesListView } from "@/components/rules/rules-pages";

export default async function RulesPage({
  searchParams,
}: {
  searchParams: Promise<{ grade?: string }>;
}) {
  const sp = await searchParams;
  const initialGrade = sp.grade && [6, 7, 8, 9].includes(Number(sp.grade)) ? Number(sp.grade) : null;
  return <RulesListView initialGrade={initialGrade} />;
}
