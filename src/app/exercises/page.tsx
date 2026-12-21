import { ExercisesListView } from "@/components/exercises/exercises-pages";

export default async function ExercisesPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; grade?: string }>;
}) {
  const sp = await searchParams;
  const initialMode = sp.mode && ["letter", "choice", "sort"].includes(sp.mode) ? sp.mode : "";
  const initialGrade = sp.grade && [6, 7, 8, 9].includes(Number(sp.grade)) ? Number(sp.grade) : null;
  return <ExercisesListView initialMode={initialMode} initialGrade={initialGrade} />;
}
