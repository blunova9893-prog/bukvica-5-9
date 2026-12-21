"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Pencil, ArrowRight, Play, Search, Plus, BookOpen, ArrowLeft } from "lucide-react";
import { useStore, RequireAuth } from "@/lib/store";
import { canEditItem } from "@/lib/types";
import { TOPIC_NAMES, getMode } from "@/data/taxonomy";
import { toTrainerExercise } from "@/lib/trainer-data";
import { DeleteButton } from "@/components/delete-button";
import { DuplicateButton } from "@/components/duplicate-button";
import { ExerciseForm } from "@/components/exercises/exercise-form";
import { TrainerClient } from "@/components/trainer/trainer-client";

export function ExercisesListView({
  initialMode = "",
  initialGrade = null,
}: {
  initialMode?: string;
  initialGrade?: number | null;
}) {
  const { exercises, rules, user, mistakes, deleteExercise } = useStore();
  const [mode, setMode] = useState(initialMode);
  const [grade, setGrade] = useState<number | null>(initialGrade);
  const [topic, setTopic] = useState("");
  const [ruleSlug, setRuleSlug] = useState("");
  const [q, setQ] = useState("");

  const ruleMap = useMemo(() => new Map(rules.map((r) => [r.id, r])), [rules]);
  const ruleOptions = useMemo(() => {
    const arr = rules.map((r) => ({ slug: r.slug, title: r.title }));
    const seen = new Set<string>();
    return arr.filter((r) => {
      if (seen.has(r.slug)) return false;
      seen.add(r.slug);
      return true;
    }).sort((a, b) => a.title.localeCompare(b.title, "ru"));
  }, [rules]);

  const filtered = useMemo(() => {
    return exercises.filter((ex) => {
      const rule = ex.ruleId ? ruleMap.get(ex.ruleId) : undefined;
      if (mode && ex.mode !== mode) return false;
      if (grade !== null && ex.grade !== grade) return false;
      if (topic && (ex.topic || rule?.topic) !== topic) return false;
      if (ruleSlug && rule?.slug !== ruleSlug) return false;
      if (q.trim()) {
        const s = q.trim().toLowerCase();
        if (!(ex.prompt.toLowerCase().includes(s) || (rule?.title || "").toLowerCase().includes(s))) return false;
      }
      return true;
    });
  }, [exercises, mode, grade, topic, ruleSlug, q, ruleMap]);

  const trainerHref = useMemo(() => {
    const params = new URLSearchParams();
    if (mode) params.set("mode", mode);
    if (grade) params.set("grade", String(grade));
    if (topic) params.set("topic", topic);
    if (ruleSlug) params.set("rule", ruleSlug);
    const qs = params.toString();
    return `/trainer${qs ? `?${qs}` : ""}`;
  }, [mode, grade, topic, ruleSlug]);

  const activeMistakeCount = mistakes.filter((m) => m.status !== "mastered").length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div>
          <p className="font-mono-note text-xs uppercase tracking-[0.2em] text-[#D4552D]">Практика в трёх режимах</p>
          <h1 className="mt-2 font-editorial text-4xl font-bold text-[#24201B] sm:text-5xl">Упражнения</h1>
          <p className="mt-3 max-w-2xl text-base text-[#5D554B]">
            Базовые задания вшиты в код, а твои собственные упражнения и правки сохраняются в браузере (localStorage).
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/trainer" className="btn btn-olive px-5 py-3 text-sm">Быстрая тренировка</Link>
          <Link href="/exercises/new" className="btn btn-orange px-5 py-3 text-sm">
            <Plus className="h-4 w-4" /> Создать упражнение
          </Link>
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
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
              <span className={`inline-block rounded-full border px-3 py-1 text-xs font-semibold ${info.badgeClass}`}>{info.shortTitle}</span>
              <p className="mt-3 font-editorial text-2xl font-bold text-[#24201B]">{info.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-[#5D554B]">{info.description}</p>
            </button>
          );
        })}
      </div>

      <div className="mt-6 rounded-[28px] border border-[#24201B]/12 bg-[#FBF8F1] p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setGrade(null)} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${grade === null ? "bg-[#24201B] text-white" : "bg-[#ECE5D6] text-[#5D554B]"}`}>
            Все классы
          </button>
          {[6, 7, 8, 9].map((g) => (
            <button key={g} type="button" onClick={() => setGrade(grade === g ? null : g)} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${grade === g ? "bg-[#D4552D] text-white" : "bg-[#ECE5D6] text-[#5D554B]"}`}>
              {g} класс
            </button>
          ))}
          <div className="relative ml-auto w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8072]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск по словам…" className="w-full rounded-full border border-[#24201B]/15 bg-white py-2 pl-8 pr-3 text-xs focus:border-[#D4552D] focus:outline-none" />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <select value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Рубрика" className="rounded-xl border border-[#24201B]/15 bg-white px-3 py-2 text-xs">
            <option value="">Все рубрики</option>
            {TOPIC_NAMES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select value={ruleSlug} onChange={(e) => setRuleSlug(e.target.value)} aria-label="Правило" className="max-w-full rounded-xl border border-[#24201B]/15 bg-white px-3 py-2 text-xs sm:max-w-md">
            <option value="">Все правила</option>
            {ruleOptions.map((r) => <option key={r.slug} value={r.slug}>{r.title}</option>)}
          </select>
          {(mode || grade || topic || ruleSlug || q) && (
            <button type="button" onClick={() => { setMode(""); setGrade(null); setTopic(""); setRuleSlug(""); setQ(""); }} className="text-xs font-medium text-[#D4552D] hover:underline">
              Сбросить фильтры
            </button>
          )}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[26px] bg-[#5E6B3C] p-5 text-white">
        <div>
          <p className="font-editorial text-xl font-bold">По выбранным фильтрам: {filtered.length} упражнений</p>
          <p className="text-xs text-[#E1E7D2]">В сессии попадётся до {mode === "sort" ? "5" : "10"} заданий с подсказками и разбором.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href={trainerHref} className="btn btn-orange px-5 py-2.5 text-sm">
            <Play className="h-4 w-4" /> Тренироваться по подборке
          </Link>
          {activeMistakeCount > 0 && (
            <Link href="/trainer?mistakes=1" className="btn bg-white/15 text-white px-4 py-2.5 text-sm hover:bg-white/25">
              Упражнения по ошибкам ({activeMistakeCount})
            </Link>
          )}
        </div>
      </div>

      <div className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((ex) => {
          const m = getMode(ex.mode);
          const rule = ex.ruleId ? ruleMap.get(ex.ruleId) : undefined;
          const editable = canEditItem(user, ex.authorId);
          return (
            <article key={ex.id} className="paper-card paper-card-hover flex flex-col rounded-[26px] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${m.badgeClass}`}>{m.title}</span>
                <span className="text-xs font-medium text-[#8A8072]">{ex.grade} кл. {ex.authorId ? "· моё" : ""}</span>
              </div>
              <Link href={`/exercises/${ex.id}`} className="mt-3 block font-editorial text-xl font-bold leading-snug text-[#24201B] hover:text-[#D4552D]">
                {ex.prompt.length > 100 ? `${ex.prompt.slice(0, 100)}…` : ex.prompt}
              </Link>
              {ex.mode === "sort" ? (
                <p className="mt-2 text-xs text-[#5D554B]">Столбцы: {ex.options.join(" · ")}</p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {ex.options.slice(0, 4).map((o, i) => <span key={i} className="rounded-md bg-[#ECE5D6] px-2 py-0.5 text-xs text-[#5D554B]">{o}</span>)}
                </div>
              )}
              {rule && (
                <Link href={`/rules/${rule.slug}`} className="mt-3 text-xs font-medium text-[#5E6B3C] hover:underline">§ {rule.title}</Link>
              )}
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-5">
                <Link href={`/exercises/${ex.id}`} className="btn btn-orange px-4 py-2 text-xs">Решить <ArrowRight className="h-3.5 w-3.5" /></Link>
                {editable && (
                  <div className="flex items-center gap-1">
                    <Link href={`/exercises/${ex.id}/edit`} className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-[#5D554B] hover:bg-[#24201B]/6">
                      <Pencil className="h-3.5 w-3.5" /> Изменить
                    </Link>
                    <DeleteButton small onDelete={() => deleteExercise(ex.id)} />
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
    </div>
  );
}

export function ExerciseDetailView({ id }: { id: string }) {
  const { exercises, rules, texts, user, deleteExercise } = useStore();
  const ex = exercises.find((e) => e.id === id);
  const rule = ex?.ruleId ? rules.find((r) => r.id === ex.ruleId) : undefined;
  const linkedTexts = ex?.ruleId ? texts.filter((t) => t.ruleId === ex.ruleId) : [];

  if (!ex) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="paper-card rounded-[28px] p-8">
          <p className="font-editorial text-3xl font-bold">Упражнение не найдено</p>
          <Link href="/exercises" className="btn btn-orange mt-5 px-5 py-2.5 text-xs">К списку упражнений</Link>
        </div>
      </div>
    );
  }

  const editable = canEditItem(user, ex.authorId);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <Link href="/exercises" className="inline-flex items-center gap-2 text-sm font-medium text-[#5D554B] hover:text-[#D4552D]">
        <ArrowLeft className="h-4 w-4" /> Каталог упражнений
      </Link>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="rounded-full bg-[#D4552D]/12 px-3 py-1 text-xs font-semibold text-[#B33E1B]">{ex.grade} класс</span>
          <h1 className="mt-3 font-editorial text-3xl font-bold text-[#24201B] sm:text-5xl">
            {ex.mode === "letter" ? "Вставь букву" : ex.mode === "choice" ? "Выбери написание" : "Разнеси по столбцам"}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {editable ? (
            <>
              <Link href={`/exercises/${ex.id}/edit`} className="btn btn-paper px-4 py-2 text-sm">
                <Pencil className="h-4 w-4" /> Редактировать
              </Link>
              <DeleteButton onDelete={() => deleteExercise(ex.id)} redirectTo="/exercises" />
            </>
          ) : (
            <DuplicateButton kind="exercise" id={ex.id} editAfter label="Сделать мою копию" />
          )}
        </div>
      </div>

      <div className="mt-7">
        <TrainerClient initialExercises={[toTrainerExercise(ex, rule)]} contextTitle="Отдельное задание" compact />
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {rule && (
          <div className="paper-card rounded-3xl p-6">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#D4552D]">
              <BookOpen className="h-4 w-4" /> Правило к этому заданию
            </div>
            <p className="mt-3 font-editorial text-2xl font-bold text-[#24201B]">{rule.title}</p>
            <p className="mt-2 text-sm leading-relaxed text-[#5D554B]">{rule.summary}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={`/rules/${rule.slug}`} className="btn btn-paper px-4 py-2 text-xs">Читать правило</Link>
              <Link href={`/trainer?rule=${rule.slug}`} className="btn btn-olive px-4 py-2 text-xs">Тренировать правило</Link>
            </div>
          </div>
        )}
        {linkedTexts.length > 0 && (
          <div className="paper-card rounded-3xl p-6">
            <h3 className="font-editorial text-xl font-bold">Тексты с этим правилом</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {linkedTexts.map((t) => (
                <li key={t.id}><Link href={`/texts/${t.id}`} className="font-semibold hover:text-[#D4552D]">«{t.title}» →</Link></li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

export function NewExerciseView() {
  return (
    <RequireAuth nextPath="/exercises/new">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <ExerciseForm />
      </div>
    </RequireAuth>
  );
}

export function EditExerciseView({ id }: { id: string }) {
  const { exercises, user } = useStore();
  const ex = exercises.find((e) => e.id === id);

  if (!ex) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="paper-card rounded-[28px] p-8">
          <p className="font-editorial text-3xl font-bold">Упражнение не найдено</p>
          <Link href="/exercises" className="btn btn-orange mt-5 px-5 py-2.5 text-xs">К упражнениям</Link>
        </div>
      </div>
    );
  }

  if (!canEditItem(user, ex.authorId)) {
    return (
      <RequireAuth nextPath={`/exercises/${id}/edit`}>
        <div className="mx-auto max-w-2xl px-4 py-16 text-center">
          <div className="paper-card rounded-[32px] p-8">
            <h1 className="font-editorial text-3xl font-bold">Это встроенное упражнение</h1>
            <p className="mt-4 text-[#5D554B]">
              Сделай свою локальную копию и редактируй её сколько угодно! Если войти учителем, можно редактировать и исходные задания (правки сохранятся в этом браузере).
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <DuplicateButton kind="exercise" id={ex.id} editAfter label="Сделать мою копию" />
              <Link href={`/exercises/${ex.id}`} className="btn btn-paper px-5 py-2.5 text-sm">К заданию</Link>
            </div>
          </div>
        </div>
      </RequireAuth>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <ExerciseForm
        initial={{
          id: ex.id,
          mode: ex.mode,
          ruleId: ex.ruleId,
          grade: ex.grade,
          prompt: ex.prompt,
          instruction: ex.instruction,
          options: ex.options,
          answerIndex: ex.answerIndex,
          sortItems: ex.sortItems,
          explanation: ex.explanation,
          hint: ex.hint,
          word: ex.word,
        }}
      />
    </div>
  );
}
