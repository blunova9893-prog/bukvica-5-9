"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { PenLine, Pencil, Search, FileText, Plus, ArrowLeft, BookOpen } from "lucide-react";
import { useStore } from "@/lib/store";
import { canEditItem } from "@/lib/types";
import { TOPIC_NAMES, parseDictation } from "@/data/taxonomy";
import { DeleteButton } from "@/components/delete-button";
import { DuplicateButton } from "@/components/duplicate-button";
import { TextForm } from "@/components/texts/text-form";
import { DictationPlayer } from "@/components/texts/dictation-player";

export function TextsListView() {
  const { texts, user, deleteText } = useStore();
  const [grade, setGrade] = useState<number | null>(null);
  const [topic, setTopic] = useState<string | null>(null);
  const [q, setQ] = useState("");

  const withGaps = useMemo(() => texts.map((t) => ({ t, gapCount: parseDictation(t.content).gapCount })), [texts]);

  const filtered = withGaps.filter(({ t }) => {
    if (grade !== null && t.grade !== grade) return false;
    if (topic && t.topic !== topic) return false;
    if (q.trim() && !(t.title.toLowerCase().includes(q.toLowerCase()) || t.description.toLowerCase().includes(q.toLowerCase()))) {
      return false;
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div>
          <p className="font-mono-note text-xs uppercase tracking-[0.2em] text-[#D4552D]">Библиотека текстов и диктантов</p>
          <h1 className="mt-2 font-editorial text-4xl font-bold text-[#24201B] sm:text-6xl">Тексты</h1>
          <p className="mt-3 max-w-2xl text-base text-[#5D554B]">
            Базовые тексты вшиты в код. Свои тексты-диктанты сохраняются в твоём браузере через localStorage.
          </p>
        </div>
        <Link href="/texts/new" className="btn btn-orange self-start px-5 py-3 text-sm">
          <Plus className="h-4 w-4" /> Создать свой текст
        </Link>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-2">
        {[null, 6, 7, 8, 9].map((g) => (
          <button key={g ?? "all"} type="button" onClick={() => setGrade(g)} className={`rounded-full px-4 py-2 text-sm font-semibold transition-all ${grade === g ? "bg-[#D4552D] text-white" : "border border-[#24201B]/15 bg-[#FBF8F1] text-[#24201B]"}`}>
            {g === null ? "Все классы" : `${g} класс`}
          </button>
        ))}
        <div className="relative ml-auto w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8072]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Найти текст…" className="w-full rounded-full border border-[#24201B]/15 bg-[#FBF8F1] py-2 pl-10 pr-4 text-sm focus:border-[#D4552D] focus:outline-none" />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => setTopic(null)} className={`rounded-full px-3 py-1.5 text-xs font-medium ${topic === null ? "bg-[#5E6B3C] text-white" : "bg-[#ECE5D6] text-[#5D554B]"}`}>Все рубрики</button>
        {TOPIC_NAMES.map((t) => (
          <button key={t} type="button" onClick={() => setTopic(topic === t ? null : t)} className={`rounded-full px-3 py-1.5 text-xs font-medium ${topic === t ? "bg-[#5E6B3C] text-white" : "bg-[#ECE5D6] text-[#5D554B]"}`}>{t}</button>
        ))}
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {filtered.map(({ t, gapCount }) => {
          const editable = canEditItem(user, t.authorId);
          return (
            <article key={t.id} className="paper-card paper-card-hover flex flex-col rounded-[28px] p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                <span className="rounded-full bg-[#5E6B3C]/14 px-3 py-1 text-[#354024]">{t.grade} класс</span>
                <span className="rounded-full bg-[#D4552D]/12 px-3 py-1 text-[#B33E1B]">{gapCount} орфограмм</span>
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
                {editable && (
                  <div className="flex items-center">
                    <Link href={`/texts/${t.id}/edit`} className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-[#5D554B] hover:bg-[#24201B]/6">
                      <Pencil className="h-3.5 w-3.5" /> Изменить
                    </Link>
                    <DeleteButton small label="Удал." onDelete={() => deleteText(t.id)} />
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {!filtered.length && (
        <div className="paper-card mt-8 rounded-3xl p-10 text-center text-[#5D554B]">
          По этим условиям текстов нет — измени фильтры или напиши свой диктант!
        </div>
      )}
    </div>
  );
}

export function TextDetailView({ id }: { id: string }) {
  const { texts, rules, user, mistakes, deleteText } = useStore();
  const t = texts.find((x) => x.id === id);
  const rRow = t?.ruleId ? rules.find((r) => r.id === t.ruleId) : undefined;

  if (!t) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="paper-card rounded-[28px] p-8">
          <p className="font-editorial text-3xl font-bold">Текст не найден</p>
          <Link href="/texts" className="btn btn-orange mt-5 px-5 py-2.5 text-xs">К списку текстов</Link>
        </div>
      </div>
    );
  }

  const editable = canEditItem(user, t.authorId);
  const myCount = mistakes.filter((m) => m.textId === t.id && m.status !== "mastered").length;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/texts" className="inline-flex items-center gap-2 text-sm font-medium text-[#5D554B] hover:text-[#D4552D]">
          <ArrowLeft className="h-4 w-4" /> Все тексты
        </Link>
        {editable ? (
          <div className="flex items-center gap-2">
            <Link href={`/texts/${t.id}/edit`} className="btn btn-paper px-4 py-2 text-xs">
              <Pencil className="h-3.5 w-3.5" /> Редактировать текст
            </Link>
            <DeleteButton small label="Удалить" onDelete={() => deleteText(t.id)} redirectTo="/texts" />
          </div>
        ) : (
          <DuplicateButton kind="text" id={t.id} editAfter label="Сделать мою копию" />
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 text-xs font-semibold">
        <span className="rounded-full bg-[#5E6B3C]/14 px-3 py-1 text-[#354024]">{t.grade} класс</span>
        <span className="rounded-full bg-[#ECE5D6] px-3 py-1 text-[#5D554B]">{t.topic}</span>
        {t.source && <span className="text-xs font-normal text-[#8A8072]">{t.source}</span>}
      </div>

      <h1 className="mt-4 font-editorial text-4xl font-bold text-[#24201B] sm:text-6xl">«{t.title}»</h1>
      {t.description && <p className="mt-4 max-w-3xl text-lg leading-relaxed text-[#5D554B]">{t.description}</p>}

      {myCount > 0 && (
        <p className="mt-4 inline-block rounded-full bg-[#E9ECDD] px-4 py-1.5 text-xs font-semibold text-[#354024]">
          В твоей локальной тетради ошибок сейчас {myCount} слов из этого текста!
        </p>
      )}

      <div className="mt-8">
        <DictationPlayer
          textId={t.id}
          ruleId={rRow?.id ?? null}
          ruleSlug={rRow?.slug ?? null}
          ruleTitle={rRow?.title ?? null}
          ruleSummary={rRow?.summary ?? null}
          ruleMnemonic={rRow?.mnemonic ?? null}
          content={t.content}
          loggedIn={Boolean(user)}
        />
      </div>

      {rRow && (
        <div className="paper-card mt-10 flex flex-col items-start justify-between gap-5 rounded-[28px] p-6 sm:flex-row sm:items-center sm:p-7">
          <div className="max-w-xl">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#D4552D]">
              <BookOpen className="h-4 w-4" /> Главное правило этого текста
            </p>
            <p className="mt-2 font-editorial text-2xl font-bold text-[#24201B]">{rRow.title}</p>
            <p className="mt-2 text-sm leading-relaxed text-[#5D554B]">{rRow.summary}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/rules/${rRow.slug}`} className="btn btn-paper px-4 py-2 text-xs">Читать правило</Link>
            <Link href={`/trainer?rule=${rRow.slug}`} className="btn btn-orange px-4 py-2 text-xs">Потренироваться</Link>
          </div>
        </div>
      )}
    </div>
  );
}

export function NewTextView() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <LocalCreateGuard nextPath="/texts/new" label="свой текст-диктант">
        <TextForm />
      </LocalCreateGuard>
    </div>
  );
}

export function EditTextView({ id }: { id: string }) {
  const { texts, user } = useStore();
  const t = texts.find((x) => x.id === id);

  if (!t) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="paper-card rounded-[28px] p-8">
          <p className="font-editorial text-3xl font-bold">Текст не найден</p>
          <Link href="/texts" className="btn btn-orange mt-5 px-5 py-2.5 text-xs">К текстам</Link>
        </div>
      </div>
    );
  }

  if (!canEditItem(user, t.authorId)) {
    return (
      <LocalCreateGuard nextPath={`/texts/${id}/edit`} label="редактировать этот текст">
        <div className="mx-auto max-w-2xl px-4 py-16 text-center">
          <div className="paper-card rounded-[32px] p-8">
            <h1 className="font-editorial text-3xl font-bold">Этот текст вшит в базовую библиотеку</h1>
            <p className="mt-4 text-[#5D554B]">Сделай локальную копию в браузере — её можно будет редактировать и удалять!</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <DuplicateButton kind="text" id={t.id} editAfter label="Сделать мою копию" />
              <Link href={`/texts/${t.id}`} className="btn btn-paper px-5 py-2.5 text-sm">К тексту</Link>
            </div>
          </div>
        </div>
      </LocalCreateGuard>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <TextForm
        initial={{
          id: t.id,
          title: t.title,
          grade: t.grade,
          topic: t.topic,
          ruleId: t.ruleId,
          description: t.description,
          source: t.source,
          content: t.content,
        }}
      />
    </div>
  );
}

function LocalCreateGuard({ children, nextPath, label }: { children: React.ReactNode; nextPath: string; label: string }) {
  const { user, isHydrated } = useStore();
  void label;
  void nextPath;
  if (!isHydrated) return <div className="py-20 text-center text-sm text-[#5D554B]">Загружаем…</div>;
  void user;
  return <>{children}</>;
}
