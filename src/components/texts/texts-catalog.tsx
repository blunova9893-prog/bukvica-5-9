"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { PenLine, Pencil, Search, FileText } from "lucide-react";
import { TOPIC_NAMES } from "@/data/taxonomy";
import { DeleteButton } from "@/components/delete-button";
import { deleteTextAction } from "@/lib/actions/catalog";

export type TextCatalogItem = {
  id: number;
  title: string;
  description: string;
  grade: number;
  topic: string;
  gapCount: number;
  authorId: number | null;
  canEdit: boolean;
};

export function TextsCatalog({ items }: { items: TextCatalogItem[] }) {
  const [grade, setGrade] = useState<number | null>(null);
  const [topic, setTopic] = useState<string | null>(null);
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    return items.filter((t) => {
      if (grade !== null && t.grade !== grade) return false;
      if (topic && t.topic !== topic) return false;
      if (q.trim() && !(t.title.toLowerCase().includes(q.toLowerCase()) || t.description.toLowerCase().includes(q.toLowerCase()))) {
        return false;
      }
      return true;
    });
  }, [items, grade, topic, q]);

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
            placeholder="Найти текст…"
            className="w-full rounded-full border border-[#24201B]/15 bg-[#FBF8F1] py-2 pl-10 pr-4 text-sm focus:border-[#D4552D] focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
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

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {filtered.map((t) => (
          <article key={t.id} className="paper-card paper-card-hover flex flex-col rounded-[28px] p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
              <span className="rounded-full bg-[#5E6B3C]/14 px-3 py-1 text-[#354024]">{t.grade} класс</span>
              <span className="rounded-full bg-[#D4552D]/12 px-3 py-1 text-[#B33E1B]">{t.gapCount} орфограмм</span>
            </div>
            <Link href={`/texts/${t.id}`} className="mt-4 flex items-start gap-3 font-editorial text-2xl font-bold leading-tight text-[#24201B] hover:text-[#D4552D] sm:text-3xl">
              <FileText className="mt-1.5 h-5 w-5 shrink-0 text-[#D4552D]" />
              {t.title}
            </Link>
            <p className="mt-3 flex-1 text-sm leading-relaxed text-[#5D554B]">{t.description}</p>
            <p className="mt-2 text-xs text-[#8A8072]">Рубрика: {t.topic}</p>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#24201B]/10 pt-4">
              <Link href={`/texts/${t.id}`} className="btn btn-orange px-5 py-2.5 text-xs">
                <PenLine className="h-3.5 w-3.5" /> Писать диктант
              </Link>
              {t.canEdit && (
                <div className="flex items-center">
                  <Link
                    href={`/texts/${t.id}/edit`}
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-[#5D554B] hover:bg-[#24201B]/6"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Изменить
                  </Link>
                  <DeleteButton small label="Удал." action={deleteTextAction.bind(null, t.id)} />
                </div>
              )}
            </div>
          </article>
        ))}
      </div>

      {!filtered.length && (
        <div className="paper-card mt-8 rounded-3xl p-10 text-center text-[#5D554B]">
          По этим условиям текстов нет — измени фильтры или напиши свой диктант!
        </div>
      )}
    </div>
  );
}
