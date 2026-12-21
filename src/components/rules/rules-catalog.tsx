"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Pencil, Bookmark } from "lucide-react";
import { TOPIC_NAMES } from "@/data/taxonomy";
import { DeleteButton } from "@/components/delete-button";
import { deleteRuleAction } from "@/lib/actions/catalog";

export type RuleCatalogItem = {
  id: number;
  slug: string;
  code: string;
  title: string;
  topic: string;
  grade: number;
  summary: string;
  authorId: number | null;
  canEdit: boolean;
};

export function RulesCatalog({
  items,
  savedIds,
  loggedIn,
  initialGrade = null,
}: {
  items: RuleCatalogItem[];
  savedIds: number[];
  loggedIn: boolean;
  initialGrade?: number | null;
}) {
  const [grade, setGrade] = useState<number | null>(initialGrade);
  const [topic, setTopic] = useState<string | null>(null);
  const [onlySaved, setOnlySaved] = useState(false);
  const [onlyMine, setOnlyMine] = useState(false);
  const [q, setQ] = useState("");
  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);

  const filtered = useMemo(() => {
    return items.filter((r) => {
      if (grade !== null && r.grade !== grade) return false;
      if (topic && r.topic !== topic) return false;
      if (onlySaved && !savedSet.has(r.id)) return false;
      if (onlyMine && !r.authorId) return false;
      if (q.trim()) {
        const s = q.trim().toLowerCase();
        if (!(r.title.toLowerCase().includes(s) || r.summary.toLowerCase().includes(s))) return false;
      }
      return true;
    });
  }, [items, grade, topic, onlySaved, onlyMine, q, savedSet]);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {[null, 6, 7, 8, 9].map((g) => (
          <button
            key={g ?? "all"}
            type="button"
            onClick={() => setGrade(g)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-all ${
              grade === g ? "bg-[#D4552D] text-white" : "border border-[#24201B]/15 bg-[#FBF8F1] text-[#24201B]"
            }`}
          >
            {g === null ? "Все классы" : `${g} класс`}
          </button>
        ))}
        <div className="relative ml-auto w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8072]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Поиск по правилам…"
            className="w-full rounded-full border border-[#24201B]/15 bg-[#FBF8F1] py-2 pl-10 pr-4 text-sm focus:border-[#D4552D] focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setTopic(null)}
          className={`rounded-full px-3 py-1.5 text-xs font-medium ${topic === null ? "bg-[#5E6B3C] text-white" : "bg-[#ECE5D6] text-[#5D554B]"}`}
        >
          Все рубрики
        </button>
        {TOPIC_NAMES.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTopic(topic === t ? null : t)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium ${topic === t ? "bg-[#5E6B3C] text-white" : "bg-[#ECE5D6] text-[#5D554B]"}`}
          >
            {t}
          </button>
        ))}
      </div>

      {loggedIn && (
        <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium text-[#5D554B]">
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={onlySaved} onChange={(e) => setOnlySaved(e.target.checked)} className="accent-[#5E6B3C]" />
            Только мои закладки ({savedIds.length})
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} className="accent-[#5E6B3C]" />
            Добавленные мной / нами (не из базового справочника)
          </label>
        </div>
      )}

      <div className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((r) => (
          <article key={r.id} className="paper-card paper-card-hover flex flex-col rounded-[26px] p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-note text-sm font-bold text-[#D4552D]">{r.code}</span>
              <div className="flex items-center gap-2">
                {r.authorId && <span className="rounded-full bg-[#ECE5D6] px-2.5 py-0.5 text-[10px] font-semibold text-[#5D554B]">свой</span>}
                <span className="rounded-full bg-[#5E6B3C]/12 px-2.5 py-0.5 text-xs font-bold text-[#46522A]">{r.grade} класс</span>
              </div>
            </div>

            <Link href={`/rules/${r.slug}`} className="mt-3 font-editorial text-2xl font-bold leading-tight text-[#24201B] hover:text-[#D4552D]">
              {r.title}
            </Link>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-[#5D554B]">{r.summary}</p>
            <p className="mt-3 text-xs font-medium text-[#8A8072]">{r.topic}</p>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#24201B]/8 pt-4">
              <div className="flex items-center gap-1">
                <Link href={`/rules/${r.slug}`} className="btn btn-orange px-4 py-1.5 text-xs">
                  Открыть
                </Link>
                {savedSet.has(r.id) && <Bookmark className="h-4 w-4 fill-[#5E6B3C] text-[#5E6B3C]" />}
              </div>
              {r.canEdit && (
                <div className="flex items-center">
                  <Link
                    href={`/rules/${r.slug}/edit`}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-[#5D554B] hover:bg-[#24201B]/6"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Изм.
                  </Link>
                  <DeleteButton small label="Удал." action={deleteRuleAction.bind(null, r.id)} />
                </div>
              )}
            </div>
          </article>
        ))}
      </div>

      {!filtered.length && (
        <div className="paper-card mt-8 rounded-3xl p-10 text-center text-[#5D554B]">
          Ни одного правила по этим условиям. Попробуй другой фильтр или добавь своё правило!
        </div>
      )}
    </div>
  );
}
