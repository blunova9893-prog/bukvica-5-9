"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Compass } from "lucide-react";
import { NotebookHeroArt } from "@/components/home/notebook-hero-art";
import { RuleIndex } from "@/components/home/rule-index";
import { DailyQuestion, type DailyData } from "@/components/home/daily-question";
import { TrainingFan } from "@/components/home/training-fan";
import { MethodologySection } from "@/components/home/methodology";
import { useStore } from "@/lib/store";

export default function HomePage() {
  const { rules, exercises, texts, user } = useStore();

  const indexRules = useMemo(
    () =>
      [...rules]
        .sort((a, b) => a.grade - b.grade || a.code.localeCompare(b.code))
        .map((r) => ({
          id: r.id,
          slug: r.slug,
          code: r.code,
          title: r.title,
          topic: r.topic,
          grade: r.grade,
          summary: r.summary,
        })),
    [rules]
  );

  const daily = useMemo<DailyData | null>(() => {
    const pool = [...exercises]
      .filter((e) => e.mode === "letter" || e.mode === "choice")
      .sort((a, b) => a.id.localeCompare(b.id));
    if (!pool.length || !rules.length) return null;
    const dayIdx = Math.floor(Date.now() / 86400000) % pool.length;
    const picked = pool[dayIdx];
    const r = rules.find((r) => r.id === picked.ruleId) ?? rules[0];
    return {
      id: picked.id,
      mode: picked.mode,
      prompt: picked.prompt,
      instruction: picked.instruction,
      options: picked.options,
      answerIndex: picked.answerIndex,
      explanation: picked.explanation,
      hint: picked.hint,
      word: picked.word,
      ruleId: r.id,
      ruleSlug: r.slug,
      ruleTitle: r.title,
      ruleSummary: r.summary,
      ruleBody: r.body,
      ruleExamples: r.examples,
    };
  }, [exercises, rules]);

  return (
    <>
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-12 lg:pb-24 lg:pt-16">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#24201B]/12 bg-[#FBF8F1] px-4 py-1.5 text-xs font-semibold text-[#46522A]">
              <BookOpen className="h-3.5 w-3.5 text-[#5E6B3C]" />
              Тренажёр по русской орфографии · 6–9 классы
            </div>

            <h1 className="mt-6 font-editorial text-[44px] font-bold leading-[1.04] tracking-tight text-[#24201B] sm:text-6xl lg:text-[74px]">
              Каждая буква —{" "}
              <span className="relative inline-block italic text-[#D4552D]">
                на своём месте
                <svg
                  viewBox="0 0 300 18"
                  className="absolute -bottom-2 left-0 w-full"
                  height="14"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3,12 C65,3 135,15 205,7 C245,3 280,8 296,5"
                    stroke="#D4552D"
                    strokeWidth="4"
                    fill="none"
                    strokeLinecap="round"
                    opacity="0.7"
                  />
                </svg>
              </span>
              .
            </h1>

            <p className="mt-7 max-w-xl text-lg leading-relaxed text-[#5D554B] sm:text-xl">
              Правила, которые понимаются с первого раза, упражнения в трёх режимах, тексты-диктанты и бережная работа над ошибками. Без зубрёжки — и без интернет-базы: всё хранится в твоём браузере.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/trainer" className="btn btn-orange px-7 py-3.5 text-base">
                Тренироваться сейчас <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/rules" className="btn btn-paper px-6 py-3.5 text-base">
                Открыть правила
              </Link>
              <Link
                href="#methodology"
                className="inline-flex items-center gap-2 px-3 py-3 text-sm font-semibold text-[#5E6B3C] hover:text-[#D4552D]"
              >
                <Compass className="h-4 w-4" /> Методика
              </Link>
            </div>

            {user && (
              <div className="mt-6 inline-flex flex-wrap items-center gap-3 rounded-2xl border border-[#5E6B3C]/25 bg-[#E9ECDD] px-4 py-2.5 text-sm text-[#354024]">
                <span>
                  Привет, <strong>{user.name.split(" ")[0]}</strong>!
                  {user.grade ? ` Твой класс — ${user.grade}.` : " Рады видеть снова."}
                </span>
                <Link href="/mistakes" className="font-semibold text-[#D4552D] hover:underline">
                  К работе над ошибками →
                </Link>
              </div>
            )}

            <div className="mt-10 grid max-w-lg grid-cols-3 divide-x divide-[#24201B]/12 border-y border-[#24201B]/12 py-4">
              <div className="pr-3">
                <p className="font-editorial text-3xl font-bold text-[#24201B]">{rules.length}</p>
                <p className="text-xs text-[#5D554B]">правил программы</p>
              </div>
              <div className="px-4">
                <p className="font-editorial text-3xl font-bold text-[#24201B]">{exercises.length}</p>
                <p className="text-xs text-[#5D554B]">упражнений в 3 режимах</p>
              </div>
              <div className="pl-4">
                <p className="font-editorial text-3xl font-bold text-[#24201B]">{texts.length}</p>
                <p className="text-xs text-[#5D554B]">текстов-диктантов</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <NotebookHeroArt />
          </div>
        </div>
      </section>

      {indexRules.length > 0 && <RuleIndex rules={indexRules} />}
      {daily && <DailyQuestion data={daily} />}
      <TrainingFan />
      <MethodologySection />
    </>
  );
}
