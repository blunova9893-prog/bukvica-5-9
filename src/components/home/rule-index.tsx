"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import { TOPIC_NAMES } from "@/data/taxonomy";

export type IndexRule = {
  id: string;
  slug: string;
  code: string;
  title: string;
  topic: string;
  grade: number;
  summary: string;
};

export function RuleIndex({ rules }: { rules: IndexRule[] }) {
  const [grade, setGrade] = useState<number | null>(null);
  const [topic, setTopic] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    return rules.filter((r) => {
      if (grade !== null && r.grade !== grade) return false;
      if (topic && r.topic !== topic) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        if (!(r.title.toLowerCase().includes(q) || r.summary.toLowerCase().includes(q))) return false;
      }
      return true;
    });
  }, [rules, grade, topic, query]);

  return (
    <section id="index" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div>
          <p className="font-mono-note text-xs uppercase tracking-[0.18em] text-[#D4552D]">Указатель справочника</p>
          <h2 className="mt-2 font-editorial text-4xl font-bold tracking-tight text-[#24201B] sm:text-5xl">
            Правила по полочкам — от 6-го до 9-го класса
          </h2>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#5D554B]">
            Сначала короткое правило человеческим языком, потом слова с подсветкой орфограмм, исключения и проверка себя.
          </p>
        </div>
        <Link href="/rules" className="btn btn-paper self-start px-5 py-2.5 text-sm md:self-auto">
          Полный справочник <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Class filter */}
      <div className="mt-8 flex flex-wrap items-center gap-2">
        {[null, 6, 7, 8, 9].map((g) => (
          <button
            key={g ?? "all"}
            type="button"
            onClick={() => setGrade(g)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-all ${
              grade === g
                ? "bg-[#D4552D] text-[#FFF9F2] shadow-[0_2px_0_#B33E1B]"
                : "border border-[#24201B]/14 bg-[#FBF8F1] text-[#24201B] hover:border-[#D4552D]/50"
            }`}
          >
            {g === null ? "Все классы" : `${g} класс`}
          </button>
        ))}
        <div className="relative ml-auto w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8072]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Найти правило…"
            className="w-full rounded-full border border-[#24201B]/15 bg-[#FBF8F1] py-2 pl-10 pr-4 text-sm text-[#24201B] placeholder:text-[#8A8072] focus:border-[#D4552D] focus:outline-none"
          />
        </div>
      </div>

      {/* Topic chips */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {TOPIC_NAMES.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTopic(topic === t ? null : t)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              topic === t
                ? "bg-[#5E6B3C] text-[#FBF8F1]"
                : "bg-[#ECE5D6] text-[#5D554B] hover:bg-[#E3D9C6]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="mt-7 divide-y divide-[#24201B]/10 border-y border-[#24201B]/12">
        {filtered.map((r) => (
          <Link
            key={r.id}
            href={`/rules/${r.slug}`}
            className="group flex items-center gap-4 py-4 transition-colors hover:bg-[#FBF8F1]/80 sm:px-3"
          >
            <span className="w-14 shrink-0 font-mono-note text-sm font-medium text-[#D4552D]">{r.code}</span>
            <div className="min-w-0 flex-1">
              <p className="font-editorial text-xl font-bold text-[#24201B] transition-colors group-hover:text-[#D4552D] sm:text-2xl">
                {r.title}
              </p>
              <p className="mt-0.5 line-clamp-1 text-sm text-[#5D554B]">{r.summary}</p>
            </div>
            <div className="hidden items-center gap-2 sm:flex">
              <span className="rounded-full bg-[#ECE5D6] px-3 py-1 text-xs font-medium text-[#5D554B]">{r.topic}</span>
              <span className="rounded-full bg-[#5E6B3C]/14 px-3 py-1 text-xs font-semibold text-[#46522A]">
                {r.grade} кл.
              </span>
            </div>
            <ArrowUpRight className="h-5 w-5 shrink-0 text-[#8A8072] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#D4552D]" />
          </Link>
        ))}
        {filtered.length === 0 && (
          <p className="py-10 text-center text-[#5D554B]">Ничего не нашлось — попробуй сбросить фильтры или слово в поиске.</p>
        )}
      </div>
    </section>
  );
}
