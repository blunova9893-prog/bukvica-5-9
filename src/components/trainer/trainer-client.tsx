"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  Lightbulb,
  Check,
  X,
  ArrowRight,
  RotateCcw,
  BookOpen,
  Sparkles,
  Columns3,
  CornerDownLeft,
} from "lucide-react";
import type { TrainerExercise } from "@/lib/trainer-data";
import { getMode } from "@/data/taxonomy";
import { useStore } from "@/lib/store";

type ResultEntry = {
  exercise: TrainerExercise;
  isCorrect: boolean;
  userText: string;
};

function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function TrainerClient({
  initialExercises,
  contextTitle = "Тренировка по орфографии",
  backHref = "/exercises",
  backLabel = "К списку упражнений",
  compact = false,
}: {
  initialExercises: TrainerExercise[];
  loggedIn?: boolean;
  contextTitle?: string;
  backHref?: string;
  backLabel?: string;
  compact?: boolean;
}) {
  const [queue, setQueue] = useState<TrainerExercise[]>(initialExercises);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [assignments, setAssignments] = useState<Record<number, number>>({});
  const [activeSort, setActiveSort] = useState<number | null>(0);
  const [checked, setChecked] = useState(false);
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [results, setResults] = useState<ResultEntry[]>([]);
  const [finished, setFinished] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const { recordExerciseResult } = useStore();
  const nextBtnRef = useRef<HTMLButtonElement | null>(null);

  const total = queue.length;
  const current: TrainerExercise | undefined = queue[idx];

  const resetPerItem = useCallback(() => {
    setPicked(null);
    setAssignments({});
    setActiveSort(0);
    setChecked(false);
    setLastCorrect(null);
    setHintOpen(false);
  }, []);

  const canCheck = Boolean(
    current &&
      (current.mode === "sort" ? current.sortItems.every((_, i) => assignments[i] !== undefined) : picked !== null)
  );

  const checkCurrent = useCallback(() => {
    if (!current || checked || !canCheck) return;
    const isSort = current.mode === "sort";
    let ok = false;
    let userText = "";
    let wrongParts: { word: string; wrongAnswer: string; correctAnswer: string; promptSnapshot?: string; explanation?: string }[] = [];

    if (isSort) {
      ok = current.sortItems.every((it, i) => assignments[i] === it.bucket);
      userText = `${current.sortItems.filter((it, i) => assignments[i] === it.bucket).length} из ${current.sortItems.length}`;
      wrongParts = current.sortItems
        .map((it, i) => ({ it, i }))
        .filter(({ it, i }) => assignments[i] !== it.bucket)
        .map(({ it, i }) => {
          const placedB = assignments[i];
          return {
            word: it.word,
            wrongAnswer: placedB !== undefined ? current.options[placedB] : "Не распределено",
            correctAnswer: current.options[it.bucket],
            promptSnapshot: it.label || it.word,
            explanation: `Слово «${it.word}» относится к группе «${current.options[it.bucket]}».`,
          };
        });
    } else {
      ok = picked === current.answerIndex;
      userText = picked !== null ? current.options[picked] : "";
      if (!ok) {
        wrongParts = [
          {
            word: current.word || current.options[current.answerIndex],
            wrongAnswer: userText,
            correctAnswer: current.options[current.answerIndex],
            promptSnapshot: current.prompt,
            explanation: current.explanation,
          },
        ];
      }
    }

    setChecked(true);
    setLastCorrect(ok);
    setResults((prev) => [...prev, { exercise: current, isCorrect: ok, userText }]);

    recordExerciseResult({
      exerciseId: current.id,
      ruleId: current.ruleId,
      mode: current.mode,
      isCorrect: ok,
      label: current.word || current.prompt.slice(0, 40),
      wrongParts,
    });
  }, [current, checked, canCheck, assignments, picked]);

  const nextItem = useCallback(() => {
    if (!checked) return;
    if (idx + 1 < total) {
      setIdx(idx + 1);
      resetPerItem();
    } else {
      setFinished(true);
    }
  }, [checked, idx, total, resetPerItem]);

  function placeItem(itemIdx: number, bucket: number) {
    if (checked || !current || current.mode !== "sort") return;
    if (bucket < 0 || bucket >= current.options.length) return;
    const nextAssign = { ...assignments, [itemIdx]: bucket };
    setAssignments(nextAssign);
    // Advance active sort selection to next unassigned item
    const nextUnassigned = current.sortItems.findIndex((_, i) => nextAssign[i] === undefined);
    setActiveSort(nextUnassigned === -1 ? null : nextUnassigned);
  }

  function removeFromBucket(itemIdx: number) {
    if (checked) return;
    setAssignments((prev) => {
      const next = { ...prev };
      delete next[itemIdx];
      return next;
    });
    setActiveSort(itemIdx);
  }

  // Keyboard shortcuts: 1–4 to answer / place in column, Enter to check & continue
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (finished || !current) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) {
        return;
      }

      if (!checked && /^[1-4]$/.test(e.key)) {
        const num = Number(e.key) - 1;
        if (current.mode !== "sort") {
          if (num < current.options.length) {
            setPicked(num);
          }
        } else if (num < current.options.length) {
          const targetIdx =
            activeSort !== null && assignments[activeSort] === undefined
              ? activeSort
              : current.sortItems.findIndex((_, i) => assignments[i] === undefined);
          if (targetIdx >= 0) placeItem(targetIdx, num);
        }
        return;
      }

      if (e.key === "Enter") {
        // Do not override Enter on buttons/links (so «Подсказка» toggle never gets hijacked!)
        const activeEl = document.activeElement as HTMLElement | null;
        if (activeEl && activeEl !== document.body && activeEl.closest("button, a")) {
          return;
        }
        e.preventDefault();
        if (!checked && canCheck) checkCurrent();
        else if (checked) nextItem();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, checked, canCheck, finished, idx, assignments, activeSort, picked]);

  function restartAll(items?: TrainerExercise[]) {
    const nextList = shuffleArray(items ? items : queue);
    setQueue(nextList);
    setIdx(0);
    setResults([]);
    setFinished(false);
    resetPerItem();
  }

  if (!initialExercises.length || (!current && !finished)) {
    return (
      <div className="paper-card mx-auto max-w-3xl rounded-3xl p-10 text-center">
        <p className="font-editorial text-2xl font-bold">Подборка пуста</p>
        <p className="mt-2 text-[#5D554B]">Пока для этих условий нет упражнений — попробуй расширить фильтры.</p>
        <Link href="/exercises" className="btn btn-orange mt-6 px-6 py-3 text-sm">
          Ко всем упражнениям
        </Link>
      </div>
    );
  }

  if (finished) {
    const correctCount = results.filter((r) => r.isCorrect).length;
    const wrongItems = results.filter((r) => !r.isCorrect);
    const pct = total ? Math.round((correctCount / total) * 100) : 0;

    return (
      <div className={compact ? "" : "mx-auto max-w-4xl px-4 sm:px-6"}>
        <div className="notebook-sheet paper-card rounded-[32px] p-6 sm:p-10 sm:pl-20">
          <p className="font-mono-note text-xs uppercase tracking-[0.18em] text-[#5E6B3C]">Лист закончен · {contextTitle}</p>
          <div className="mt-4 flex flex-wrap items-end gap-6">
            <p className="font-editorial text-7xl font-bold leading-none text-[#D4552D] sm:text-8xl">{pct}%</p>
            <div className="pb-1">
              <h2 className="font-editorial text-3xl font-bold text-[#24201B]">
                {pct === 100
                  ? "Без единой помарки — блестяще!"
                  : pct >= 80
                    ? "Очень достойный результат!"
                    : pct >= 50
                      ? "Хороший ход — уже видно прогресс"
                      : "Начало положено — разберём сложные слова"}
              </h2>
              <p className="mt-1 text-[#5D554B]">
                Верно решено <strong>{correctCount}</strong> из <strong>{total}</strong> заданий.
              </p>
            </div>
          </div>

          {wrongItems.length > 0 ? (
            <div className="mt-8 rounded-3xl border border-[#D4552D]/20 bg-[#FDF6F1] p-5">
              <p className="font-semibold text-[#8A2E12]">Слова и задания, к которым стоит вернуться:</p>
              <ul className="mt-3 space-y-3">
                {wrongItems.map((r, i) => (
                  <li key={i} className="rounded-2xl bg-[#FBF8F1] p-4 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-editorial text-lg font-bold text-[#24201B]">
                        {r.exercise.word || r.exercise.options[r.exercise.answerIndex]}
                      </span>
                      {r.exercise.ruleSlug && (
                        <Link href={`/rules/${r.exercise.ruleSlug}`} className="text-xs font-semibold text-[#D4552D] hover:underline">
                          Правило: {r.exercise.ruleTitle} →
                        </Link>
                      )}
                    </div>
                    <p className="mt-1 text-[#5D554B]">{r.exercise.explanation}</p>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Link href="/mistakes" className="btn btn-olive px-5 py-2.5 text-sm">
                  Открыть работу над ошибками
                </Link>
                <span className="text-xs text-[#5D554B]">Все неверные слова уже сохранены в localStorage твоего браузера.</span>
              </div>
            </div>
          ) : (
            <div className="mt-8 rounded-3xl bg-[#E9ECDD] p-6 text-[#354024]">
              <p className="flex items-center gap-2 font-semibold">
                <Sparkles className="h-5 w-5 text-[#5E6B3C]" /> Чистая страница — ни одной ошибки!
              </p>
            </div>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            <button type="button" onClick={() => restartAll()} className="btn btn-paper px-5 py-3 text-sm">
              <RotateCcw className="h-4 w-4" /> Пройти ещё раз (перемешать)
            </button>
            {wrongItems.length > 0 && (
              <button
                type="button"
                onClick={() => restartAll(wrongItems.map((r) => r.exercise))}
                className="btn btn-orange px-5 py-3 text-sm"
              >
                Повторить только сложные ({wrongItems.length})
              </button>
            )}
            <Link href={backHref} className="btn btn-paper px-5 py-3 text-sm">
              {backLabel}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const modeInfo = getMode(current.mode);
  const beforeGap = current.prompt.split("…")[0] ?? current.prompt;
  const afterGap = current.prompt.includes("…") ? current.prompt.split("…").slice(1).join("…") : "";

  const assignedCount = Object.keys(assignments).length;

  return (
    <div className={compact ? "" : "mx-auto max-w-4xl px-4 sm:px-6"}>
      {/* Progress map */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="font-editorial text-2xl font-bold text-[#24201B]">
            {idx + 1} <span className="text-base font-normal text-[#8A8072]">из {total}</span>
          </span>
          <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${modeInfo.badgeClass}`}>{modeInfo.title}</span>
        </div>
        {!compact && (
          <Link href={backHref} className="text-xs font-medium text-[#5D554B] hover:text-[#D4552D]">
            ← {backLabel}
          </Link>
        )}
      </div>

      <div className="mb-5 flex flex-wrap gap-1.5" aria-label="Прогресс по заданиям">
        {queue.map((q, i) => {
          const res = results[i];
          const cls =
            i === idx
              ? "bg-[#24201B] h-3.5 w-10"
              : res
                ? res.isCorrect
                  ? "bg-[#5E6B3C] h-3 w-6"
                  : "bg-[#D4552D] h-3 w-6"
                : "bg-[#24201B]/12 h-3 w-6";
          return <span key={`${q.id}-${i}`} className={`rounded-full transition-all ${cls}`} />;
        })}
      </div>

      <div className="notebook-sheet paper-card rounded-[30px] p-5 sm:p-9 sm:pl-16">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium text-[#5D554B]">{current.instruction || modeInfo.title}</p>
          <button
            type="button"
            onClick={() => setHintOpen((v) => !v)}
            aria-pressed={hintOpen}
            className={`btn px-4 py-2 text-xs ${
              hintOpen ? "bg-[#D5A13A] text-[#24201B] shadow-sm" : "btn-paper"
            }`}
          >
            <Lightbulb className="h-4 w-4" />
            {hintOpen ? "Скрыть подсказку" : "Подсказка"}
          </button>
        </div>

        {/* Hint toggle panel — never steals keyboard focus */}
        <div className="spring-reveal mt-3" data-open={hintOpen}>
          <div>
            <div aria-live="polite" className="rounded-2xl border border-[#D5A13A]/45 bg-[#FBF2DA] px-4 py-3 text-sm leading-relaxed text-[#4B3810]">
              <span className="font-hand text-2xl font-semibold text-[#B3831F]">Подсказка: </span>
              <span className="font-medium">{current.hint}</span>
            </div>
          </div>
        </div>

        {/* Task body */}
        {current.mode !== "sort" ? (
          <div className="mt-8">
            <p className="font-editorial text-2xl leading-[1.7] text-[#24201B] sm:text-3xl">
              {beforeGap}
              <span
                className={`mx-1 inline-flex min-w-[3.2rem] items-center justify-center rounded-xl border-2 px-3 py-1 align-baseline font-bold transition-all ${
                  checked
                    ? "border-[#5E6B3C] bg-[#5E6B3C] text-white"
                    : picked !== null
                      ? "border-[#D4552D] bg-[#FBF8F1] text-[#D4552D]"
                      : "border-dashed border-[#D4552D] bg-[#D4552D]/8 text-[#D4552D]"
                }`}
              >
                {checked ? current.options[current.answerIndex] : picked !== null ? current.options[picked] : "…"}
              </span>
              {afterGap}
            </p>

            <div
              className={`mt-8 grid gap-3 ${
                current.mode === "letter" && current.options.every((o) => o.length <= 2)
                  ? "grid-cols-3 sm:max-w-lg"
                  : "grid-cols-1 sm:grid-cols-2"
              }`}
            >
              {current.options.map((opt, i) => {
                let cls = "border-[#24201B]/18 bg-[#FBF8F1] text-[#24201B] hover:border-[#D4552D] hover:-translate-y-0.5";
                if (!checked && picked === i) {
                  cls = "border-[#D4552D] bg-[#F9E5DA] text-[#8A2E12] ring-2 ring-[#D4552D]/25";
                }
                if (checked) {
                  if (i === current.answerIndex) cls = "border-[#5E6B3C] bg-[#5E6B3C] text-white";
                  else if (i === picked) cls = "border-[#D4552D] bg-[#D4552D]/12 text-[#B33E1B]";
                  else cls = "border-[#24201B]/10 bg-[#FBF8F1]/60 text-[#8A8072]";
                }
                return (
                  <button
                    key={`${i}-${opt}`}
                    type="button"
                    disabled={checked}
                    onClick={() => setPicked(i)}
                    className={`flex items-center justify-between gap-3 rounded-2xl border-2 px-5 py-3.5 text-left font-semibold transition-all ${cls}`}
                  >
                    <span className={`text-lg ${current.mode === "letter" ? "font-editorial text-2xl" : "text-base sm:text-lg"}`}>
                      {opt}
                    </span>
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono-note text-xs ${
                        checked && i === current.answerIndex
                          ? "bg-white/20 text-white"
                          : "bg-[#24201B]/7 text-[#5D554B]"
                      }`}
                    >
                      {i + 1}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* SORT MODE */
          <div className="mt-6">
            <p className="font-editorial text-xl font-bold leading-snug text-[#24201B] sm:text-2xl">{current.prompt}</p>
            <p className="mt-2 text-xs text-[#8A8072]">
              Кликни по слову, а затем по нужному столбцу — или выбери слово и нажми на клавиатуре номер столбца (1, 2, 3). Можно и перетаскивать мышью.
            </p>

            {/* Tray */}
            <div className="mt-5 rounded-2xl border border-dashed border-[#24201B]/20 bg-[#FBF8F1]/80 p-4">
              <div className="mb-2.5 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#8A8072]">
                <span>Слова для распределения</span>
                <span>Осталось: {current.sortItems.length - assignedCount}</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {current.sortItems.map((it, i) =>
                  assignments[i] !== undefined ? null : (
                    <button
                      key={i}
                      type="button"
                      draggable={!checked}
                      onDragStart={() => setDragIdx(i)}
                      onDragEnd={() => setDragIdx(null)}
                      aria-pressed={activeSort === i}
                      onClick={() => setActiveSort(activeSort === i ? null : i)}
                      className={`rounded-xl border-2 px-4 py-2.5 font-editorial text-lg font-semibold shadow-sm transition-all ${
                        activeSort === i
                          ? "border-[#D4552D] bg-[#F9E5DA] text-[#8A2E12] ring-3 ring-[#D4552D]/20"
                          : "border-[#24201B]/15 bg-white text-[#24201B] hover:border-[#D4552D]"
                      }`}
                    >
                      {it.label || it.word}
                    </button>
                  )
                )}
                {assignedCount === current.sortItems.length && (
                  <p className="py-1 text-sm text-[#46522A]">
                    Все слова разложены — нажми «Проверить»! Если хочешь переставить — кликни по слову внутри столбца.
                  </p>
                )}
              </div>
            </div>

            {/* Columns */}
            <div
              className={`mt-5 grid gap-4 ${
                current.options.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2"
              }`}
            >
              {current.options.map((bucketName, b) => {
                const inThis = current.sortItems
                  .map((it, i) => ({ it, i }))
                  .filter(({ i }) => assignments[i] === b);
                return (
                  <div
                    key={b}
                    onClick={() => {
                      if (activeSort !== null && assignments[activeSort] === undefined) placeItem(activeSort, b);
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragIdx !== null) placeItem(dragIdx, b);
                    }}
                    className="flex min-h-[170px] cursor-pointer flex-col rounded-3xl border-2 border-[#5E6B3C]/25 bg-[#FBF8F1] p-4 transition-colors hover:border-[#5E6B3C]/60"
                  >
                    <button
                      type="button"
                      disabled={checked}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (activeSort !== null && assignments[activeSort] === undefined) placeItem(activeSort, b);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm font-bold transition-colors ${
                        activeSort !== null && !checked
                          ? "bg-[#5E6B3C] text-white"
                          : "bg-[#5E6B3C]/10 text-[#354024]"
                      }`}
                      title="Положить выбранное слово в этот столбец"
                    >
                      <span>{bucketName}</span>
                      <span className="flex items-center gap-1 font-mono-note text-xs opacity-80">
                        {inThis.length}
                        {!checked && <span className="ml-1 rounded bg-black/10 px-1.5">{b + 1}</span>}
                      </span>
                    </button>

                    <div className="mt-3 flex flex-1 flex-col gap-2">
                      {inThis.map(({ it, i }) => {
                        const correctHere = it.bucket === b;
                        return (
                          <div key={i}>
                            <button
                              type="button"
                              disabled={checked}
                              onClick={(e) => {
                                e.stopPropagation();
                                removeFromBucket(i);
                              }}
                              title={checked ? undefined : "Вернуть слово в общий список"}
                              className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left font-editorial text-base font-semibold transition-all ${
                                checked
                                  ? correctHere
                                    ? "border-[#5E6B3C] bg-[#E9ECDD] text-[#2F3B1D]"
                                    : "border-[#D4552D] bg-[#F9E5DA] text-[#8A2E12]"
                                  : "border-[#24201B]/12 bg-white text-[#24201B] hover:border-[#D4552D]"
                              }`}
                            >
                              <span>{checked && correctHere ? it.word : it.label || it.word}</span>
                              {checked ? (
                                correctHere ? (
                                  <Check className="h-4 w-4 text-[#5E6B3C]" />
                                ) : (
                                  <X className="h-4 w-4 text-[#D4552D]" />
                                )
                              ) : (
                                <X className="h-3.5 w-3.5 text-[#8A8072]" />
                              )}
                            </button>
                            {checked && !correctHere && (
                              <p className="mt-1 px-2 text-xs font-medium text-[#B33E1B]">
                                Верно: «{it.word}» → {current.options[it.bucket]}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-[#5D554B]">
              <Columns3 className="h-3.5 w-3.5" />
              {activeSort !== null && assignments[activeSort] === undefined
                ? `Выбрано: «${current.sortItems[activeSort]?.label || current.sortItems[activeSort]?.word}» — нажми на столбец.`
                : "Выбери слово из списка выше, чтобы положить его в столбец."}
            </p>
          </div>
        )}

        {/* Actions */}
        {!checked ? (
          <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-[#24201B]/10 pt-5">
            <button type="button" disabled={!canCheck} onClick={checkCurrent} className="btn btn-orange px-7 py-3 text-sm">
              Проверить
              <span className="ml-1 hidden items-center gap-1 rounded-md bg-black/15 px-2 py-0.5 font-mono-note text-[10px] sm:inline-flex">
                <CornerDownLeft className="h-3 w-3" /> Enter
              </span>
            </button>
            {!canCheck && (
              <span className="text-xs text-[#8A8072]">
                {current.mode === "sort"
                  ? `Распредели все слова (осталось ${current.sortItems.length - assignedCount})`
                  : "Выбери один из вариантов выше (кликом или клавишами 1–4)"}
              </span>
            )}
          </div>
        ) : (
          /* Panel «Почему так?» */
          <div
            className={`mt-8 rounded-[26px] border-2 p-5 sm:p-6 ${
              lastCorrect
                ? "border-[#5E6B3C]/35 bg-[#F2F4EA]"
                : "border-[#D4552D]/35 bg-[#FDF3EC]"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-white ${
                    lastCorrect ? "bg-[#5E6B3C]" : "bg-[#D4552D]"
                  }`}
                >
                  {lastCorrect ? <Check className="h-5 w-5" /> : <X className="h-5 w-5" />}
                </span>
                <div>
                  <p className="font-editorial text-2xl font-bold text-[#24201B]">
                    {lastCorrect ? "Верно!" : "Почти! Давай разберём"}
                  </p>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#5D554B]">Почему так?</p>
                </div>
              </div>
              <button
                ref={nextBtnRef}
                type="button"
                onClick={nextItem}
                className="btn btn-orange px-6 py-3 text-sm"
              >
                {idx + 1 < total ? "Дальше" : "К итогам"} <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-[15px] leading-relaxed text-[#24201B] sm:text-base">{current.explanation}</p>

            {current.ruleSlug && (
              <Link
                href={`/rules/${current.ruleSlug}`}
                className="mt-5 flex items-start gap-3 rounded-2xl border border-[#24201B]/10 bg-[#FBF8F1] p-4 transition-colors hover:border-[#D4552D]"
              >
                <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-[#D4552D]" />
                <div>
                  <p className="font-mono-note text-[10px] uppercase tracking-widest text-[#8A8072]">Ссылка на правило</p>
                  <p className="font-editorial text-lg font-bold text-[#24201B]">{current.ruleTitle}</p>
                  {current.ruleSummary && <p className="mt-0.5 text-xs text-[#5D554B]">{current.ruleSummary}</p>}
                </div>
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
