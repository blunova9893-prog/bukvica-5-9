"use server";

import { and, eq, asc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { mistakes, attempts, rules } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { stripMarkup } from "@/data/taxonomy";

export type WrongPart = {
  word: string; // correct full word/writing (plain text)
  wrongAnswer: string; // what user wrote/chose
  correctAnswer: string; // correct letter/part/word
  promptSnapshot?: string;
  explanation?: string;
};

async function upsertMistake(opts: {
  userId: number;
  ruleId: number | null;
  exerciseId?: number | null;
  textId?: number | null;
  source: string;
  part: WrongPart;
}) {
  const plain = opts.part.word.trim();
  if (!plain) return;
  const existing = await db
    .select()
    .from(mistakes)
    .where(and(eq(mistakes.userId, opts.userId), eq(mistakes.plainWord, plain)))
    .limit(1);

  const now = new Date();
  if (existing.length) {
    const row = existing[0];
    await db
      .update(mistakes)
      .set({
        wrongAnswer: opts.part.wrongAnswer.slice(0, 200),
        correctAnswer: (opts.part.correctAnswer || plain).slice(0, 200),
        errorCount: row.errorCount + 1,
        correctStreak: 0,
        status: row.status === "mastered" ? "learning" : row.status,
        ruleId: opts.ruleId ?? row.ruleId,
        nextReviewAt: now,
        updatedAt: now,
      })
      .where(eq(mistakes.id, row.id));
  } else {
    await db.insert(mistakes).values({
      userId: opts.userId,
      ruleId: opts.ruleId,
      exerciseId: opts.exerciseId ?? null,
      textId: opts.textId ?? null,
      word: plain,
      plainWord: plain,
      wrongAnswer: opts.part.wrongAnswer.slice(0, 200),
      correctAnswer: (opts.part.correctAnswer || plain).slice(0, 200),
      promptSnapshot: (opts.part.promptSnapshot || "").slice(0, 500),
      note: (opts.part.explanation || "").slice(0, 500),
      status: "new",
      source: opts.source,
      errorCount: 1,
      correctStreak: 0,
      nextReviewAt: now,
    });
  }
}

export async function recordExerciseResultAction(input: {
  exerciseId: number | null;
  ruleId: number | null;
  mode: string;
  isCorrect: boolean;
  label: string;
  wrongParts: WrongPart[];
  source?: string;
}): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false };
  try {
    await db.insert(attempts).values({
      userId: user.id,
      exerciseId: input.exerciseId ?? null,
      ruleId: input.ruleId ?? null,
      mode: input.mode,
      isCorrect: Boolean(input.isCorrect),
      label: (input.label || "").slice(0, 200),
    });
    for (const part of (input.wrongParts || []).slice(0, 20)) {
      await upsertMistake({
        userId: user.id,
        ruleId: input.ruleId,
        exerciseId: input.exerciseId,
        source: input.source || "exercise",
        part,
      });
    }
    revalidatePath("/mistakes");
    revalidatePath("/progress");
    return { ok: true };
  } catch (e) {
    console.error("recordExerciseResult error", e);
    return { ok: false };
  }
}

export async function recordDictationResultAction(input: {
  textId: number;
  ruleId: number | null;
  totalGaps: number;
  correctCount: number;
  wrongItems: { fullWord: string; userWord: string; answer: string; context: string }[];
}): Promise<{ ok: boolean; saved: number }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, saved: 0 };
  try {
    let summary = "";
    if (input.ruleId) {
      const r = await db.select({ summary: rules.summary }).from(rules).where(eq(rules.id, input.ruleId)).limit(1);
      summary = r[0]?.summary ?? "";
    }
    await db.insert(attempts).values({
      userId: user.id,
      exerciseId: null,
      ruleId: input.ruleId,
      mode: "text",
      isCorrect: input.wrongItems.length === 0,
      label: `Текст: ${input.correctCount} из ${input.totalGaps}`,
    });
    let saved = 0;
    for (const w of input.wrongItems.slice(0, 30)) {
      await upsertMistake({
        userId: user.id,
        ruleId: input.ruleId,
        textId: input.textId,
        source: "text",
        part: {
          word: w.fullWord,
          wrongAnswer: w.userWord,
          correctAnswer: w.answer,
          promptSnapshot: w.context,
          explanation: summary,
        },
      });
      saved++;
    }
    revalidatePath("/mistakes");
    revalidatePath("/progress");
    return { ok: true, saved };
  } catch (e) {
    console.error("recordDictationResult error", e);
    return { ok: false, saved: 0 };
  }
}

// ===================== CRUD работы над ошибками =====================

export type MistakeInput = {
  word: string;
  wrongAnswer: string;
  ruleId: number | null;
  note: string;
  status?: string;
};

export async function createMistakeAction(data: MistakeInput): Promise<{ ok: boolean; error?: string; id?: number }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Войди в аккаунт, чтобы вести свою работу над ошибками." };
  const word = (data.word || "").trim();
  const plain = stripMarkup(word).trim();
  if (plain.length < 2) return { ok: false, error: "Впиши правильное слово (минимум 2 буквы) или написание с НЕ." };
  const ruleId = data.ruleId ? Number(data.ruleId) : null;
  const rows = await db
    .insert(mistakes)
    .values({
      userId: user.id,
      ruleId,
      word: word,
      plainWord: plain,
      wrongAnswer: (data.wrongAnswer || "").trim(),
      correctAnswer: plain,
      note: (data.note || "").trim(),
      status: "new",
      source: "manual",
      errorCount: 1,
      correctStreak: 0,
    })
    .returning({ id: mistakes.id });
  revalidatePath("/mistakes");
  revalidatePath("/progress");
  return { ok: true, id: rows[0].id };
}

export async function updateMistakeAction(id: number, data: MistakeInput): Promise<{ ok: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Нужно войти." };
  const rows = await db.select().from(mistakes).where(eq(mistakes.id, id)).limit(1);
  if (!rows[0] || rows[0].userId !== user.id) {
    return { ok: false, error: "Можно редактировать только свои карточки ошибок." };
  }
  const word = (data.word || "").trim();
  const plain = stripMarkup(word).trim();
  if (plain.length < 2) return { ok: false, error: "Слово должно быть не короче 2 символов." };
  const status = ["new", "learning", "mastered"].includes(data.status || "") ? data.status! : rows[0].status;
  await db
    .update(mistakes)
    .set({
      word,
      plainWord: plain,
      wrongAnswer: (data.wrongAnswer || "").trim(),
      correctAnswer: plain,
      ruleId: data.ruleId ? Number(data.ruleId) : null,
      note: (data.note || "").trim(),
      status,
      updatedAt: new Date(),
    })
    .where(eq(mistakes.id, id));
  revalidatePath("/mistakes");
  revalidatePath(`/mistakes/${id}`);
  revalidatePath("/progress");
  return { ok: true };
}

export async function deleteMistakeAction(id: number): Promise<{ ok: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Нужно войти." };
  const rows = await db.select().from(mistakes).where(eq(mistakes.id, id)).limit(1);
  if (!rows[0]) return { ok: true };
  if (rows[0].userId !== user.id) return { ok: false, error: "Можно удалять только свои карточки." };
  await db.delete(mistakes).where(eq(mistakes.id, id));
  revalidatePath("/mistakes");
  revalidatePath("/progress");
  return { ok: true };
}

function norm(s: string): string {
  return s.trim().replace(/\s+/g, " ").toLowerCase();
}

export async function practiceMistakeAction(
  mistakeId: number,
  typed: string
): Promise<{
  ok: boolean;
  error?: string;
  isCorrect?: boolean;
  plainWord?: string;
  status?: string;
  correctStreak?: number;
}> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Нужно войти." };
  const rows = await db.select().from(mistakes).where(eq(mistakes.id, mistakeId)).limit(1);
  const row = rows[0];
  if (!row || row.userId !== user.id) return { ok: false, error: "Карточка не найдена." };

  const isCorrect = norm(typed) === norm(row.plainWord);
  const newStreak = isCorrect ? row.correctStreak + 1 : 0;
  const newStatus = isCorrect ? (newStreak >= 2 ? "mastered" : "learning") : "learning";
  const days = newStatus === "mastered" ? 7 : newStreak === 1 ? 1 : 0;
  const nextReview = new Date(Date.now() + days * 86400000);
  if (days === 0) nextReview.setHours(nextReview.getHours() + 1);

  await db
    .update(mistakes)
    .set({
      correctStreak: newStreak,
      status: newStatus,
      errorCount: isCorrect ? row.errorCount : row.errorCount + 1,
      nextReviewAt: nextReview,
      updatedAt: new Date(),
    })
    .where(eq(mistakes.id, mistakeId));

  await db.insert(attempts).values({
    userId: user.id,
    exerciseId: row.exerciseId,
    ruleId: row.ruleId,
    mode: "mistake",
    isCorrect,
    label: row.plainWord,
  });

  revalidatePath("/mistakes");
  revalidatePath("/progress");
  return {
    ok: true,
    isCorrect,
    plainWord: row.plainWord,
    status: newStatus,
    correctStreak: newStreak,
  };
}

export async function getNextMistakeId(currentId: number): Promise<number | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const rows = await db
    .select({ id: mistakes.id })
    .from(mistakes)
    .where(and(eq(mistakes.userId, user.id)))
    .orderBy(asc(mistakes.nextReviewAt));
  const others = rows.map((r) => r.id).filter((id) => id !== currentId);
  if (!others.length) return null;
  return others[0];
}
