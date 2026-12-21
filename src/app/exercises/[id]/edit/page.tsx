import { EditExerciseView } from "@/components/exercises/exercises-pages";

export default async function EditExercisePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditExerciseView id={id} />;
}
