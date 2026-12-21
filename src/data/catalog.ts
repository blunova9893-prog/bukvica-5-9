// All built-in catalog items are embedded directly in code from these data files.
import { SEED_RULES } from "@/data/seed-rules";
import { SEED_EXERCISES } from "@/data/seed-exercises";
import { SEED_TEXTS } from "@/data/seed-texts";
import type { RuleItem, ExerciseItem, TextItem } from "@/lib/types";

export const DEMO_USER_ID = "demo-student";
export const DEMO_TEACHER_ID = "demo-teacher";
export const GUEST_ID = "guest";

export function ruleIdBySlug(slug: string): string {
  return `rule-${slug}`;
}

const topicBySlug = new Map<string, string>();
const idBySlug = new Map<string, string>();
for (const r of SEED_RULES) {
  topicBySlug.set(r.slug, r.topic);
  idBySlug.set(r.slug, ruleIdBySlug(r.slug));
}

export const CATALOG_RULES: RuleItem[] = SEED_RULES.map((r) => ({
  id: ruleIdBySlug(r.slug),
  slug: r.slug,
  code: r.code,
  title: r.title,
  topic: r.topic,
  grade: r.grade,
  summary: r.summary,
  body: r.body,
  examples: r.examples,
  exceptions: r.exceptions,
  mnemonic: r.mnemonic,
  authorId: null,
  authorName: "Редакция «Буквицы»",
}));

export const CATALOG_EXERCISES: ExerciseItem[] = SEED_EXERCISES.map((ex, idx) => {
  const rId = idBySlug.get(ex.ruleSlug) ?? null;
  return {
    id: `ex-${idx + 1}`,
    ruleId: rId,
    mode: ex.mode,
    grade: ex.grade,
    topic: topicBySlug.get(ex.ruleSlug) ?? "",
    prompt: ex.prompt,
    instruction: ex.instruction,
    options: ex.options,
    answerIndex: ex.answerIndex,
    sortItems: ex.sortItems,
    explanation: ex.explanation,
    hint: ex.hint,
    word: ex.word,
    authorId: null,
  };
});

export const CATALOG_TEXTS: TextItem[] = SEED_TEXTS.map((t, idx) => ({
  id: `txt-${idx + 1}`,
  title: t.title,
  description: t.description,
  grade: t.grade,
  topic: t.topic,
  ruleId: t.ruleSlug ? ruleIdBySlug(t.ruleSlug) : null,
  source: t.source,
  content: t.content,
  authorId: null,
}));
