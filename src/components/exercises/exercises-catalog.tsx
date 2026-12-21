"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Pencil, ArrowRight, Play, Search } from "lucide-react";
import { TOPIC_NAMES, getMode } from "@/data/taxonomy";
import { DeleteButton } from "@/components/delete-button";
import { deleteExerciseAction } from "@/lib/actions/catalog";

export type CatalogExerciseItem = {
  id: number;
  mode: "letter" | "choice" | "sort";
  grade: number;
  prompt: string;
  options: string[];
  word: string;
  topic: string;
  ruleId: number | null;
  ruleTitle: string | null;
  ruleSlug: string | null;
  authorId: number | null;
  canEdit: boolean;
};

export function ExercisesCatalog({
  items,
  loggedIn,
  activeMistakeCount,
  initialMode = "",
  initialGrade = null,
}: {
  items: CatalogExerciseItem[];
  loggedIn: boolean;
  activeMistakeCount: number;
  initialMode?: string;
  initialGrade?: number | null;
}) {
  const [mode, setMode] = useState(initialMode);
  const [grade, setGrade] = useState<number | null>(initialGrade);
  const [topic, setTopic] = useState("");
  const [ruleSlug, setRuleSlug] = useState("");
  const [q, setQ] = useState("");

  const ruleOptions = useMemo(() => {
    const map = new Map<string, string>();
    items.forEach((it) => {
      if (it.ruleSlug && it.ruleTitle) map.set(it.ruleSlug, it.ruleTitle);
    });
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1], "ru"));
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((it) => {
      if (mode && it.mode !== mode) return false;
      if (grade !== null && it.grade !== grade) return false;
      if (topic && it.topic !== topic) return false;
      if (ruleSlug && it.ruleSlug !== ruleSlug) return false;
      if (q.trim()) {
        const s = q.trim().toLowerCase();
        if (!(it.prompt.toLowerCase().includes(s) || (it.ruleTitle || "").toLowerCase().includes(s))) return false;
      }
      return true;
    });
  }, [items, mode, grade, topic, ruleSlug, q]);

  const trainerHref = useMemo(() => {
    const params = new URLSearchParams();
    if (mode) params.set("mode", mode);
    if (grade) params.set("grade", String(grade));
    if (topic) params.set("topic", topic);
    if (ruleSlug) params.set("rule", ruleSlug);
    const qs = params.toString();
    return `/trainer${qs ? `?${qs}` : ""}`;
  }, [mode, grade, topic, ruleSlug]);

  return (
    <div>
      {/* Quick modes strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        {(["letter", "choice", "sort"] as const).map((m) => {
          const info = getMode(m);
          const active = mode === m;
          return (
            <button
              key={m}
              type="button"
              onClick={() => setMode(active ? "" : m)}
              className={`paper-card rounded-3xl p-5 text-left transition-all ${
                active ? "ring-2 ring-[#D4552D] border-[#D4552D]" : "hover:border-[#D4552D]/40"
              }`}
            >
              <span className={`inline-block rounded-full border px-3 py-1 text-xs font-semibold ${info.badgeClass}`}>
                {info.shortTitle}
              </span>
              <p className="mt-3 font-editorial text-2xl font-bold text-[#24201B]">{info.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-[#5D554B]">{info.description}</p>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="mt-6 rounded-[28px] border border-[#24201B]/12 bg-[#FBF8F1] p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setGrade(null)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${grade === null ? "bg-[#24201B] text-white" : "bg-[#ECE5D6] text-[#5D554B]"}`}
          >
            Все классы
          </button>
          {[6, 7, 8, 9].map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGrade(grade === g ? null : g)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${grade === g ? "bg-[#D4552D] text-white" : "bg-[#ECE5D6] text-[#5D554B]"}`}
            >
              {g} класс
            </button>
          ))}

          <div className="relative ml-auto w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8072]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Поиск по словам…"
              className="w-full rounded-full border border-[#24201B]/15 bg-white py-2 pl-8 pr-3 text-xs focus:border-[#D4552D] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <select
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            aria-label="Фильтр по рубрике"
            className="rounded-xl border border-[#24201B]/15 bg-white px-3 py-2 text-xs text-[#24201B]"
          >
            <option value="">Все рубрики</option>
            {TOPIC_NAMES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select
            value={ruleSlug}
            onChange={(e) => setRuleSlug(e.target.value)}
            aria-label="Фильтр по правилу"
            className="max-w-full rounded-xl border border-[#24201B]/15 bg-white px-3 py-2 text-xs text-[#24201B] sm:max-w-md"
          >
            <option value="">Все правила</option>
            {ruleOptions.map(([slug, title]) => (
              <option key={slug} value={slug}>{title}</option>
            ))}
          </select>

          {(mode || grade || topic || ruleSlug || q) && (
            <button
              type="button"
              onClick={() => { setMode(""); setGrade(null); setTopic(""); setRuleSlug(""); setQ(""); }}
              className="text-xs font-medium text-[#D4552D] hover:underline"
            >
              Сбросить фильтры
            </button>
          )}
        </div>
      </div>

      {/* Action bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[26px] bg-[#5E6B3C] p-5 text-white">
        <div>
          <p className="font-editorial text-xl font-bold">
            По выбранным фильтрам: {filtered.length} упражнений
          </p>
          <p className="text-xs text-[#E1E7D2]">
            В тренировочной сессии случайно попадётся до {mode === "sort" ? "5" : "10"} заданий с подсказками и разбором.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href={trainerHref} className="btn btn-orange px-5 py-2.5 text-sm">
            <Play className="h-4 w-4" /> Тренироваться по подборке
          </Link>
          {activeMistakeCount > 0 && (
            <Link href="/trainer?mistakes=1" className="btn px-4 py-2.5 text-sm bg-white/15 text-white hover:bg-white/25">
              Упражнения по ошибкам ({activeMistakeCount})
            </Link>
          )}
        </div>
      </div>

      {/* Cards */}
      <div className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((it) => {
          const m = getMode(it.mode);
          return (
            <article key={it.id} className="paper-card paper-card-hover flex flex-col rounded-[26px] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${m.badgeClass}`}>{m.title}</span>
                <span className="text-xs font-medium text-[#8A8072]">{it.grade} кл.</span>
              </div>

              <Link href={`/exercises/${it.id}`} className="mt-3 block font-editorial text-xl font-bold leading-snug text-[#24201B] hover:text-[#D4552D]">
                {it.prompt.includes("…") ? it.prompt : it.prompt.length > 95 ? `${it.prompt.slice(0, 95)}…` : it.prompt}
              </Link>

              {it.mode === "sort" ? (
                <p className="mt-2 text-xs text-[#5D554B]">Столбцы: {it.options.join(" · ")}</p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {it.options.slice(0, 4).map((o) => (
                    <span key={o} className="rounded-md bg-[#ECE5D6] px-2 py-0.5 text-xs text-[#5D554B]">{o}</span>
                  ))}
                </div>
              )}

              {it.ruleTitle && (
                <Link href={`/rules/${it.ruleSlug}`} className="mt-3 text-xs font-medium text-[#5E6B3C] hover:underline">
                  § {it.ruleTitle}
                </Link>
              )}

              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-5">
                <Link href={`/exercises/${it.id}`} className="btn btn-orange px-4 py-2 text-xs">
                  Решить <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                {it.canEdit && (
                  <div className="flex items-center gap-1">
                    <Link
                      href={`/exercises/${it.id}/edit`}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-[#5D554B] hover:bg-[#24201B]/6"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Изменить
                    </Link>
                    <DeleteButton small action={deleteExerciseAction.bind(null, it.id)} />
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {!filtered.length && (
        <p className="mt-10 text-center text-[#5D554B]">По этим фильтрам пока нет упражнений. Сбрось часть фильтров или создай своё!</p>
      )}

      <p className="mt-6 text-xs text-[#8A8072]">
        {loggedIn
          ? "Свои упражнения можно создавать, изменять и удалять. Общие упражнения справочника можно скопировать себе — кнопка «Сделать мою копию» на странице упражнения."
          : "Хочешь создавать свои упражнения и сохранять ошибки? Войди на странице входа."}
      </p>
    </div>
  );
}
