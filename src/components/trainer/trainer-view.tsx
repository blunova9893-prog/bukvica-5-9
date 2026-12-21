"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { toTrainerExercise } from "@/lib/trainer-data";
import { TrainerClient } from "@/components/trainer/trainer-client";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function TrainerView({
  modeParam = "",
  gradeParam = null,
  ruleSlug = "",
  topicParam = "",
  mistakesFlag = false,
  checkFlag = false,
  idsParam = [],
}: {
  modeParam?: string;
  gradeParam?: number | null;
  ruleSlug?: string;
  topicParam?: string;
  mistakesFlag?: boolean;
  checkFlag?: boolean;
  idsParam?: string[];
}) {
  const { exercises, rules, mistakes, user } = useStore();

  const { list, contextTitle, notice } = useMemo(() => {
    const filtered = exercises.filter((ex) => {
      if (modeParam && ex.mode !== modeParam) return false;
      if (gradeParam && [6, 7, 8, 9].includes(gradeParam) && ex.grade !== gradeParam) return false;
      return true;
    });

    let contextTitle = "Тренировка по орфографии";
    let notice = "";
    let pool: typeof filtered = [];

    if (idsParam.length) {
      pool = idsParam.map((id) => exercises.find((e) => e.id === id)).filter((e): e is NonNullable<typeof e> => Boolean(e));
      contextTitle = "Отдельные задания";
    } else if (ruleSlug) {
      pool = exercises.filter((ex) => rules.find((r) => r.id === ex.ruleId)?.slug === ruleSlug);
      const r = rules.find((r) => r.slug === ruleSlug);
      contextTitle = checkFlag ? `Проверь себя: ${r?.title ?? "самопроверка"}` : `По правилу: ${r?.title ?? ruleSlug}`;
      pool = pool.slice(0, checkFlag ? 5 : pool.length);
    } else if (mistakesFlag) {
      const activeM = mistakes.filter((m) => m.status !== "mastered");
      const exIds = Array.from(new Set(activeM.map((m) => m.exerciseId).filter((id): id is string => Boolean(id))));
      pool = exercises.filter((ex) => exIds.includes(ex.id));
      contextTitle = "Упражнения по твоим ошибкам";
      if (!activeM.length) {
        notice = "Открытых ошибок сейчас нет — все слова в отличной форме! Вот смешанная подборка для практики.";
        pool = shuffle(filtered).slice(0, 8);
      } else if (pool.length < 5) {
        const ruleIds = Array.from(new Set(activeM.map((m) => m.ruleId).filter((id): id is string => Boolean(id))));
        const extra = shuffle(exercises.filter((ex) => ex.ruleId && ruleIds.includes(ex.ruleId) && !pool.some((p) => p.id === ex.id)));
        pool = [...pool, ...extra.slice(0, 8 - pool.length)];
      }
      pool = pool.slice(0, 10);
    } else {
      if (modeParam === "letter") contextTitle = "Режим: Вставь букву";
      else if (modeParam === "choice") contextTitle = "Режим: Выбери написание";
      else if (modeParam === "sort") contextTitle = "Режим: Разнеси по столбцам";
      else contextTitle = "Смешанная тренировка";
      if (gradeParam && [6, 7, 8, 9].includes(gradeParam)) contextTitle += ` · ${gradeParam} класс`;
      if (topicParam) {
        pool = exercises.filter(
          (ex) =>
            (ex.topic || rules.find((r) => r.id === ex.ruleId)?.topic) === topicParam &&
            (!modeParam || ex.mode === modeParam)
        );
        contextTitle += ` · ${topicParam}`;
      } else {
        pool = filtered;
      }
      pool = shuffle(pool).slice(0, modeParam === "sort" ? 5 : 10);
    }

    const prepared = pool.map((ex) => {
      const rule = ex.ruleId ? rules.find((r) => r.id === ex.ruleId) : undefined;
      const base = toTrainerExercise(ex, rule);
      if (base.mode !== "sort" && base.options.length > 1) {
        const correctValue = base.options[base.answerIndex];
        const shuffledOpts = shuffle(base.options);
        base.options = shuffledOpts;
        base.answerIndex = shuffledOpts.indexOf(correctValue);
      }
      return base;
    });

    return { list: prepared, contextTitle, notice };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercises, rules, modeParam, gradeParam, ruleSlug, topicParam, mistakesFlag, checkFlag, idsParam.join(","), user?.id]);

  const ownerMistakesSignature = mistakes.length;
  void ownerMistakesSignature;

  return (
    <div className="py-8 sm:py-12">
      <div className="mx-auto mb-7 max-w-4xl px-4 sm:px-6">
        <p className="font-mono-note text-xs uppercase tracking-[0.18em] text-[#D4552D]">Тренировочный лист · сохраняется в браузере</p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-editorial text-3xl font-bold text-[#24201B] sm:text-4xl">{contextTitle}</h1>
          {!user && (
            <span className="rounded-full border border-[#24201B]/15 bg-[#FBF8F1] px-3 py-1 text-xs text-[#5D554B]">
              Локальная тетрадь браузера · <Link href="/login" className="font-semibold text-[#D4552D] underline">войти в профиль</Link>
            </span>
          )}
        </div>
        {notice && (
          <p className="mt-3 rounded-2xl border border-[#5E6B3C]/25 bg-[#E9ECDD] px-4 py-3 text-sm text-[#354024]">{notice}</p>
        )}
      </div>
      <TrainerClient
        initialExercises={list}
        contextTitle={contextTitle}
        backHref={ruleSlug ? `/rules/${ruleSlug}` : "/exercises"}
        backLabel={ruleSlug ? "К странице правила" : "Ко всем упражнениям"}
      />
    </div>
  );
}
