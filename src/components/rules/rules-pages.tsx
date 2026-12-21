"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Search, Pencil, Bookmark, BookOpen, AlertTriangle, FileText, Play, CheckCircle2, ArrowLeft } from "lucide-react";
import { useStore, RequireAuth } from "@/lib/store";
import { canEditItem } from "@/lib/types";
import { TOPIC_NAMES, parseHighlight, getMode } from "@/data/taxonomy";
import { DeleteButton } from "@/components/delete-button";
import { SaveRuleButton } from "@/components/save-rule-button";
import { DuplicateButton } from "@/components/duplicate-button";
import { RuleForm } from "@/components/rules/rule-form";

function RichText({ text, onOlive = false }: { text: string; onOlive?: boolean }) {
  return (
    <>
      {parseHighlight(text).map((p, i) =>
        p.hi ? (
          <span
            key={i}
            className={
              onOlive
                ? "mx-0.5 inline-block rounded-md bg-[#FBF8F1] px-2 py-0.5 font-bold text-[#46522A]"
                : "rounded-md bg-[#D4552D]/14 px-1.5 py-0.5 font-bold text-[#B33E1B]"
            }
          >
            {p.text}
          </span>
        ) : (
          <span key={i}>{p.text}</span>
        )
      )}
    </>
  );
}

export function RulesListView({ initialGrade = null }: { initialGrade?: number | null }) {
  const { rules, savedIds, deleteRule, user } = useStore();
  const [grade, setGrade] = useState<number | null>(initialGrade);
  const [topic, setTopic] = useState<string | null>(null);
  const [onlySaved, setOnlySaved] = useState(false);
  const [onlyMine, setOnlyMine] = useState(false);
  const [q, setQ] = useState("");

  const items = useMemo(() => {
    const list = [...rules].sort((a, b) => {
      if (a.grade !== b.grade) return a.grade - b.grade;
      return a.code.localeCompare(b.code);
    });
    return list.map((r) => ({ r, canEdit: canEditItem(user, r.authorId) }));
  }, [rules, user]);

  const filtered = items.filter(({ r }) => {
    if (grade !== null && r.grade !== grade) return false;
    if (topic && r.topic !== topic) return false;
    if (onlySaved && !savedIds.includes(r.id)) return false;
    if (onlyMine && !r.authorId) return false;
    if (q.trim()) {
      const s = q.trim().toLowerCase();
      if (!(r.title.toLowerCase().includes(s) || r.summary.toLowerCase().includes(s))) return false;
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div>
          <p className="font-mono-note text-xs uppercase tracking-[0.2em] text-[#D4552D]">Справочник орфографии · 6–9 классы</p>
          <h1 className="mt-2 font-editorial text-4xl font-bold text-[#24201B] sm:text-6xl">Правила</h1>
          <p className="mt-3 max-w-2xl text-base text-[#5D554B]">
            Правила вшиты в код справочника, а твои собственные правила и правки сохраняются локально в браузере (localStorage).
          </p>
        </div>
        <Link href="/rules/new" className="btn btn-orange self-start px-5 py-3 text-sm">
          + Добавить своё правило
        </Link>
      </div>

      {savedIds.length > 0 && (
        <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-[#5E6B3C]">
          <Bookmark className="h-3.5 w-3.5" /> Сохранено в закладках: {savedIds.length}
        </p>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-2">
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

      <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium text-[#5D554B]">
        <label className="inline-flex cursor-pointer items-center gap-2">
          <input type="checkbox" checked={onlySaved} onChange={(e) => setOnlySaved(e.target.checked)} className="accent-[#5E6B3C]" />
          Только мои закладки ({savedIds.length})
        </label>
        <label className="inline-flex cursor-pointer items-center gap-2">
          <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} className="accent-[#5E6B3C]" />
          Добавленные пользователями (не базовый справочник)
        </label>
      </div>

      <div className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map(({ r, canEdit }) => (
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
                <Link href={`/rules/${r.slug}`} className="btn btn-orange px-4 py-1.5 text-xs">Открыть</Link>
                {savedIds.includes(r.id) && <Bookmark className="h-4 w-4 fill-[#5E6B3C] text-[#5E6B3C]" />}
              </div>
              {canEdit && (
                <div className="flex items-center">
                  <Link href={`/rules/${r.slug}/edit`} className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-[#5D554B] hover:bg-[#24201B]/6">
                    <Pencil className="h-3.5 w-3.5" /> Изм.
                  </Link>
                  <DeleteButton small label="Удал." onDelete={() => deleteRule(r.id)} />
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

export function RuleDetailView({ slug }: { slug: string }) {
  const { rules, exercises, texts, mistakes } = useStore();
  const user = useStore().user;
  const { deleteRule, savedIds } = useStore();

  const rule = rules.find((r) => r.slug === slug);
  if (!rule) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="paper-card rounded-[28px] p-8">
          <p className="font-editorial text-3xl font-bold">Правило не найдено</p>
          <p className="mt-2 text-sm text-[#5D554B]">Возможно, это локальное правило было удалено из этого браузера.</p>
          <Link href="/rules" className="btn btn-orange mt-5 px-5 py-2.5 text-xs">Вернуться к правилам</Link>
        </div>
      </div>
    );
  }

  const exList = exercises.filter((e) => e.ruleId === rule.id);
  const textList = texts.filter((t) => t.ruleId === rule.id);
  const similar = rules.filter((r) => r.topic === rule.topic && r.id !== rule.id);
  const myMistakes = mistakes.filter((m) => m.ruleId === rule.id && m.status !== "mastered");
  const editable = canEditItem(user, rule.authorId);
  const isSaved = savedIds.includes(rule.id);
  void isSaved;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <Link href="/rules" className="inline-flex items-center gap-2 text-sm font-medium text-[#5D554B] hover:text-[#D4552D]">
        <ArrowLeft className="h-4 w-4" /> Все правила справочника
      </Link>

      <div className="mt-6 flex flex-wrap items-center gap-2.5 text-xs font-semibold">
        <span className="font-mono-note rounded-full bg-[#D4552D] px-3 py-1 text-white">{rule.code}</span>
        <span className="rounded-full bg-[#5E6B3C]/15 px-3 py-1 text-[#354024]">{rule.grade} класс</span>
        <span className="rounded-full bg-[#ECE5D6] px-3 py-1 text-[#5D554B]">{rule.topic}</span>
      </div>

      <h1 className="mt-4 max-w-4xl font-editorial text-4xl font-bold leading-tight tracking-tight text-[#24201B] sm:text-6xl">
        {rule.title}
      </h1>
      <p className="mt-5 max-w-3xl font-editorial text-xl italic leading-relaxed text-[#5D554B] sm:text-2xl">{rule.summary}</p>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Link href={`/trainer?rule=${rule.slug}`} className="btn btn-orange px-6 py-3 text-sm">
          <Play className="h-4 w-4" /> Тренировать это правило
        </Link>
        <Link href={`/trainer?rule=${rule.slug}&check=1`} className="btn btn-olive px-5 py-3 text-sm">
          <CheckCircle2 className="h-4 w-4" /> Проверить себя
        </Link>
        <SaveRuleButton ruleId={rule.id} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="text-xs text-[#8A8072]">Автор: {rule.authorName || "Редакция «Буквицы»"}</span>
        {editable ? (
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/rules/${rule.slug}/edit`} className="btn btn-paper px-3.5 py-1.5 text-xs">
              <Pencil className="h-3.5 w-3.5" /> Редактировать
            </Link>
            <DeleteButton small label="Удалить правило" onDelete={() => deleteRule(rule.id)} redirectTo="/rules" />
          </div>
        ) : (
          <DuplicateButton kind="rule" id={rule.id} label="Сделать свою версию этого правила" />
        )}
      </div>

      <div className="mt-10 rounded-[32px] bg-[#5E6B3C] p-6 text-[#F6F7EF] shadow-xl sm:p-10">
        <div className="flex items-center gap-2 font-mono-note text-xs uppercase tracking-[0.2em] text-[#DCE3C8]">
          <BookOpen className="h-4 w-4" /> Правило
        </div>
        <div className="mt-4 space-y-4 text-base leading-relaxed sm:text-lg">
          {rule.body.split("\n\n").map((p, i) => (
            <p key={i}><RichText text={p} onOlive /></p>
          ))}
        </div>
      </div>

      {rule.examples.length > 0 && (
        <div className="notebook-sheet paper-card mt-8 rounded-[32px] p-6 sm:p-10 sm:pl-16">
          <h2 className="font-editorial text-3xl font-bold text-[#24201B]">Примеры с подсветкой</h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {rule.examples.map((ex, i) => (
              <div key={i} className="rounded-2xl bg-[#FBF8F1]/95 px-4 py-3.5 font-editorial text-lg text-[#24201B] shadow-sm ring-1 ring-[#24201B]/10">
                <RichText text={ex} />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-8 grid gap-6 md:grid-cols-12">
        {rule.exceptions && (
          <div className="paper-card rounded-[28px] border-l-4 border-l-[#D4552D] p-6 sm:p-7 md:col-span-7">
            <div className="flex items-center gap-2 font-semibold text-[#B33E1B]">
              <AlertTriangle className="h-5 w-5" /> Исключения и ловушки
            </div>
            <p className="mt-3 text-[15px] leading-relaxed text-[#3B352E]">{rule.exceptions}</p>
          </div>
        )}
        {rule.mnemonic && (
          <div className="relative rounded-[24px] bg-[#F6D878] p-7 shadow-lg rotate-[-1.5deg] md:col-span-5">
            <div className="washi-tape absolute -top-3 left-1/3 h-7 w-28 rotate-[-3deg] rounded-sm" />
            <p className="font-mono-note text-[11px] uppercase tracking-widest text-[#5D4A1A]">Маленький секрет памяти</p>
            <p className="mt-3 font-hand text-3xl font-semibold leading-tight text-[#2D2819]">«{rule.mnemonic}»</p>
          </div>
        )}
      </div>

      {myMistakes.length > 0 && (
        <div className="mt-8 rounded-[28px] border border-[#5E6B3C]/30 bg-[#E9ECDD] p-6">
          <p className="font-editorial text-xl font-bold text-[#2E3B1D]">Слова из работы над ошибками ({myMistakes.length})</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {myMistakes.map((m) => (
              <Link key={m.id} href={`/mistakes/${m.id}`} className="rounded-full bg-[#FBF8F1] px-3.5 py-1.5 text-sm font-semibold text-[#24201B] shadow-sm hover:text-[#D4552D]">
                {m.plainWord}
              </Link>
            ))}
          </div>
        </div>
      )}

      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-editorial text-3xl font-bold text-[#24201B]">Упражнения по этому правилу</h2>
          <Link href={`/trainer?rule=${rule.slug}`} className="text-sm font-semibold text-[#D4552D] hover:underline">
            Пройти все в тренажёре →
          </Link>
        </div>
        {exList.length > 0 ? (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {exList.map((ex) => {
              const m = getMode(ex.mode);
              return (
                <div key={ex.id} className="paper-card flex flex-col justify-between rounded-3xl p-5">
                  <div>
                    <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${m.badgeClass}`}>{m.title}</span>
                    <p className="mt-3 font-editorial text-lg font-semibold leading-snug text-[#24201B]">{ex.prompt}</p>
                  </div>
                  <Link href={`/exercises/${ex.id}`} className="btn btn-paper mt-4 self-start px-4 py-2 text-xs">Открыть задание →</Link>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-4 text-sm text-[#5D554B]">
            К этому правилу пока нет упражнений —{" "}
            <Link href="/exercises/new" className="font-semibold text-[#D4552D] hover:underline">создай своё упражнение</Link>!
          </p>
        )}
      </section>

      {textList.length > 0 && (
        <section className="mt-12">
          <h2 className="flex items-center gap-2 font-editorial text-3xl font-bold text-[#24201B]">
            <FileText className="h-6 w-6 text-[#5E6B3C]" /> Тексты и диктанты
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {textList.map((t) => (
              <Link key={t.id} href={`/texts/${t.id}`} className="paper-card rounded-2xl px-5 py-4 hover:border-[#5E6B3C]">
                <p className="font-editorial text-lg font-bold text-[#24201B]">«{t.title}»</p>
                <p className="text-xs text-[#5D554B]">{t.grade} класс · Написать диктант →</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {similar.length > 0 && (
        <section className="mt-12 border-t border-[#24201B]/10 pt-8">
          <h3 className="font-editorial text-2xl font-bold">Ещё правила рубрики «{rule.topic}»</h3>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {similar.map((s) => (
              <Link key={s.id} href={`/rules/${s.slug}`} className="rounded-full border border-[#24201B]/15 bg-[#FBF8F1] px-4 py-2 text-xs font-semibold text-[#24201B] hover:border-[#D4552D] hover:text-[#D4552D]">
                {s.grade} кл. · {s.title}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export function NewRuleView() {
  return (
    <RequireAuth nextPath="/rules/new">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <RuleForm />
      </div>
    </RequireAuth>
  );
}

export function EditRuleView({ slug }: { slug: string }) {
  const { rules, user } = useStore();
  const rule = rules.find((r) => r.slug === slug);

  if (!rule) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="paper-card rounded-[28px] p-8">
          <p className="font-editorial text-3xl font-bold">Правило не найдено</p>
          <Link href="/rules" className="btn btn-orange mt-5 px-5 py-2.5 text-xs">К списку правил</Link>
        </div>
      </div>
    );
  }

  if (!canEditItem(user, rule.authorId)) {
    return (
      <RequireAuth nextPath={`/rules/${slug}/edit`}>
        <div className="mx-auto max-w-2xl px-4 py-16 text-center">
          <div className="paper-card rounded-[32px] p-8">
            <h1 className="font-editorial text-3xl font-bold">Это правило из встроенного справочника</h1>
            <p className="mt-4 text-[#5D554B]">
              Базовые правила вшиты в код — их не изменит одиночное редактирование навсегда, но ты можешь сделать свою локальную копию, изменить её или удалить. А учитель может править и сами базовые (сохранится локально в браузере)!
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <DuplicateButton kind="rule" id={rule.id} editAfter label="Сделать мою версию" />
              <Link href={`/rules/${rule.slug}`} className="btn btn-paper px-5 py-2.5 text-sm">К правилу</Link>
            </div>
          </div>
        </div>
      </RequireAuth>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <RuleForm
        initial={{
          id: rule.id,
          slug: rule.slug,
          title: rule.title,
          topic: rule.topic,
          grade: rule.grade,
          summary: rule.summary,
          body: rule.body,
          examples: rule.examples || [],
          exceptions: rule.exceptions,
          mnemonic: rule.mnemonic,
        }}
      />
    </div>
  );
}
