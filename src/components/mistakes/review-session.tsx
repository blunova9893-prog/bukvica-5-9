"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Check, X, ArrowRight, BookOpen, Trophy } from "lucide-react";
import { practiceMistakeAction } from "@/lib/actions/practice";

export type ReviewItem = {
  id: number;
  word: string;
  plainWord: string;
  wrongAnswer: string;
  promptSnapshot: string;
  note: string;
  ruleTitle: string | null;
  ruleSlug: string | null;
  ruleSummary: string | null;
};

export function ReviewSession({ items }: { items: ReviewItem[] }) {
  const [queue, setQueue] = useState<ReviewItem[]>(items);
  const [idx, setIdx] = useState(0);
  const [typed, setTyped] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; word: string; status?: string } | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [pending, startTransition] = useTransition();

  if (!items.length) {
    return (
      <div className="paper-card mx-auto max-w-2xl rounded-[30px] p-10 text-center">
        <Trophy className="mx-auto h-12 w-12 text-[#5E6B3C]" />
        <h2 className="mt-4 font-editorial text-3xl font-bold">Все слова в тетради освоены!</h2>
        <p className="mt-2 text-sm text-[#5D554B]">Ни одного активного слова на повторении — прекрасная работа.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/mistakes" className="btn btn-paper px-5 py-2.5 text-xs">К списку карточек</Link>
          <Link href="/trainer" className="btn btn-orange px-5 py-2.5 text-xs">Новые упражнения</Link>
        </div>
      </div>
    );
  }

  const done = idx >= queue.length;
  const correctSoFar = results.filter(Boolean).length;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const cur = queue[idx];
    if (!cur || feedback || !typed.trim()) return;
    startTransition(async () => {
      const res = await practiceMistakeAction(cur.id, typed);
      const ok = Boolean(res.ok && res.isCorrect);
      setFeedback({ ok, word: res.plainWord || cur.plainWord, status: res.status });
      setResults((prev) => [...prev, ok]);
    });
  }

  function next() {
    setFeedback(null);
    setTyped("");
    setRevealed(false);
    setIdx((i) => i + 1);
  }

  function restart() {
    setQueue(items);
    setIdx(0);
    setTyped("");
    setFeedback(null);
    setResults([]);
    setRevealed(false);
  }

  if (done) {
    return (
      <div className="notebook-sheet paper-card mx-auto max-w-2xl rounded-[30px] p-8 text-center sm:p-10 sm:pl-16">
        <Trophy className="mx-auto h-14 w-14 text-[#5E6B3C]" />
        <h2 className="mt-4 font-editorial text-4xl font-bold">Повторение закончено!</h2>
        <p className="mt-2 text-[#5D554B]">
          Слов написано верно с первой попытки: <strong>{correctSoFar}</strong> из <strong>{queue.length}</strong>.
        </p>
        <p className="mt-2 text-xs text-[#8A8072]">
          Слова, которые написаны верно 2 раза подряд в разных повторениях, уже отмечены как «Освоено».
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={restart} className="btn btn-orange px-5 py-2.5 text-xs">Пройти ещё раз</button>
          <Link href="/mistakes" className="btn btn-paper px-5 py-2.5 text-xs">В тетрадь ошибок</Link>
          <Link href="/progress" className="btn btn-olive px-5 py-2.5 text-xs">Смотреть прогресс</Link>
        </div>
      </div>
    );
  }

  const cur = queue[idx];

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-3 flex items-center justify-between text-xs font-semibold text-[#5D554B]">
        <span>Слово {idx + 1} из {queue.length}</span>
        <span>Верно с первого раза: {correctSoFar}</span>
      </div>
      <div className="mb-6 h-2.5 w-full overflow-hidden rounded-full bg-[#ECE5D6]">
        <div className="h-full rounded-full bg-[#D4552D] transition-all" style={{ width: `${(idx / queue.length) * 100}%` }} />
      </div>

      <div className="notebook-sheet paper-card rounded-[30px] p-6 sm:p-10 sm:pl-16">
        <p className="font-mono-note text-xs uppercase tracking-widest text-[#D4552D]">Письменное повторение</p>

        <div className="mt-5 space-y-2 rounded-2xl bg-[#FBF8F1] p-4 text-sm text-[#24201B] shadow-inner">
          {cur.promptSnapshot && <p className="font-editorial text-lg">{cur.promptSnapshot}</p>}

          {cur.note && <p className="font-hand text-2xl text-[#5E6B3C]">{cur.note}</p>}
          {cur.ruleTitle && (
            <p className="text-xs text-[#5D554B]">
              Правило: <span className="font-semibold text-[#46522A]">{cur.ruleTitle}</span>
              {cur.ruleSummary ? ` — ${cur.ruleSummary}` : ""}
            </p>
          )}
        </div>

        {revealed ? (
          <div className="mt-5 rounded-2xl bg-[#FBF2DA] px-4 py-3 text-center font-editorial text-3xl font-bold text-[#5D3E06]">
            {cur.plainWord}
          </div>
        ) : (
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
              className="w-full rounded-2xl border-2 border-[#24201B]/20 bg-white px-5 py-4 text-center font-editorial text-3xl font-bold text-[#24201B] focus:border-[#D4552D] focus:outline-none"
            />
            {!feedback && (
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                <button type="submit" disabled={pending || !typed.trim()} className="btn btn-orange px-6 py-3 text-sm">
                  Проверить
                </button>
                <button type="button" onClick={() => setRevealed(true)} className="btn btn-paper px-4 py-3 text-xs">
                  Показать слово (подсмотреть)
                </button>
              </div>
            )}
          </form>
        )}

        {feedback && (
          <div className={`mt-6 rounded-2xl p-5 text-center ${feedback.ok ? "bg-[#E9ECDD]" : "bg-[#F9E5DA]"}`}>
            <p className={`flex items-center justify-center gap-2 font-editorial text-2xl font-bold ${feedback.ok ? "text-[#2F3B1D]" : "text-[#8A2E12]"}`}>
              {feedback.ok ? <Check className="h-6 w-6" /> : <X className="h-6 w-6" />}
              {feedback.ok ? `Верно! Статус: ${feedback.status === "mastered" ? "Освоено" : "В работе"}` : `Верно пишется: ${feedback.word}`}
            </p>
            <button type="button" onClick={next} className="btn btn-olive mt-4 px-6 py-2.5 text-xs">
              Следующее слово <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {cur.ruleSlug && (
          <div className="mt-6 text-center">
            <Link href={`/rules/${cur.ruleSlug}`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5E6B3C] hover:underline">
              <BookOpen className="h-3.5 w-3.5" /> Прочитать правило ещё раз
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
