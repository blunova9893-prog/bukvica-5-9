"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { rules, exercises, texts, savedRules, type SortItem } from "@/db/schema";
import { canEditItem, getCurrentUser } from "@/lib/auth";
import { slugify, parseDictation, TOPIC_NAMES } from "@/data/taxonomy";

export type CatalogActionResult = {
  ok: boolean;
  error?: string;
  id?: number;
  slug?: string;
  needLogin?: boolean;
  saved?: boolean;
};

export type RuleInput = {
  title: string;
  topic: string;
  grade: number;
  summary: string;
  body: string;
  examples: string[];
  exceptions: string;
  mnemonic: string;
};

function validateRule(data: RuleInput): string | null {
  if (!data.title || data.title.trim().length < 3) return "Придумай название правила (минимум 3 символа).";
  if (!TOPIC_NAMES.includes(data.topic)) return "Выбери рубрику правила из списка.";
  if (![6, 7, 8, 9].includes(Number(data.grade))) return "Укажи класс от 6 до 9.";
  if (!data.summary || data.summary.trim().length < 10) return "Напиши краткую суть правила одним-двумя предложениями.";
  if (!data.body || data.body.trim().length < 30) return "Распиши правило подробнее (минимум 30 символов).";
  return null;
}

async function uniqueSlug(base: string): Promise<string> {
  const root = slugify(base) || "pravilo";
  let candidate = root;
  let n = 1;
  while (true) {
    const rows = await db.select({ id: rules.id }).from(rules).where(eq(rules.slug, candidate)).limit(1);
    if (!rows.length) return candidate;
    n += 1;
    candidate = `${root}-${n}`;
  }
}

export async function createRuleAction(data: RuleInput): Promise<CatalogActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Войди в аккаунт, чтобы создавать свои правила.", needLogin: true };
  const err = validateRule(data);
  if (err) return { ok: false, error: err };

  const slug = await uniqueSlug(data.title);
  const countRows = await db.select({ c: sql<number>`count(*)::int` }).from(rules);
  const nextCode = `§ ${(countRows[0]?.c ?? 0) + 1}`;
  const rows = await db
    .insert(rules)
    .values({
      slug,
      code: nextCode,
      title: data.title.trim(),
      topic: data.topic,
      grade: Number(data.grade),
      summary: data.summary.trim(),
      body: data.body.trim(),
      examples: (data.examples || []).map((s) => s.trim()).filter(Boolean).slice(0, 20),
      exceptions: (data.exceptions || "").trim(),
      mnemonic: (data.mnemonic || "").trim(),
      authorId: user.id,
    })
    .returning({ id: rules.id, slug: rules.slug });

  revalidatePath("/rules");
  return { ok: true, id: rows[0].id, slug: rows[0].slug };
}

export async function updateRuleAction(id: number, data: RuleInput): Promise<CatalogActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Нужно войти.", needLogin: true };
  const found = await db.select().from(rules).where(eq(rules.id, id)).limit(1);
  if (!found[0]) return { ok: false, error: "Правило не найдено — возможно, оно уже удалено." };
  if (!canEditItem(user, found[0].authorId)) {
    return { ok: false, error: "Ты можешь редактировать только свои правила (или войди под учителем)." };
  }
  const err = validateRule(data);
  if (err) return { ok: false, error: err };

  await db
    .update(rules)
    .set({
      title: data.title.trim(),
      topic: data.topic,
      grade: Number(data.grade),
      summary: data.summary.trim(),
      body: data.body.trim(),
      examples: (data.examples || []).map((s) => s.trim()).filter(Boolean).slice(0, 20),
      exceptions: (data.exceptions || "").trim(),
      mnemonic: (data.mnemonic || "").trim(),
      updatedAt: new Date(),
    })
    .where(eq(rules.id, id));

  revalidatePath("/rules");
  revalidatePath(`/rules/${found[0].slug}`);
  return { ok: true, slug: found[0].slug, id };
}

export async function deleteRuleAction(id: number): Promise<CatalogActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Нужно войти.", needLogin: true };
  const found = await db.select().from(rules).where(eq(rules.id, id)).limit(1);
  if (!found[0]) return { ok: true };
  if (!canEditItem(user, found[0].authorId)) {
    return { ok: false, error: "Удалять можно только свои правила (общие материалы справочника удаляет учитель)." };
  }
  await db.delete(rules).where(eq(rules.id, id));
  revalidatePath("/rules");
  revalidatePath("/exercises");
  revalidatePath("/texts");
  return { ok: true };
}

export async function duplicateRuleAction(id: number): Promise<CatalogActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Войди, чтобы сохранить свою копию.", needLogin: true };
  const found = await db.select().from(rules).where(eq(rules.id, id)).limit(1);
  if (!found[0]) return { ok: false, error: "Правило не найдено." };
  const r = found[0];
  const slug = await uniqueSlug(`${r.title} моя версия`);
  const rows = await db
    .insert(rules)
    .values({
      slug,
      code: "Моё",
      title: r.title,
      topic: r.topic,
      grade: r.grade,
      summary: r.summary,
      body: r.body,
      examples: r.examples,
      exceptions: r.exceptions,
      mnemonic: r.mnemonic,
      authorId: user.id,
    })
    .returning({ id: rules.id, slug: rules.slug });
  revalidatePath("/rules");
  return { ok: true, id: rows[0].id, slug: rows[0].slug };
}

export async function toggleSaveRuleAction(ruleId: number): Promise<CatalogActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, needLogin: true, error: "Войди, чтобы сохранять правила в закладки." };
  const existing = await db
    .select({ id: savedRules.id })
    .from(savedRules)
    .where(and(eq(savedRules.userId, user.id), eq(savedRules.ruleId, ruleId)))
    .limit(1);
  if (existing.length) {
    await db.delete(savedRules).where(eq(savedRules.id, existing[0].id));
    return { ok: true, saved: false };
  }
  await db.insert(savedRules).values({ userId: user.id, ruleId }).onConflictDoNothing();
  revalidatePath("/progress");
  return { ok: true, saved: true };
}

// ===================== EXERCISES =====================

export type ExerciseInput = {
  mode: "letter" | "choice" | "sort";
  ruleId: number | null;
  grade: number;
  prompt: string;
  instruction: string;
  options: string[];
  answerIndex: number;
  sortItems: SortItem[];
  explanation: string;
  hint: string;
  word: string;
};

async function cleanExerciseInput(data: ExerciseInput): Promise<{ error: string } | { clean: ExerciseInput & { topic: string } }> {
  const mode = data.mode;
  if (!["letter", "choice", "sort"].includes(mode)) return { error: "Выбери один из трёх режимов." };
  const grade = Number(data.grade);
  if (![6, 7, 8, 9].includes(grade)) return { error: "Укажи класс от 6 до 9." };

  let topic = "";
  let ruleId = data.ruleId ? Number(data.ruleId) : null;
  if (ruleId) {
    const r = await db.select({ id: rules.id, topic: rules.topic }).from(rules).where(eq(rules.id, ruleId)).limit(1);
    if (r.length) topic = r[0].topic;
    else ruleId = null;
  }

  let prompt = (data.prompt || "").replace(/\.\.\./g, "…").trim();
  const explanation = (data.explanation || "").trim();
  const hint = (data.hint || "").trim();
  if (!explanation) return { error: "Заполни объяснение «Почему так?» — оно открывается ученику после ответа." };
  if (!hint) return { error: "Напиши подсказку — она помогает ученику подумать без готового ответа." };

  if (mode === "letter" || mode === "choice") {
    if (!prompt) return { error: "Напиши задание с пропуском …" };
    if ((prompt.match(/…/g) || []).length !== 1) {
      return { error: "В задании должно быть ровно одно многоточие … (символом …), отмечающее пропуск." };
    }
    const options = (data.options || []).map((s) => s.trim()).filter(Boolean).slice(0, 4);
    if (options.length < 2) return { error: "Укажи минимум 2 варианта ответа." };
    if (new Set(options).size !== options.length) return { error: "Варианты ответа не должны повторяться." };
    if (data.answerIndex < 0 || data.answerIndex >= options.length) {
      return { error: "Отметь, какой вариант является правильным." };
    }
    const word = (data.word || "").trim() || options[data.answerIndex];
    return {
      clean: {
        mode,
        ruleId,
        grade,
        prompt,
        instruction: (data.instruction || "").trim() || (mode === "letter" ? "Вставь пропущенную букву." : "Выбери верное написание."),
        options,
        answerIndex: data.answerIndex,
        sortItems: [],
        explanation,
        hint,
        word,
        topic,
      },
    };
  }

  const options = (data.options || []).map((s) => s.trim()).filter(Boolean).slice(0, 3);
  if (options.length < 2) return { error: "Для сортировки нужно минимум 2 столбца (названия столбцов)." };
  const sortItems = (data.sortItems || [])
    .map((it) => ({
      label: (it.label || "").trim(),
      word: (it.word || "").trim(),
      bucket: Number(it.bucket),
    }))
    .filter((it) => it.word);
  if (sortItems.length < 4) return { error: "Добавь минимум 4 слова для сортировки по столбцам." };
  for (const it of sortItems) {
    if (it.bucket < 0 || it.bucket >= options.length || Number.isNaN(it.bucket)) {
      return { error: "У каждого слова должен быть выбран существующий столбец." };
    }
  }
  if (sortItems.some((it) => !it.label)) {
    // default label is the full correct word if not specified
    for (const it of sortItems) if (!it.label) it.label = it.word;
  }
  return {
    clean: {
      mode: "sort",
      ruleId,
      grade,
      prompt: prompt || "Разнеси слова по столбцам.",
      instruction: (data.instruction || "").trim() || "Выбери правильный столбец для каждого слова.",
      options,
      answerIndex: 0,
      sortItems,
      explanation,
      hint,
      word: sortItems[0].word,
      topic,
    },
  };
}

export async function createExerciseAction(data: ExerciseInput): Promise<CatalogActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Войди в аккаунт, чтобы создавать упражнения.", needLogin: true };
  const res = await cleanExerciseInput(data);
  if ("error" in res) return { ok: false, error: res.error };
  const c = res.clean;
  const rows = await db
    .insert(exercises)
    .values({
      ruleId: c.ruleId,
      mode: c.mode,
      grade: c.grade,
      topic: c.topic,
      prompt: c.prompt,
      instruction: c.instruction,
      options: c.options,
      answerIndex: c.answerIndex,
      sortItems: c.sortItems,
      explanation: c.explanation,
      hint: c.hint,
      word: c.word,
      authorId: user.id,
    })
    .returning({ id: exercises.id });
  revalidatePath("/exercises");
  return { ok: true, id: rows[0].id };
}

export async function updateExerciseAction(id: number, data: ExerciseInput): Promise<CatalogActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Нужно войти.", needLogin: true };
  const found = await db.select().from(exercises).where(eq(exercises.id, id)).limit(1);
  if (!found[0]) return { ok: false, error: "Упражнение не найдено." };
  if (!canEditItem(user, found[0].authorId)) {
    return { ok: false, error: "Редактировать можно только свои упражнения (общие — под учителем)." };
  }
  const res = await cleanExerciseInput(data);
  if ("error" in res) return { ok: false, error: res.error };
  const c = res.clean;
  await db
    .update(exercises)
    .set({
      ruleId: c.ruleId,
      mode: c.mode,
      grade: c.grade,
      topic: c.topic,
      prompt: c.prompt,
      instruction: c.instruction,
      options: c.options,
      answerIndex: c.answerIndex,
      sortItems: c.sortItems,
      explanation: c.explanation,
      hint: c.hint,
      word: c.word,
      updatedAt: new Date(),
    })
    .where(eq(exercises.id, id));
  revalidatePath("/exercises");
  revalidatePath(`/exercises/${id}`);
  return { ok: true, id };
}

export async function deleteExerciseAction(id: number): Promise<CatalogActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Нужно войти.", needLogin: true };
  const found = await db.select().from(exercises).where(eq(exercises.id, id)).limit(1);
  if (!found[0]) return { ok: true };
  if (!canEditItem(user, found[0].authorId)) {
    return { ok: false, error: "Удалять можно только свои упражнения (или войди под учителем)." };
  }
  await db.delete(exercises).where(eq(exercises.id, id));
  revalidatePath("/exercises");
  return { ok: true };
}

export async function duplicateExerciseAction(id: number): Promise<CatalogActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Войди, чтобы сделать свою копию.", needLogin: true };
  const found = await db.select().from(exercises).where(eq(exercises.id, id)).limit(1);
  if (!found[0]) return { ok: false, error: "Упражнение не найдено." };
  const e = found[0];
  const rows = await db
    .insert(exercises)
    .values({
      ruleId: e.ruleId,
      mode: e.mode,
      grade: e.grade,
      topic: e.topic,
      prompt: e.prompt,
      instruction: e.instruction,
      options: e.options,
      answerIndex: e.answerIndex,
      sortItems: e.sortItems,
      explanation: e.explanation,
      hint: e.hint,
      word: e.word,
      authorId: user.id,
    })
    .returning({ id: exercises.id });
  revalidatePath("/exercises");
  return { ok: true, id: rows[0].id };
}

// ===================== TEXTS =====================

export type TextInput = {
  title: string;
  grade: number;
  topic: string;
  ruleId: number | null;
  description: string;
  source: string;
  content: string;
};

function validateText(data: TextInput): string | null {
  if (!data.title || data.title.trim().length < 3) return "Название текста должно быть не короче 3 символов.";
  if (![6, 7, 8, 9].includes(Number(data.grade))) return "Выбери класс от 6 до 9.";
  if (!data.content || data.content.trim().length < 80) return "Текст слишком короткий — напиши хотя бы несколько предложений.";
  const parsed = parseDictation(data.content);
  if (parsed.gapCount < 3) {
    return "В тексте нужно хотя бы 3 пропуска! Оборачивай буквы в двойные скобки: например, «тр[[о]]пинка».";
  }
  return null;
}

export async function createTextAction(data: TextInput): Promise<CatalogActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Войди, чтобы создавать тексты.", needLogin: true };
  const err = validateText(data);
  if (err) return { ok: false, error: err };
  const ruleId = data.ruleId ? Number(data.ruleId) : null;
  let topic = data.topic || TOPIC_NAMES[0];
  if (ruleId) {
    const r = await db.select({ topic: rules.topic }).from(rules).where(eq(rules.id, ruleId)).limit(1);
    if (r[0]) topic = r[0].topic;
  }
  const rows = await db
    .insert(texts)
    .values({
      title: data.title.trim(),
      grade: Number(data.grade),
      topic,
      ruleId,
      description: (data.description || "").trim(),
      source: (data.source || "").trim() || `Добавлено: ${user.name}`,
      content: data.content.trim(),
      authorId: user.id,
    })
    .returning({ id: texts.id });
  revalidatePath("/texts");
  return { ok: true, id: rows[0].id };
}

export async function updateTextAction(id: number, data: TextInput): Promise<CatalogActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Нужно войти.", needLogin: true };
  const found = await db.select().from(texts).where(eq(texts.id, id)).limit(1);
  if (!found[0]) return { ok: false, error: "Текст не найден." };
  if (!canEditItem(user, found[0].authorId)) {
    return { ok: false, error: "Редактировать можно только свои тексты (или войди под учителем)." };
  }
  const err = validateText(data);
  if (err) return { ok: false, error: err };
  const ruleId = data.ruleId ? Number(data.ruleId) : null;
  let topic = data.topic || TOPIC_NAMES[0];
  if (ruleId) {
    const r = await db.select({ topic: rules.topic }).from(rules).where(eq(rules.id, ruleId)).limit(1);
    if (r[0]) topic = r[0].topic;
  }
  await db
    .update(texts)
    .set({
      title: data.title.trim(),
      grade: Number(data.grade),
      topic,
      ruleId,
      description: (data.description || "").trim(),
      source: (data.source || "").trim(),
      content: data.content.trim(),
      updatedAt: new Date(),
    })
    .where(eq(texts.id, id));
  revalidatePath("/texts");
  revalidatePath(`/texts/${id}`);
  return { ok: true, id };
}

export async function deleteTextAction(id: number): Promise<CatalogActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Нужно войти.", needLogin: true };
  const found = await db.select().from(texts).where(eq(texts.id, id)).limit(1);
  if (!found[0]) return { ok: true };
  if (!canEditItem(user, found[0].authorId)) {
    return { ok: false, error: "Удалять можно только свои тексты (или войди под учителем)." };
  }
  await db.delete(texts).where(eq(texts.id, id));
  revalidatePath("/texts");
  return { ok: true };
}

export async function duplicateTextAction(id: number): Promise<CatalogActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Войди, чтобы сделать свою копию.", needLogin: true };
  const found = await db.select().from(texts).where(eq(texts.id, id)).limit(1);
  if (!found[0]) return { ok: false, error: "Текст не найден." };
  const t = found[0];
  const rows = await db
    .insert(texts)
    .values({
      title: t.title,
      description: t.description,
      grade: t.grade,
      topic: t.topic,
      ruleId: t.ruleId,
      source: t.source,
      content: t.content,
      authorId: user.id,
    })
    .returning({ id: texts.id });
  revalidatePath("/texts");
  return { ok: true, id: rows[0].id };
}
