"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, X, Pencil, BookOpen } from "lucide-react";
import { MISTAKE_STATUS, parseHighlight } from "@/data/taxonomy";
import { MistakeForm } from "@/components/mistakes/mistake-form";
import { DeleteButton } from "@/components/delete-button";
import { deleteMistakeAction, practiceMistakeAction } from "@/lib/actions/practice";

export type DetailData = {
  id: number;
  word: string;
  plainWord: string;
  wrongAnswer: string;
  promptSnapshot: string;
  note: string;
  status: string;
  source: string;
  errorCount: number;
  correctStreak: number;
  createdLabel: string;
};

export function MistakeDetail({
  item,
  rulesList,
  ruleInfo,
  nextHref,
  initialEdit,
}: {
  item: DetailData;
  rulesList: { id: number; title: string; grade: number }[];
  ruleInfo: { title: string; slug: string; summary: string } | null;
  nextHref: string;
  initialEdit: boolean;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(initialEdit);
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<{ isCorrect: boolean; plainWord: string; streak: number } | null>(null);
  const [pending, startTransition] = useTransition();

  function check(e: React.FormEvent) {
    e.preventDefault();
    if (!typed.trim()) return;
    startTransition(async () => {
      const res = await practiceMistakeAction(item.id, typed);
      if (res.ok && typeof res.isCorrect === "boolean") {
        setResult({ isCorrect: res.isCorrect, plainWord: res.plainWord || item.plainWord, streak: res.correctStreak || 0 });
      }
    });
  }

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
          <DeleteButton small label="Удалить" action={deleteMistakeAction.bind(null, item.id)} redirectTo="/mistakes" />
        </div>
      </div>

      {editing ? (
        <div className="paper-card mt-8 rounded-[30px] p-6 sm:p-9">
          <h1 className="font-editorial text-3xl font-bold">Редактировать запись в тетради</h1>
          <p className="mt-2 text-sm text-[#5D554B]">Измени слово, свою памятку, правило или статус — изменения сохранятся в базе.</p>
          <div className="mt-7">
            <MistakeForm
              rulesList={rulesList}
              initial={{
                id: item.id,
                word: item.word,
                wrongAnswer: item.wrongAnswer,
                ruleId: ruleInfo ? rulesList.find((r) => r.title === ruleInfo.title)?.id ?? null : null,
                note: item.note,
                status: item.status,
              }}
              onSaved={() => {
                setEditing(false);
                router.refresh();
              }}
            />
          </div>
        </div>
      ) : (
        <div className="mt-8 grid items-start gap-7 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="notebook-sheet paper-card rounded-[30px] p-6 sm:p-10 sm:pl-16">
              <p className="font-mono-note text-xs uppercase tracking-widest text-[#D4552D]">Напиши слово по памяти</p>
              <h1 className="mt-3 font-editorial text-3xl font-bold text-[#24201B] sm:text-4xl">Вспомни и введи правильно</h1>
              <p className="mt-2 text-sm text-[#5D554B]">
                Правильное написание закрыто листком бумаги — подсказки ниже помогут вспомнить слово без подглядывания.
              </p>

              {/* Covered word visual */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <span className="rounded-2xl border-2 border-dashed border-[#D4552D]/45 bg-[#FBF8F1] px-5 py-3 font-editorial text-2xl font-bold tracking-widest text-[#C4BBA9]">
                  {Array.from(item.plainWord).map((c, i) => (c === " " ? "   " : "□")).join("")}
                </span>
                <span className="text-xs text-[#8A8072]">Букв (и пробелов): {item.plainWord.length}</span>
              </div>

              <div className="mt-6 space-y-3 rounded-2xl bg-[#FBF8F1] p-5 text-sm leading-relaxed text-[#24201B] shadow-inner">
                {item.promptSnapshot && (
                  <p>
                    <span className="font-semibold text-[#5E6B3C]">Предложение-подсказка: </span>
                    {item.promptSnapshot}
                  </p>
                )}
                {!result && item.wrongAnswer && (
                  <p className="text-xs text-[#8A8072]">Твоё прошлое ошибочное написание тоже спрятано — откроется после проверки.</p>
                )}
                {item.note && (
                  <p className="font-hand text-2xl text-[#5E6B3C]">Моя памятка: «{item.note}»</p>
                )}
                {ruleInfo && (
                  <p className="text-xs text-[#5D554B]">
                    <span className="font-semibold">Правило: </span>
                    <Link href={`/rules/${ruleInfo.slug}`} className="font-semibold text-[#D4552D] hover:underline">{ruleInfo.title}</Link>
                    {" — "}{ruleInfo.summary}
                  </p>
                )}
              </div>

              <form onSubmit={check} className="mt-7">
                <label htmlFor="practice-input" className="block text-sm font-semibold">
                  Впиши слово целиком (например, если слово «не спешил», напиши с частицей не):
                </label>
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
                  <button type="submit" disabled={pending || !typed.trim()} className="btn btn-orange px-6 py-3 text-sm">
                    {pending ? "Сверяем…" : "Проверить"}
                  </button>
                  {result && (
                    <button
                      type="button"
                      onClick={() => { setResult(null); setTyped(""); }}
                      className="btn btn-paper px-5 py-3 text-sm"
                    >
                      Написать ещё раз
                    </button>
                  )}
                </div>
              </form>

              {result && (
                <div
                  className={`mt-6 rounded-2xl p-5 ${
                    result.isCorrect ? "bg-[#E9ECDD] text-[#2F3B1D]" : "bg-[#F9E5DA] text-[#7A2B12]"
                  }`}
                >
                  <p className="flex items-center gap-2 font-editorial text-2xl font-bold">
                    {result.isCorrect ? <Check className="h-6 w-6" /> : <X className="h-6 w-6" />}
                    {result.isCorrect ? "Верно! Слово закрепляется." : "Пока нет — сверь и перепиши"}
                  </p>
                  {!result.isCorrect && (
                    <p className="mt-2 text-lg">
                      Правильное написание:{" "}
                      <strong className="font-editorial text-2xl text-[#46522A]">{result.plainWord}</strong>
                    </p>
                  )}
                  {!result.isCorrect && (
                    <div className="mt-2 text-xs font-semibold">
                      {item.wrongAnswer && <p>Твоё прошлое написание: <span className="line-through">{item.wrongAnswer}</span></p>}
                      <p className="mt-1">Прочитай правило рядом и нажми «Написать ещё раз».</p>
                    </div>
                  )}
                  {result.isCorrect && (
                    <p className="mt-2 text-xs font-semibold">
                      Серия верных подряд: {result.streak} {result.streak >= 2 ? "— это уже статус «Освоено»!" : "— ещё 1 верный ввод до статуса «Освоено»!"}
                    </p>
                  )}
                </div>
              )}

              <div className="mt-8 border-t border-[#24201B]/10 pt-5">
                <button type="button" onClick={() => router.push(nextHref)} className="btn btn-paper px-5 py-2.5 text-xs">
                  Следующее слово / вернуться <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <aside className="lg:col-span-4">
            <div className="paper-card rounded-[26px] p-6">
              <p className="font-mono-note text-xs uppercase tracking-widest text-[#8A8072]">О этой записи</p>
              <p className="mt-3 font-editorial text-2xl font-bold text-[#24201B]">
                {parseHighlight(item.word).map((p, i) =>
                  p.hi ? <span key={i} className="text-[#D4552D]">{p.text}</span> : <span key={i}>{p.text}</span>
                )}
              </p>
              <dl className="mt-5 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-[#5D554B]">Статус:</dt>
                  <dd>
                    <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${(MISTAKE_STATUS[item.status] || MISTAKE_STATUS.new).className}`}>
                      {(MISTAKE_STATUS[item.status] || MISTAKE_STATUS.new).label}
                    </span>
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#5D554B]">Раз ошибался:</dt>
                  <dd className="font-semibold">{item.errorCount}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#5D554B]">Верно подряд:</dt>
                  <dd className="font-semibold text-[#46522A]">{item.correctStreak}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#5D554B]">Записано:</dt>
                  <dd>{item.createdLabel}</dd>
                </div>
              </dl>

              {ruleInfo && (
                <Link href={`/rules/${ruleInfo.slug}`} className="btn btn-paper mt-6 w-full px-4 py-2.5 text-xs">
                  <BookOpen className="h-3.5 w-3.5" /> Открыть правило
                </Link>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
