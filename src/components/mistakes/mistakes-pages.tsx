"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, RotateCcw, Pencil, Search, Keyboard, BookOpen, ArrowLeft, Check, X, ArrowRight, Trophy, Sparkles } from "lucide-react";
import { useStore, type NewMistakeInput } from "@/lib/store";
import { MISTAKE_STATUS, parseHighlight } from "@/data/taxonomy";
import { DeleteButton } from "@/components/delete-button";

const SOURCE_LABEL: Record<string, string> = {
  exercise: "Из упражнения",
  text: "Из диктанта",
  manual: "Добавлено вручную",
  daily: "Из вопроса дня",
};

export function MistakeCardForm({
  initial,
  onSaved,
}: {
  initial?: NewMistakeInput & { id: string };
  onSaved?: () => void;
}) {
  const { rules, createMistake, updateMistake } = useStore();
  const [word, setWord] = useState(initial?.word ?? "");
  const [wrongAnswer, setWrongAnswer] = useState(initial?.wrongAnswer ?? "");
  const [ruleId, setRuleId] = useState<string>(initial?.ruleId ?? "");
  const [note, setNote] = useState(initial?.note ?? "");
  const [status, setStatus] = useState(initial?.status ?? "new");
  const [error, setError] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const payload: NewMistakeInput = { word, wrongAnswer, ruleId: ruleId || null, note, status };
    const res = initial ? updateMistake(initial.id, payload) : createMistake(payload);
    if (!res.ok) {
      setError(res.error || "Проверь поля формы.");
      return;
    }
    if (onSaved) onSaved();
    else window.location.href = "/mistakes";
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <label htmlFor="mw-word" className="block text-sm font-semibold">Правильное слово (или написание целиком, например «не спешил»)</label>
        <input
          id="mw-word"
          type="text"
          required
          value={word}
          onChange={(e) => setWord(e.target.value)}
          placeholder="Например: приоткрыть"
          className="mt-1.5 w-full rounded-2xl border border-[#24201B]/20 bg-[#FBF8F1] px-4 py-3 font-editorial text-xl font-semibold focus:border-[#D4552D] focus:outline-none"
        />
        <p className="mt-1 text-xs text-[#8A8072]">Это слово будет проверяться, когда ты напишешь его по памяти.</p>
      </div>

      <div>
        <label htmlFor="mw-wrong" className="block text-sm font-semibold">Как было написано с ошибкой (необязательно)</label>
        <input
          id="mw-wrong"
          type="text"
          value={wrongAnswer}
          onChange={(e) => setWrongAnswer(e.target.value)}
          placeholder="Например: преоткрыть"
          className="mt-1.5 w-full rounded-2xl border border-[#24201B]/20 bg-[#FBF8F1] px-4 py-3 text-base text-[#B33E1B]"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="mw-rule" className="block text-sm font-semibold">Связать с правилом</label>
          <select
            id="mw-rule"
            value={ruleId}
            onChange={(e) => setRuleId(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#24201B]/20 bg-[#FBF8F1] px-3 py-3 text-xs"
          >
            <option value="">Без выбора правила</option>
            {rules.map((r) => (
              <option key={r.id} value={r.id}>{r.grade} кл. · {r.title}</option>
            ))}
          </select>
        </div>
        {initial && (
          <div>
            <label htmlFor="mw-status" className="block text-sm font-semibold">Статус в тетради</label>
            <select
              id="mw-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#24201B]/20 bg-[#FBF8F1] px-3 py-3 text-xs"
            >
              <option value="new">Новая — надо посмотреть</option>
              <option value="learning">В работе — закрепляю</option>
              <option value="mastered">Освоено — помню</option>
            </select>
          </div>
        )}
      </div>

      <div>
        <label htmlFor="mw-note" className="block text-sm font-semibold">Моя заметка / как запомнить</label>
        <textarea
          id="mw-note"
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Проверочное слово, короткая мнемоника или памятка для себя…"
          className="mt-1.5 w-full rounded-2xl border border-[#24201B]/20 bg-[#FBF8F1] px-4 py-3 text-sm focus:border-[#D4552D] focus:outline-none"
        />
      </div>

      {error && <p role="alert" className="rounded-2xl bg-[#F9E5DA] px-4 py-3 text-sm font-medium text-[#9A3414]">{error}</p>}

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-orange px-6 py-3 text-sm">
          {initial ? "Сохранить изменения" : "Записать в тетрадь ошибок"}
        </button>
        {!onSaved && (
          <Link href="/mistakes" className="btn btn-paper px-5 py-3 text-sm">К работе над ошибками</Link>
        )}
      </div>
    </form>
  );
}

export function MistakesListView() {
  const { mistakes, rules, user, deleteMistake, quickDemo } = useStore();
  const [filter, setFilter] = useState("active");
  const [ruleFilter, setRuleFilter] = useState("");
  const [q, setQ] = useState("");

  const ruleMap = useMemo(() => new Map(rules.map((r) => [r.id, r])), [rules]);
  const ruleOptions = useMemo(() => rules.filter((r) => mistakes.some((m) => m.ruleId === r.id)), [rules, mistakes]);

  const filtered = useMemo(() => {
    return mistakes.filter((m) => {
      if (filter === "active" && m.status === "mastered") return false;
      if (["new", "learning", "mastered"].includes(filter) && m.status !== filter) return false;
      if (ruleFilter && m.ruleId !== ruleFilter) return false;
      if (q.trim()) {
        const s = q.trim().toLowerCase();
        if (!(m.plainWord.toLowerCase().includes(s) || m.wrongAnswer.toLowerCase().includes(s) || m.note.toLowerCase().includes(s))) {
          return false;
        }
      }
      return true;
    });
  }, [mistakes, filter, ruleFilter, q]);

  const newCount = mistakes.filter((i) => i.status === "new").length;
  const learnCount = mistakes.filter((i) => i.status === "learning").length;
  const masterCount = mistakes.filter((i) => i.status === "mastered").length;
  const activeCount = newCount + learnCount;

  const tabs: [string, string, number][] = [
    ["active", "Все активные", activeCount],
    ["new", "Новые", newCount],
    ["learning", "В работе", learnCount],
    ["mastered", "Освоено", masterCount],
    ["all", "Все записи", mistakes.length],
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono-note text-xs uppercase tracking-[0.2em] text-[#D4552D]">Личная словарная тетрадь · localStorage</p>
          <h1 className="mt-2 font-editorial text-4xl font-bold text-[#24201B] sm:text-6xl">Работа над ошибками</h1>
          <p className="mt-3 max-w-2xl text-base text-[#5D554B]">
            Сюда автоматически попадают слова из ошибок в упражнениях, вопросе дня и диктантах. Всё хранится в вашем браузере — можно добавлять слова вручную, редактировать и удалять карточки.
          </p>
        </div>
        {!user && (
          <button
            type="button"
            onClick={() => quickDemo("student")}
            className="btn btn-paper px-4 py-2 text-xs"
            title="Войти в локальный демо-профиль с готовыми ошибками"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#D4552D]" /> Показать демо-тетрадь ученика
          </button>
        )}
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button type="button" onClick={() => setFilter("active")} className={`paper-card rounded-3xl p-4 text-left ${filter === "active" ? "ring-2 ring-[#D4552D]" : ""}`}>
          <p className="font-editorial text-4xl font-bold text-[#D4552D]">{activeCount}</p>
          <p className="mt-1 text-xs font-semibold text-[#5D554B]">Ждут повторения</p>
        </button>
        <button type="button" onClick={() => setFilter("learning")} className={`paper-card rounded-3xl p-4 text-left ${filter === "learning" ? "ring-2 ring-[#D5A13A]" : ""}`}>
          <p className="font-editorial text-4xl font-bold text-[#B3831F]">{learnCount}</p>
          <p className="mt-1 text-xs font-semibold text-[#5D554B]">Уже в работе</p>
        </button>
        <button type="button" onClick={() => setFilter("mastered")} className={`paper-card rounded-3xl p-4 text-left ${filter === "mastered" ? "ring-2 ring-[#5E6B3C]" : ""}`}>
          <p className="font-editorial text-4xl font-bold text-[#5E6B3C]">{masterCount}</p>
          <p className="mt-1 text-xs font-semibold text-[#5D554B]">Освоено слов</p>
        </button>
        <Link href="/mistakes/new" className="paper-card flex flex-col items-start justify-center rounded-3xl border-dashed border-2 border-[#D4552D]/40 p-4 text-left hover:border-[#D4552D]">
          <Plus className="h-6 w-6 text-[#D4552D]" />
          <p className="mt-1 text-xs font-semibold text-[#24201B]">Добавить своё слово</p>
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link href="/mistakes/review" className="btn btn-orange px-5 py-3 text-sm">
          <Keyboard className="h-4 w-4" /> Повторить слова вводом
        </Link>
        <Link href="/trainer?mistakes=1" className="btn btn-olive px-5 py-3 text-sm">
          <RotateCcw className="h-4 w-4" /> Упражнения по ошибкам
        </Link>
        <Link href="/mistakes/new" className="btn btn-paper px-5 py-3 text-sm">
          <Plus className="h-4 w-4" /> Новая карточка
        </Link>
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-2">
        {tabs.map(([key, label, n]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-full px-3.5 py-2 text-xs font-semibold transition-all ${filter === key ? "bg-[#24201B] text-[#FBF8F1]" : "bg-[#FBF8F1] text-[#5D554B] ring-1 ring-[#24201B]/12"}`}
          >
            {label} ({n})
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <select value={ruleFilter} onChange={(e) => setRuleFilter(e.target.value)} aria-label="Фильтр по правилу" className="max-w-full rounded-xl border border-[#24201B]/15 bg-[#FBF8F1] px-3 py-2 text-xs sm:max-w-sm">
          <option value="">Все правила</option>
          {ruleOptions.map((r) => (
            <option key={r.id} value={r.id}>{r.title}</option>
          ))}
        </select>
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8072]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Найти слово…" className="w-full rounded-xl border border-[#24201B]/15 bg-[#FBF8F1] py-2 pl-8 pr-3 text-xs focus:border-[#D4552D] focus:outline-none" />
        </div>
      </div>

      <p className="mt-5 text-xs text-[#8A8072]">
        Чтобы слово получило статус «Освоено», напиши его правильно 2 раза подряд при проверке вводом. Данные сохраняются в localStorage (ключ bukvitsa_local_store_v1).
      </p>

      {filtered.length > 0 ? (
        <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((m) => {
            const st = MISTAKE_STATUS[m.status] || MISTAKE_STATUS.new;
            const r = m.ruleId ? ruleMap.get(m.ruleId) : undefined;
            return (
              <article key={m.id} className="paper-card paper-card-hover flex flex-col rounded-[26px] p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${st.className}`}>{st.label}</span>
                  <span className="text-[11px] text-[#8A8072]">{SOURCE_LABEL[m.source] || "Тетрадь"}</span>
                </div>

                <Link href={`/mistakes/${m.id}`} className="mt-4 font-editorial text-3xl font-bold leading-tight text-[#24201B] hover:text-[#D4552D]">
                  {parseHighlight(m.word).map((p, i) =>
                    p.hi ? (
                      <span key={i} className="text-[#D4552D] underline decoration-wavy underline-offset-4">{p.text}</span>
                    ) : (
                      <span key={i}>{p.text}</span>
                    )
                  )}
                </Link>

                {m.wrongAnswer && (
                  <p className="mt-2 text-sm text-[#5D554B]">
                    Ты писал: <span className="font-semibold text-[#B33E1B] line-through">{m.wrongAnswer}</span>
                  </p>
                )}

                {m.note && <p className="mt-3 flex-1 font-hand text-xl leading-snug text-[#5E6B3C]">«{m.note}»</p>}

                {r && (
                  <Link href={`/rules/${r.slug}`} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#5E6B3C] hover:underline">
                    <BookOpen className="h-3.5 w-3.5" /> {r.title}
                  </Link>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-between gap-1 border-t border-[#24201B]/10 pt-4">
                  <Link href={`/mistakes/${m.id}`} className="btn btn-orange px-3.5 py-1.5 text-xs">Проверить себя</Link>
                  <div className="flex items-center">
                    <Link href={`/mistakes/${m.id}?edit=1`} className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-[#5D554B] hover:bg-[#24201B]/6">
                      <Pencil className="h-3 w-3" /> Изм.
                    </Link>
                    <DeleteButton small label="Удал." onDelete={() => deleteMistake(m.id)} />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="paper-card mt-6 rounded-[28px] p-10 text-center">
          <p className="font-editorial text-2xl font-bold text-[#24201B]">
            {mistakes.length === 0 ? "В этой тетради пока ни одной ошибки!" : "По этому фильтру записей нет"}
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#5D554B]">
            {mistakes.length === 0
              ? "Пройди упражнения или напиши диктант — ошибки сами запишутся сюда в localStorage. Можно и добавить слово вручную."
              : "Попробуй другой статус или сбрось поиск."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link href="/trainer" className="btn btn-orange px-5 py-2.5 text-xs">К тренировкам</Link>
            <Link href="/mistakes/new" className="btn btn-paper px-5 py-2.5 text-xs">Добавить вручную</Link>
          </div>
        </div>
      )}
    </div>
  );
}

export function NewMistakeView() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="notebook-sheet paper-card rounded-[30px] p-6 sm:p-10 sm:pl-16">
        <p className="font-mono-note text-xs uppercase tracking-widest text-[#D4552D]">Новая карточка · localStorage</p>
        <h1 className="mt-2 font-editorial text-3xl font-bold sm:text-4xl">Добавить слово вручную</h1>
        <p className="mt-3 text-sm text-[#5D554B]">Карточка сразу сохранится в localStorage вашего браузера.</p>
        <div className="mt-7">
          <MistakeCardForm />
        </div>
      </div>
    </div>
  );
}

export function MistakeDetailView({ id, initialEdit }: { id: string; initialEdit: boolean }) {
  const { mistakes, rules, deleteMistake, practiceMistake } = useStore();
  const m = mistakes.find((x) => x.id === id);
  const r = m?.ruleId ? rules.find((r) => r.id === m.ruleId) : undefined;

  const [editing, setEditing] = useState(initialEdit);
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<{ isCorrect: boolean; plainWord: string; streak: number } | null>(null);

  if (!m) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="paper-card rounded-[28px] p-8">
          <p className="font-editorial text-3xl font-bold">Запись не найдена</p>
          <Link href="/mistakes" className="btn btn-orange mt-5 px-5 py-2.5 text-xs">К работе над ошибками</Link>
        </div>
      </div>
    );
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!typed.trim() || !m) return;
    const res = practiceMistake(m.id, typed);
    if (res.ok) {
      setResult({ isCorrect: Boolean(res.isCorrect), plainWord: res.plainWord || m.plainWord, streak: res.correctStreak || 0 });
    }
  }

  const st = MISTAKE_STATUS[m.status] || MISTAKE_STATUS.new;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/mistakes" className="inline-flex items-center gap-2 text-sm font-medium text-[#5D554B] hover:text-[#D4552D]">
          <ArrowLeft className="h-4 w-4" /> Работа над ошибками
        </Link>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setEditing((v) => !v)} className="btn btn-paper px-4 py-2 text-xs">
            <Pencil className="h-3.5 w-3.5" /> {editing ? "Закрыть редактирование" : "Изменить карточку"}
          </button>
          <DeleteButton small label="Удалить" onDelete={() => deleteMistake(m.id)} redirectTo="/mistakes" />
        </div>
      </div>

      {editing ? (
        <div className="paper-card mt-8 rounded-[30px] p-6 sm:p-9">
          <h1 className="font-editorial text-3xl font-bold">Редактировать запись в тетради</h1>
          <p className="mt-2 text-sm text-[#5D554B]">Изменения сразу сохраняются в localStorage.</p>
          <div className="mt-7">
            <MistakeCardForm
              initial={{
                id: m.id,
                word: m.word,
                wrongAnswer: m.wrongAnswer,
                ruleId: m.ruleId,
                note: m.note,
                status: m.status,
              }}
              onSaved={() => setEditing(false)}
            />
          </div>
        </div>
      ) : (
        <div className="mt-8 grid items-start gap-7 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="notebook-sheet paper-card rounded-[30px] p-6 sm:p-10 sm:pl-16">
              <p className="font-mono-note text-xs uppercase tracking-widest text-[#D4552D]">Напиши слово по памяти</p>
              <h1 className="mt-3 font-editorial text-3xl font-bold text-[#24201B] sm:text-4xl">Вспомни и введи правильно</h1>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <span className="rounded-2xl border-2 border-dashed border-[#D4552D]/45 bg-[#FBF8F1] px-5 py-3 font-editorial text-2xl font-bold tracking-widest text-[#C4BBA9]">
                  {Array.from(m.plainWord).map((c) => (c === " " ? "   " : "□")).join("")}
                </span>
                <span className="text-xs text-[#8A8072]">Букв (и пробелов): {m.plainWord.length}</span>
              </div>

              <div className="mt-6 space-y-3 rounded-2xl bg-[#FBF8F1] p-5 text-sm leading-relaxed text-[#24201B] shadow-inner">
                {m.promptSnapshot && <p className="font-editorial text-base">{m.promptSnapshot}</p>}
                {m.note && <p className="font-hand text-2xl text-[#5E6B3C]">Моя памятка: «{m.note}»</p>}
                {r && (
                  <p className="text-xs text-[#5D554B]">
                    <span className="font-semibold">Правило: </span>
                    <Link href={`/rules/${r.slug}`} className="font-semibold text-[#D4552D] hover:underline">{r.title}</Link>
                    {" — "}{r.summary}
                  </p>
                )}
              </div>

              <form onSubmit={submit} className="mt-7">
                <label htmlFor="practice-input" className="block text-sm font-semibold">Впиши правильное слово целиком:</label>
                <input
                  id="practice-input"
                  type="text"
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="Пиши здесь…"
                  className="mt-2 w-full rounded-2xl border-2 border-[#24201B]/20 bg-white px-5 py-4 font-editorial text-2xl font-semibold text-[#24201B] focus:border-[#D4552D] focus:outline-none"
                />
                <div className="mt-4 flex flex-wrap gap-3">
                  <button type="submit" disabled={!typed.trim()} className="btn btn-orange px-6 py-3 text-sm">Проверить</button>
                  {result && (
                    <button type="button" onClick={() => { setResult(null); setTyped(""); }} className="btn btn-paper px-5 py-3 text-sm">
                      Написать ещё раз
                    </button>
                  )}
                </div>
              </form>

              {result && (
                <div className={`mt-6 rounded-2xl p-5 ${result.isCorrect ? "bg-[#E9ECDD] text-[#2F3B1D]" : "bg-[#F9E5DA] text-[#7A2B12]"}`}>
                  <p className="flex items-center gap-2 font-editorial text-2xl font-bold">
                    {result.isCorrect ? <Check className="h-6 w-6" /> : <X className="h-6 w-6" />}
                    {result.isCorrect ? "Верно! Слово закрепляется." : "Пока нет — сверь и перепиши"}
                  </p>
                  {!result.isCorrect && (
                    <p className="mt-2 text-lg">
                      Правильное написание: <strong className="font-editorial text-2xl text-[#46522A]">{result.plainWord}</strong>
                    </p>
                  )}
                  {result.isCorrect && (
                    <p className="mt-2 text-xs font-semibold">
                      Серия верных подряд: {result.streak} {result.streak >= 2 ? "— это уже статус «Освоено»!" : "— ещё 1 верный ввод до «Освоено»!"}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          <aside className="lg:col-span-4">
            <div className="paper-card rounded-[26px] p-6">
              <p className="font-mono-note text-xs uppercase tracking-widest text-[#8A8072]">О этой записи</p>
              <p className="mt-3 font-editorial text-2xl font-bold text-[#24201B]">
                {parseHighlight(m.word).map((p, i) => (p.hi ? <span key={i} className="text-[#D4552D]">{p.text}</span> : <span key={i}>{p.text}</span>))}
              </p>
              <dl className="mt-5 space-y-2.5 text-sm">
                <div className="flex justify-between"><dt className="text-[#5D554B]">Статус:</dt><dd><span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${st.className}`}>{st.label}</span></dd></div>
                <div className="flex justify-between"><dt className="text-[#5D554B]">Раз ошибался:</dt><dd className="font-semibold">{m.errorCount}</dd></div>
                <div className="flex justify-between"><dt className="text-[#5D554B]">Верно подряд:</dt><dd className="font-semibold text-[#46522A]">{m.correctStreak}</dd></div>
              </dl>
              <Link href="/mistakes/review" className="btn btn-paper mt-6 w-full px-4 py-2.5 text-xs">Все слова подряд →</Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

export function MistakesReviewView() {
  const { mistakes, rules, practiceMistake } = useStore();
  const [queue] = useState(() =>
    [...mistakes].filter((m) => m.status !== "mastered").sort((a, b) => a.nextReviewAt.localeCompare(b.nextReviewAt)).slice(0, 20)
  );
  const [idx, setIdx] = useState(0);
  const [typed, setTyped] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; word: string; status?: string } | null>(null);
  const [results, setResults] = useState<boolean[]>([]);

  if (!queue.length) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="paper-card rounded-[28px] p-8">
          <Trophy className="mx-auto h-12 w-12 text-[#5E6B3C]" />
          <h2 className="mt-4 font-editorial text-3xl font-bold">Все слова уже освоены!</h2>
          <p className="mt-2 text-sm text-[#5D554B]">Нет активных слов для повторения.</p>
          <Link href="/mistakes" className="btn btn-orange mt-5 px-5 py-2.5 text-xs">К тетради ошибок</Link>
        </div>
      </div>
    );
  }

  if (idx >= queue.length) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="paper-card rounded-[28px] p-8">
          <Trophy className="mx-auto h-12 w-12 text-[#5E6B3C]" />
          <h2 className="mt-4 font-editorial text-3xl font-bold">Повторение завершено!</h2>
          <p className="mt-2 text-sm text-[#5D554B]">
            Верно с первого раза: {results.filter(Boolean).length} из {queue.length}.
          </p>
          <Link href="/mistakes" className="btn btn-orange mt-5 px-5 py-2.5 text-xs">В тетрадь ошибок</Link>
        </div>
      </div>
    );
  }

  const cur = queue[idx];

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!typed.trim() || feedback) return;
    const res = practiceMistake(cur.id, typed);
    const ok = Boolean(res.ok && res.isCorrect);
    setFeedback({ ok, word: res.plainWord || cur.plainWord, status: res.status });
    setResults((prev) => [...prev, ok]);
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-3 flex items-center justify-between text-xs font-semibold text-[#5D554B]">
        <span>Слово {idx + 1} из {queue.length}</span>
        <Link href="/mistakes" className="hover:text-[#D4552D]">Выйти к тетради</Link>
      </div>
      <div className="notebook-sheet paper-card rounded-[30px] p-6 sm:p-10 sm:pl-16">
        <h1 className="font-editorial text-3xl font-bold">Письменное повторение</h1>
        <div className="mt-5 space-y-2 rounded-2xl bg-[#FBF8F1] p-4 text-sm shadow-inner">
          {cur.promptSnapshot && <p className="font-editorial text-lg">{cur.promptSnapshot}</p>}
          {cur.note && <p className="font-hand text-2xl text-[#5E6B3C]">{cur.note}</p>}
        </div>
        <form onSubmit={submit} className="mt-6">
          <input
            type="text"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoFocus
            autoComplete="off"
            spellCheck={false}
            disabled={Boolean(feedback)}
            placeholder="Напиши правильное слово…"
            className="w-full rounded-2xl border-2 border-[#24201B]/20 bg-white px-5 py-4 text-center font-editorial text-3xl font-bold focus:border-[#D4552D] focus:outline-none"
          />
          {!feedback && (
            <button type="submit" disabled={!typed.trim()} className="btn btn-orange mx-auto mt-4 flex px-6 py-3 text-sm">Проверить</button>
          )}
        </form>
        {feedback && (
          <div className={`mt-6 rounded-2xl p-5 text-center ${feedback.ok ? "bg-[#E9ECDD]" : "bg-[#F9E5DA]"}`}>
            <p className="font-editorial text-xl font-bold">
              {feedback.ok ? "Верно!" : `Правильно: ${feedback.word}`}
            </p>
            <button
              type="button"
              onClick={() => { setFeedback(null); setTyped(""); setIdx((i) => i + 1); }}
              className="btn btn-olive mt-4 px-6 py-2.5 text-xs"
            >
              Следующее слово <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
