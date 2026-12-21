import { sql, count } from "drizzle-orm";
import { db } from "@/db";
import {
  users,
  rules,
  exercises,
  texts,
  mistakes,
  attempts,
} from "@/db/schema";
import { SEED_RULES } from "@/data/seed-rules";
import { SEED_EXERCISES } from "@/data/seed-exercises";
import { SEED_TEXTS } from "@/data/seed-texts";
import { hashPassword } from "@/lib/auth";

const LOCK_KEY = 9152743;
const globalSeed = globalThis as typeof globalThis & {
  __bukvitsaSeedPromise?: Promise<void>;
};

async function runSeed(): Promise<void> {
  // Ensure tables exist before trying to seed (never crash build if DB not migrated yet)
  try {
    await db.select({ value: count() }).from(rules);
  } catch {
    return;
  }

  await db.execute(sql`SELECT pg_advisory_lock(${LOCK_KEY})`);
  try {
    const existingRules = await db.select({ value: count() }).from(rules);
    const hasRules = (existingRules[0]?.value ?? 0) > 0;

    let insertedExercises: { id: number; ruleId: number | null; word: string; mode: string }[] = [];

    if (!hasRules) {
      const ruleIdBySlug = new Map<string, number>();
      for (const r of SEED_RULES) {
        const rows = await db
          .insert(rules)
          .values({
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
          })
          .onConflictDoNothing({ target: rules.slug })
          .returning({ id: rules.id });
        if (rows[0]) {
          ruleIdBySlug.set(r.slug, rows[0].id);
        } else {
          const found = await db.select({ id: rules.id }).from(rules).where(sql`${rules.slug} = ${r.slug}`).limit(1);
          if (found[0]) ruleIdBySlug.set(r.slug, found[0].id);
        }
      }

      for (const ex of SEED_EXERCISES) {
        const ruleId = ruleIdBySlug.get(ex.ruleSlug) ?? null;
        const rMeta = SEED_RULES.find((r) => r.slug === ex.ruleSlug);
        const rows = await db
          .insert(exercises)
          .values({
            ruleId,
            mode: ex.mode,
            grade: ex.grade,
            topic: rMeta?.topic ?? "",
            prompt: ex.prompt,
            instruction: ex.instruction,
            options: ex.options,
            answerIndex: ex.answerIndex,
            sortItems: ex.sortItems,
            explanation: ex.explanation,
            hint: ex.hint,
            word: ex.word,
            authorId: null,
          })
          .returning({ id: exercises.id });
        insertedExercises.push({ id: rows[0].id, ruleId, word: ex.word, mode: ex.mode });
      }

      for (const t of SEED_TEXTS) {
        await db.insert(texts).values({
          title: t.title,
          description: t.description,
          grade: t.grade,
          topic: t.topic,
          ruleId: ruleIdBySlug.get(t.ruleSlug) ?? null,
          source: t.source,
          content: t.content,
          authorId: null,
        });
      }
    }

    // Demo users (idempotent by login)
    const studentPass = hashPassword("student123");
    const teacherPass = hashPassword("teacher123");

    const studentRows = await db
      .insert(users)
      .values({
        name: "Алёна Соколова",
        login: "student",
        passwordHash: studentPass,
        role: "student",
        grade: 8,
      })
      .onConflictDoNothing({ target: users.login })
      .returning({ id: users.id });

    await db
      .insert(users)
      .values({
        name: "Марина Владимировна",
        login: "teacher",
        passwordHash: teacherPass,
        role: "teacher",
        grade: null,
      })
      .onConflictDoNothing({ target: users.login });

    const studentId =
      studentRows[0]?.id ??
      (await db.select({ id: users.id }).from(users).where(sql`${users.login} = 'student'`).limit(1))[0]?.id;

    if (!hasRules && studentId && insertedExercises.length === 0) {
      const allEx = await db.select({ id: exercises.id, ruleId: exercises.ruleId, word: exercises.word, mode: exercises.mode }).from(exercises);
      insertedExercises = allEx;
    }

    // Pre-populate warm demo history for demo student so mistakes & progress pages feel alive immediately
    if (studentId) {
      const mCount = await db.select({ value: count() }).from(mistakes).where(sql`${mistakes.userId} = ${studentId}`);
      if ((mCount[0]?.value ?? 0) === 0 && insertedExercises.length > 0) {
        const findEx = (slug: string, word: string) =>
          SEED_EXERCISES.findIndex((e) => e.ruleSlug === slug && e.word === word);
        // Map SEED_EXERCISES order to insertedExercises if inserted this run, else look up DB
        let dbExList = insertedExercises;
        if (dbExList.length === 0) {
          dbExList = await db.select({ id: exercises.id, ruleId: exercises.ruleId, word: exercises.word, mode: exercises.mode }).from(exercises);
        }
        const getLinked = (slug: string, word: string) => {
          const idx = findEx(slug, word);
          if (idx >= 0 && dbExList[idx] && dbExList[idx].word === word) return dbExList[idx];
          return dbExList.find((e) => e.word === word) ?? null;
        };

        const specs = [
          { slug: "bezudarnye-v-korne", word: "гора", wrong: "гара", status: "new", note: "Проверочное слово — горы, буква О ударная.", daysAgo: 0 },
          { slug: "bezudarnye-v-korne", word: "трава", wrong: "трова", status: "learning", note: "Проверяю словом «травы» — а.", daysAgo: 1 },
          { slug: "bezudarnye-v-korne", word: "страна", wrong: "строна", status: "mastered", note: "Страны — пишем А.", daysAgo: 5 },
          { slug: "lag-lozh", word: "положить", wrong: "полажить", status: "learning", note: "Перед Ж пишем О: положить.", daysAgo: 2 },
          { slug: "pristavki-z-s", word: "беспечный", wrong: "безпечный", status: "new", note: "После приставки П — глухой, значит бес-.", daysAgo: 0 },
          { slug: "pre-i-pri", word: "приоткрыть", wrong: "преоткрыть", status: "learning", note: "Открыть немного — неполнота действия → ПРИ-.", daysAgo: 3 },
          { slug: "myagkiy-znak-posle-shipyashchikh", word: "ночь", wrong: "ноч", status: "new", note: "Ночь — 3-е склонение, мягкий знак обязателен.", daysAgo: 0 },
          { slug: "n-i-nn-v-prilagatelnykh", word: "гусиный", wrong: "гусинный", status: "learning", note: "Суффикс -ин- с одной Н.", daysAgo: 2 },
          { slug: "soedinitelnye-o-i-e", word: "пароход", wrong: "парехон", status: "mastered", note: "Пар + ход, соединительная О.", daysAgo: 8 },
          { slug: "mok-mak-i-drugie", word: "мокнуть", wrong: "макнуть", status: "new", note: "Промокает от дождя — состояние, корень МОК с О.", daysAgo: 0 },
          { slug: "ortograficheskij-slovar-oge", word: "чувство", wrong: "чуство", status: "learning", note: "Проговариваю букву В про себя: чуВство.", daysAgo: 4 },
        ];

        const promptRows = await db.select({ id: exercises.id, prompt: exercises.prompt }).from(exercises);
        for (const s of specs) {
          const linked = getLinked(s.slug, s.word);
          const snap = linked ? (promptRows.find((p) => p.id === linked.id)?.prompt || "") : "";
          const ruleRow = await db.select({ id: rules.id }).from(rules).where(sql`${rules.slug} = ${s.slug}`).limit(1);
          const created = new Date(Date.now() - s.daysAgo * 86400000);
          const isMastered = s.status === "mastered";
          await db.insert(mistakes).values({
            userId: studentId,
            ruleId: linked?.ruleId ?? ruleRow[0]?.id ?? null,
            exerciseId: linked?.id ?? null,
            word: s.word,
            plainWord: s.word,
            wrongAnswer: s.wrong,
            correctAnswer: s.word,
            promptSnapshot: snap,
            note: s.note,
            status: s.status,
            source: "exercise",
            errorCount: isMastered ? 2 : 1,
            correctStreak: isMastered ? 3 : 0,
            nextReviewAt: created,
            createdAt: created,
            updatedAt: created,
          });
        }

        // Realistic attempts over last 14 days
        const attemptRows: (typeof attempts.$inferInsert)[] = [];
        let seedNum = 42;
        const rand = () => {
          seedNum = (seedNum * 1103515245 + 12345) % 2147483648;
          return seedNum / 2147483648;
        };
        for (let day = 13; day >= 0; day--) {
          const perDay = day === 0 ? 6 : day % 3 === 1 ? 0 : 3 + Math.floor(rand() * 5);
          for (let k = 0; k < perDay; k++) {
            const ex = insertedExercises[Math.floor(rand() * insertedExercises.length)] ?? insertedExercises[0];
            const isOk = rand() < 0.8;
            const when = new Date(Date.now() - day * 86400000 - (k + 1) * 1900000);
            attemptRows.push({
              userId: studentId,
              exerciseId: ex.id,
              ruleId: ex.ruleId,
              mode: ex.mode,
              isCorrect: isOk,
              label: ex.word,
              createdAt: when,
            });
          }
        }
        if (attemptRows.length) await db.insert(attempts).values(attemptRows);
      }
    }
  } finally {
    await db.execute(sql`SELECT pg_advisory_unlock(${LOCK_KEY})`);
  }
}

export async function ensureSeeded(): Promise<void> {
  if (!globalSeed.__bukvitsaSeedPromise) {
    globalSeed.__bukvitsaSeedPromise = runSeed().catch((err) => {
      console.error("Seed error (non-fatal):", err);
      globalSeed.__bukvitsaSeedPromise = undefined;
    });
  }
  return globalSeed.__bukvitsaSeedPromise;
}
