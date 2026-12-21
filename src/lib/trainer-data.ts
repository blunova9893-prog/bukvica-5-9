import type { ExerciseItem, RuleItem, SortItem } from "@/lib/types";

export type TrainerExercise = {
  id: string;
  mode: "letter" | "choice" | "sort";
  grade: number;
  prompt: string;
  instruction: string;
  options: string[];
  answerIndex: number;
  sortItems: SortItem[];
  explanation: string;
  hint: string;
  word: string;
  ruleId: string | null;
  ruleSlug: string | null;
  ruleTitle: string | null;
  ruleSummary: string | null;
};

export function toTrainerExercise(ex: ExerciseItem, rule?: RuleItem | null): TrainerExercise {
  return {
    id: ex.id,
    mode: ex.mode,
    grade: ex.grade,
    prompt: ex.prompt,
    instruction: ex.instruction,
    options: ex.options || [],
    answerIndex: ex.answerIndex,
    sortItems: ex.sortItems || [],
    explanation: ex.explanation,
    hint: ex.hint,
    word: ex.word,
    ruleId: ex.ruleId,
    ruleSlug: rule?.slug ?? null,
    ruleTitle: rule?.title ?? null,
    ruleSummary: rule?.summary ?? null,
  };
}
