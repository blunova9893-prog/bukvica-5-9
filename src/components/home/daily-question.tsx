"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Sparkles, ArrowRight } from "lucide-react";
import { parseHighlight } from "@/data/taxonomy";
import { useStore } from "@/lib/store";

export type DailyData = {
  id: string;
  mode: string;
  prompt: string;
  instruction: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  hint: string;
  word: string;
  ruleId: string;
  ruleSlug: string;
  ruleTitle: string;
  ruleSummary: string;
  ruleBody: string;
  ruleExamples: string[];
};

export function DailyQuestion({ data }: { data: DailyData }) {
  const { recordExerciseResult } = useStore();
  const [chosen, setChosen] = useState<number | null>(null);
  const [ruleOpen, setRuleOpen] = useState(false);

  const wordWithGap = useMemo(() => {
    const m = data.prompt.match(/[А-Яа-яЁё]*…[А-Яа-яЁё]*/);
    return m ? m[0] : null;
  }, [data.prompt]);

  const checked = chosen !== null;

  function choose(i: number) {
    if (checked) return;
    setChosen(i);
    const ok = i === data.answerIndex;
    recordExerciseResult({
      exerciseId: data.id,
      ruleId: data.ruleId,
      mode: data.mode,
      isCorrect: ok,
      label: data.word || "Вопрос дня",
      wrongParts: ok
        ? []
        : [
            {
              word: data.word || data.options[data.answerIndex],
              wrongAnswer: data.options[i],
              correctAnswer: data.options[data.answerIndex],
              promptSnapshot: data.prompt,
              explanation: data.explanation,
            },
          ],
    });
  }

  return (
    <section id="daily" className="bg-[#EBE3D2]/60 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <p className="font-mono-note text-xs uppercase tracking-[0.18em] text-[#5E6B3C]">Каждый день — одна свежая орфограмма</p>
            <h2 className="mt-2 font-editorial text-4xl font-bold tracking-tight sm:text-5xl">Вопрос дня</h2>
          </div>
          <span className="hidden rounded-full border border-[#5E6B3C]/30 bg-[#E9ECDD] px-4 py-2 font-hand text-xl text-[#46522A] sm:inline-block">
            Без оценок, только смысл
          </span>
        </div>

        <div className="notebook-sheet paper-card rounded-[28px] p-6 shadow-xl sm:p-10 sm:pl-20">
          <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#5D554B]">
            <span className="rounded-full bg-[#D4552D]/12 px-3 py-1 text-[#B33E1B]">Правило: {data.ruleTitle}</span>
            <span>{data.instruction}</span>
          </div>

          {/* Pulsing accent word */}
          {wordWithGap && (
            <div className="mt-7 flex flex-wrap items-baseline gap-4">
              <span className="pulse-accent inline-flex items-center rounded-2xl bg-[#FBF8F1] px-5 py-3 font-editorial text-4xl font-bold tracking-wide text-[#24201B] shadow-sm ring-2 ring-[#D4552D]/50 sm:px-7 sm:py-4 sm:text-6xl">
                {wordWithGap.split("…").map((part, idx, arr) => (
                  <span key={idx}>
                    {part}
                    {idx < arr.length - 1 && (
                      <span className="mx-1 inline-block h-[0.75em] w-[1.1em] rounded-md border-2 border-dashed border-[#D4552D] bg-[#D4552D]/10 align-middle" />
                    )}
                  </span>
                ))}
              </span>
            </div>
          )}

          <p className="mt-5 font-editorial text-xl leading-relaxed text-[#2E2923] sm:text-2xl">{data.prompt}</p>

          <div className="mt-7 flex flex-wrap gap-3">
            {data.options.map((opt, i) => {
              let cls = "border-[#24201B]/18 bg-[#FBF8F1] text-[#24201B] hover:border-[#D4552D]";
              if (checked) {
                if (i === data.answerIndex) cls = "border-[#5E6B3C] bg-[#5E6B3C] text-white";
                else if (i === chosen) cls = "border-[#D4552D] bg-[#D4552D]/14 text-[#B33E1B] line-through";
                else cls = "border-[#24201B]/10 bg-[#FBF8F1]/60 text-[#8A8072]";
              }
              return (
                <button
                  key={i}
                  type="button"
                  disabled={checked}
                  onClick={() => choose(i)}
                  className={`rounded-2xl border-2 px-6 py-3 font-editorial text-2xl font-bold transition-all ${cls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {checked && (
            <p className={`mt-4 text-sm font-medium ${chosen === data.answerIndex ? "text-[#46522A]" : "text-[#B33E1B]"}`}>
              {chosen === data.answerIndex
                ? `Верно! Правильное слово — «${data.word || data.options[data.answerIndex]}».`
                : "Хорошая попытка — теперь разберём правило и поймём, почему написание именно такое."}
            </p>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setRuleOpen((v) => !v)}
              aria-expanded={ruleOpen}
              className={`btn px-5 py-3 text-sm ${ruleOpen ? "btn-olive" : "btn-paper"}`}
            >
              <BookOpen className="h-4 w-4" />
              {ruleOpen ? "Скрыть правило" : "Правило"}
            </button>

            {checked && (
              <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-[#FBF8F1] px-4 py-2.5 text-sm text-[#24201B] shadow-inner">
                <Sparkles className="h-4 w-4 text-[#D4552D]" />
                <span className="font-semibold">Почему так?</span>
              </div>
            )}
            <span className="ml-auto text-xs text-[#8A8072]">Результат и ошибки сохраняются в localStorage этого браузера</span>
          </div>

          {/* Springy olive panel with paper */}
          <div className="spring-reveal mt-4" data-open={ruleOpen}>
            <div>
              <div className="rounded-[24px] bg-[#5E6B3C] p-5 text-[#F6F7EF] shadow-[0_18px_34px_-22px_rgba(70,82,42,0.75)] sm:p-7">
                <p className="font-mono-note text-[11px] uppercase tracking-[0.16em] text-[#DCE3C8]">{data.ruleTitle}</p>
                <p className="mt-2 font-editorial text-xl font-semibold leading-snug">{data.ruleSummary}</p>
                <p className="mt-3 text-sm leading-relaxed text-[#E6EAD9]">
                  {data.ruleBody.split("\n\n")[0]}
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-4">
                  {/* Кусочек чистой бумаги с примерами */}
                  <div className="rounded-2xl bg-[#FBF8F1] px-4 py-3 text-[#24201B] shadow-md">
                    <p className="font-mono-note text-[10px] uppercase tracking-widest text-[#8A8072]">Бумажная памятка</p>
                    <ul className="mt-1 space-y-1 text-sm">
                      {data.ruleExamples.slice(0, 3).map((ex, i) => (
                        <li key={i} className="font-editorial font-semibold">
                          {parseHighlight(ex).map((part, j) =>
                            part.hi ? (
                              <span key={j} className="rounded bg-[#D4552D]/15 px-1 text-[#B33E1B]">
                                {part.text}
                              </span>
                            ) : (
                              <span key={j}>{part.text}</span>
                            )
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link href={`/trainer?rule=${data.ruleSlug}&check=1`} className="btn btn-orange px-5 py-3 text-sm">
                    Проверить себя <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href={`/rules/${data.ruleSlug}`}
                    className="text-sm font-medium text-[#E6EAD9] underline decoration-[#E6EAD9]/50 underline-offset-4 hover:text-white"
                  >
                    Вся страница правила →
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {checked && (
            <div className="mt-5 rounded-2xl border border-[#5E6B3C]/25 bg-[#F5F6EE] p-4 text-sm leading-relaxed text-[#2F3622] sm:p-5">
              <span className="font-semibold">Почему так? </span>
              {data.explanation}{" "}
              <Link href={`/rules/${data.ruleSlug}`} className="font-semibold text-[#D4552D] hover:underline">
                Читать правило «{data.ruleTitle}» →
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
