"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, RotateCcw, Pencil, Search, Keyboard, Sparkles, BookOpen } from "lucide-react";
import { MISTAKE_STATUS, parseHighlight } from "@/data/taxonomy";
import { DeleteButton } from "@/components/delete-button";
import { deleteMistakeAction } from "@/lib/actions/practice";
import { quickDemoAction } from "@/lib/actions/auth";

export type MistakeItem = {
  id: number;
  word: string;
  plainWord: string;
  wrongAnswer: string;
  correctAnswer: string;
  promptSnapshot: string;
  note: string;
  status: string;
  source: string;
  errorCount: number;
  correctStreak: number;
  ruleId: number | null;
  ruleTitle: string | null;
  ruleSlug: string | null;
};

const SOURCE_LABEL: Record<string, string> = {
  exercise: "Из упражнения",
  text: "Из диктанта",
  manual: "Добавлено вручную",
  daily: "Из вопроса дня",
};

export function GuestMistakesInvite({ nextPath = "/mistakes" }: { nextPath?: string }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function demo() {
    startTransition(async () => {
      const res = await quickDemoAction("student");
      if (res.ok) {
        router.push(nextPath);
        router.refresh();
      }
    });
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-20">
      <div className="grid items-center gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="font-mono-note text-xs uppercase tracking-[0.2em] text-[#D4552D]">Работа над ошибками</p>
          <h1 className="mt-3 font-editorial text-4xl font-bold leading-tight text-[#24201B] sm:text-6xl">
            Тетрадь, в которой ошибки учат, а не стыдят
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#5D554B]">
            Каждое слово, в котором ты ошибся в упражнении или диктанте, бережно записывается в твою личную «Работу над ошибками». Здесь можно видеть своё написание рядом с правильным, читать правило, писать личные заметки, редактировать и удалять карточки и повторять слова вводом с клавиатуры.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button type="button" disabled={pending} onClick={demo} className="btn btn-orange px-6 py-3.5 text-sm">
              <Sparkles className="h-4 w-4" /> {pending ? "Открываем тетрадь…" : "Посмотреть на демо-ученике"}
            </button>
            <Link href={`/login?next=${encodeURIComponent(nextPath)}`} className="btn btn-paper px-6 py-3.5 text-sm">
              Войти или создать аккаунт
            </Link>
          </div>
          <p className="mt-3 text-xs text-[#8A8072]">
            В демо-аккаунте уже лежат 11 настоящих школьных слов разных статусов и история решений за 2 недели.
          </p>
        </div>

        <div className="lg:col-span-5">
          <div className="notebook-sheet paper-card rounded-[28px] p-6 pl-14 rotate-[-2deg]">
            <p className="font-mono-note text-[10px] uppercase tracking-widest text-[#8A8072]">Пример карточки в тетради</p>
            <p className="mt-3 font-editorial text-4xl font-bold text-[#24201B]">
              при<span className="rounded bg-[#D4552D]/15 px-1 text-[#B33E1B]">о</span>ткрыть → нет! при…
            </p>
            <p className="mt-3 text-sm text-[#5D554B]">
              Правильно: <span className="font-semibold text-[#46522A]">приоткрыть</span>
            </p>
            <p className="text-sm text-[#5D554B]">
              Ты написал: <span className="text-[#B33E1B] line-through">преоткрыть</span>
            </p>
            <p className="mt-4 font-hand text-2xl text-[#5E6B3C]">Открыть немного — значит ПРИ-!</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MistakesBoard({
  items,
  userName,
}: {
  items: MistakeItem[];
  userName: string;
}) {
  const [filter, setFilter] = useState<string>("active"); // 'active' | 'new' | 'learning' | 'mastered' | 'all'
  const [ruleFilter, setRuleFilter] = useState<string>("");
  const [q, setQ] = useState("");

  const ruleOptions = useMemo(() => {
    const m = new Map<string, string>();
    items.forEach((it) => {
      if (it.ruleSlug && it.ruleTitle) m.set(it.ruleSlug, it.ruleTitle);
    });
    return [...m.entries()];
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((it) => {
      if (filter === "active" && it.status === "mastered") return false;
      if (["new", "learning", "mastered"].includes(filter) && it.status !== filter) return false;
      if (ruleFilter && it.ruleSlug !== ruleFilter) return false;
      if (q.trim()) {
        const s = q.trim().toLowerCase();
        if (!(it.plainWord.toLowerCase().includes(s) || it.wrongAnswer.toLowerCase().includes(s) || it.note.toLowerCase().includes(s))) {
          return false;
        }
      }
      return true;
    });
  }, [items, filter, ruleFilter, q]);

  const newCount = items.filter((i) => i.status === "new").length;
  const learnCount = items.filter((i) => i.status === "learning").length;
  const masterCount = items.filter((i) => i.status === "mastered").length;
  const activeCount = newCount + learnCount;

  const tabs: [string, string, number][] = [
    ["active", "Все активные", activeCount],
    ["new", "Новые", newCount],
    ["learning", "В работе", learnCount],
    ["mastered", "Освоено", masterCount],
    ["all", "Все записи", items.length],
  ];

  return (
    <div>
      {/* Stats cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => setFilter("active")}
          className={`paper-card rounded-3xl p-4 text-left transition-all ${filter === "active" ? "ring-2 ring-[#D4552D]" : ""}`}
        >
          <p className="font-editorial text-4xl font-bold text-[#D4552D]">{activeCount}</p>
          <p className="mt-1 text-xs font-semibold text-[#5D554B]">Ждут повторения</p>
        </button>
        <button
          type="button"
          onClick={() => setFilter("learning")}
          className={`paper-card rounded-3xl p-4 text-left transition-all ${filter === "learning" ? "ring-2 ring-[#D5A13A]" : ""}`}
        >
          <p className="font-editorial text-4xl font-bold text-[#B3831F]">{learnCount}</p>
          <p className="mt-1 text-xs font-semibold text-[#5D554B]">Уже в работе</p>
        </button>
        <button
          type="button"
          onClick={() => setFilter("mastered")}
          className={`paper-card rounded-3xl p-4 text-left transition-all ${filter === "mastered" ? "ring-2 ring-[#5E6B3C]" : ""}`}
        >
          <p className="font-editorial text-4xl font-bold text-[#5E6B3C]">{masterCount}</p>
          <p className="mt-1 text-xs font-semibold text-[#5D554B]">Освоено слов</p>
        </button>
        <Link href="/mistakes/new" className="paper-card flex flex-col items-start justify-center rounded-3xl border-dashed border-2 border-[#D4552D]/40 p-4 text-left hover:border-[#D4552D]">
          <Plus className="h-6 w-6 text-[#D4552D]" />
          <p className="mt-1 text-xs font-semibold text-[#24201B]">Добавить своё слово</p>
        </Link>
      </div>

      {/* Actions bar */}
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

      {/* Filters */}
      <div className="mt-7 flex flex-wrap items-center gap-2">
        {tabs.map(([key, label, n]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-full px-3.5 py-2 text-xs font-semibold transition-all ${
              filter === key ? "bg-[#24201B] text-[#FBF8F1]" : "bg-[#FBF8F1] text-[#5D554B] ring-1 ring-[#24201B]/12"
            }`}
          >
            {label} ({n})
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <select
          value={ruleFilter}
          onChange={(e) => setRuleFilter(e.target.value)}
          aria-label="Фильтр по правилу"
          className="max-w-full rounded-xl border border-[#24201B]/15 bg-[#FBF8F1] px-3 py-2 text-xs text-[#24201B] sm:max-w-sm"
        >
          <option value="">Все правила</option>
          {ruleOptions.map(([slug, title]) => (
            <option key={slug} value={slug}>{title}</option>
          ))}
        </select>
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8072]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Найти слово…"
            className="w-full rounded-xl border border-[#24201B]/15 bg-[#FBF8F1] py-2 pl-8 pr-3 text-xs focus:border-[#D4552D] focus:outline-none"
          />
        </div>
      </div>

      <p className="mt-5 text-xs text-[#8A8072]">
        {userName} · Чтобы слово получило статус «Освоено», нужно написать его правильно 2 раза подряд при проверке вводом.
      </p>

      {/* Cards */}
      {filtered.length > 0 ? (
        <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((m) => {
            const st = MISTAKE_STATUS[m.status] || MISTAKE_STATUS.new;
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

                {m.ruleTitle && m.ruleSlug && (
                  <Link href={`/rules/${m.ruleSlug}`} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#5E6B3C] hover:underline">
                    <BookOpen className="h-3.5 w-3.5" /> {m.ruleTitle}
                  </Link>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-between gap-1 border-t border-[#24201B]/10 pt-4">
                  <Link href={`/mistakes/${m.id}`} className="btn btn-orange px-3.5 py-1.5 text-xs">
                    Проверить себя
                  </Link>
                  <div className="flex items-center">
                    <Link
                      href={`/mistakes/${m.id}?edit=1`}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-[#5D554B] hover:bg-[#24201B]/6"
                    >
                      <Pencil className="h-3 w-3" /> Изм.
                    </Link>
                    <DeleteButton small label="Удал." action={deleteMistakeAction.bind(null, m.id)} />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="paper-card mt-6 rounded-[28px] p-10 text-center">
          <p className="font-editorial text-2xl font-bold text-[#24201B]">
            {items.length === 0 ? "В твоей тетради пока ни одной ошибки!" : "По этому фильтру записей нет"}
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#5D554B]">
            {items.length === 0
              ? "Пройди упражнения или напиши текст-диктант — если что-то напишешь неверно, мы аккуратно сохраним слово сюда. А своё сложное слово можно внести вручную."
              : "Попробуй выбрать другой статус или сбросить поиск."}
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
