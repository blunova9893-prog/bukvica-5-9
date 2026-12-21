"use client";

import { useState, useMemo, useRef } from "react";
import Link from "next/link";
import { BookOpen, Check, PenLine, RotateCcw, Eye, AlertCircle, ArrowRight } from "lucide-react";
import { parseDictation } from "@/data/taxonomy";
import { useStore } from "@/lib/store";

const KB_ROWS = [
  ["й", "ц", "у", "к", "е", "н", "г", "ш", "щ", "з", "х", "ъ"],
  ["ф", "ы", "в", "а", "п", "р", "о", "л", "д", "ж", "э"],
  ["я", "ч", "с", "м", "и", "т", "ь", "б", "ю", "ё"],
];

export function DictationPlayer({
  textId,
  ruleId,
  ruleSlug,
  ruleTitle,
  ruleSummary,
  ruleMnemonic,
  content,
  loggedIn,
}: {
  textId: string;
  ruleId: string | null;
  ruleSlug: string | null;
  ruleTitle: string | null;
  ruleSummary: string | null;
  ruleMnemonic: string | null;
  content: string;
  loggedIn: boolean;
}) {
  const { recordDictationResult } = useStore();
  const parsed = useMemo(() => parseDictation(content), [content]);
  const [values, setValues] = useState<Record<number, string>>({});
  const [activeGap, setActiveGap] = useState<number>(0);
  const [checked, setChecked] = useState(false);
  const [viewClean, setViewClean] = useState(false);
  const [savedCount, setSavedCount] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const btnRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  const answerById = useMemo(() => {
    const m: Record<number, string> = {};
    for (const g of parsed.gaps) m[g.id] = g.answer;
    return m;
  }, [parsed]);

  function nextEmptyOrNext(fromId: number, vals: Record<number, string>): number {
    const total = parsed.gapCount;
    if (!total) return 0;
    for (let step = 1; step <= total; step++) {
      const id = (fromId + step) % total;
      if ((vals[id] || "").length < (answerById[id]?.length ?? 1)) return id;
    }
    return (fromId + 1) % total;
  }

  function selectGap(id: number) {
    setActiveGap(id);
    setViewClean(false);
  }

  function writeLetter(ch: string) {
    if (viewClean) return;
    const answer = answerById[activeGap] ?? "";
    const cur = values[activeGap] || "";
    if (cur.length >= answer.length) {
      // If full, jump to next available gap
      const nextId = nextEmptyOrNext(activeGap, values);
      setActiveGap(nextId);
      const nextCur = values[nextId] || "";
      if (nextCur.length < (answerById[nextId]?.length ?? 1)) {
        const upd = { ...values, [nextId]: nextCur + ch };
        setValues(upd);
        setChecked(false);
        if ((upd[nextId] || "").length >= (answerById[nextId]?.length ?? 1)) {
          setActiveGap(nextEmptyOrNext(nextId, upd));
        }
      }
      return;
    }
    const upd = { ...values, [activeGap]: cur + ch };
    setValues(upd);
    setChecked(false);
    if (upd[activeGap].length >= answer.length) {
      const nextId = nextEmptyOrNext(activeGap, upd);
      setActiveGap(nextId);
      btnRefs.current[nextId]?.focus();
    }
  }

  function backspace() {
    if (viewClean) return;
    const cur = values[activeGap] || "";
    if (cur.length > 0) {
      setValues({ ...values, [activeGap]: cur.slice(0, -1) });
      setChecked(false);
    } else {
      const prevId = (activeGap - 1 + parsed.gapCount) % parsed.gapCount;
      setActiveGap(prevId);
      btnRefs.current[prevId]?.focus();
    }
  }

  function moveFocus(step: number) {
    if (!parsed.gapCount) return;
    const nextId = (activeGap + step + parsed.gapCount) % parsed.gapCount;
    setActiveGap(nextId);
    btnRefs.current[nextId]?.focus();
  }

  function onGapKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, id: number) {
    if (viewClean) return;
    if (e.key === "ArrowRight" || e.key === "Tab") {
      e.preventDefault();
      const nextId = e.shiftKey && e.key === "Tab" ? (id - 1 + parsed.gapCount) % parsed.gapCount : (id + 1) % parsed.gapCount;
      setActiveGap(nextId);
      btnRefs.current[nextId]?.focus();
      return;
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      moveFocus(-1);
      return;
    }
    if (e.key === "Backspace") {
      e.preventDefault();
      selectGap(id);
      backspace();
      return;
    }
    if (/^[а-яёА-ЯЁ]$/.test(e.key)) {
      e.preventDefault();
      if (id !== activeGap) setActiveGap(id);
      const answer = answerById[id] ?? "";
      const cur = values[id] || "";
      const char = e.key.toLowerCase();
      if (cur.length < answer.length) {
        const upd = { ...values, [id]: cur + char };
        setValues(upd);
        setChecked(false);
        if (upd[id].length >= answer.length) {
          const nextId = nextEmptyOrNext(id, upd);
          setActiveGap(nextId);
          btnRefs.current[nextId]?.focus();
        }
      } else {
        const nextId = nextEmptyOrNext(id, values);
        setActiveGap(nextId);
        btnRefs.current[nextId]?.focus();
      }
    }
  }

  function runCheck() {
    setViewClean(false);
    setChecked(true);
    const wrong: { fullWord: string; userWord: string; answer: string; context: string }[] = [];
    let correctCount = 0;
    for (const g of parsed.gaps) {
      const val = values[g.id] || "";
      if (val.toLowerCase() === g.answer.toLowerCase()) {
        correctCount++;
      } else {
        wrong.push({
          fullWord: g.fullWord,
          userWord: g.before + (val || "…") + g.after,
          answer: g.answer,
          context: g.contextWithGap,
        });
      }
    }
    const res = recordDictationResult({
      textId,
      ruleId,
      totalGaps: parsed.gapCount,
      correctCount,
      wrongItems: wrong,
    });
    setSavedCount(res.saved);
  }

  function resetAll() {
    setValues({});
    setChecked(false);
    setViewClean(false);
    setSavedCount(null);
    setActiveGap(0);
  }

  // Summary stats
  const correctCount = parsed.gaps.filter((g) => (values[g.id] || "").toLowerCase() === g.answer.toLowerCase()).length;
  const wrongGaps = parsed.gaps.filter((g) => (values[g.id] || "").toLowerCase() !== g.answer.toLowerCase());
  const filledCount = parsed.gaps.filter((g) => (values[g.id] || "").length >= g.answer.length).length;
  const pct = parsed.gapCount ? Math.round((correctCount / parsed.gapCount) * 100) : 100;

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-[#24201B]/12 bg-[#FBF8F1] p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewClean(false)}
            className={`btn px-4 py-2 text-xs ${!viewClean ? "btn-orange" : "btn-paper"}`}
          >
            <PenLine className="h-3.5 w-3.5" /> Писать диктант
          </button>
          <button
            type="button"
            onClick={() => setViewClean(true)}
            className={`btn px-4 py-2 text-xs ${viewClean ? "btn-olive" : "btn-paper"}`}
          >
            <Eye className="h-3.5 w-3.5" /> Чистовик с ответами
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHint((v) => !v)}
            aria-pressed={showHint}
            className="btn btn-paper px-3.5 py-2 text-xs"
          >
            Подсказка к тексту
          </button>
          <button type="button" onClick={resetAll} className="btn btn-paper px-3.5 py-2 text-xs">
            <RotateCcw className="h-3.5 w-3.5" /> Сбросить
          </button>
        </div>
      </div>

      {showHint && (
        <div className="mt-3 rounded-2xl border border-[#D5A13A]/40 bg-[#FBF2DA] p-4 text-sm leading-relaxed text-[#4B3810]">
          <p className="font-semibold">{ruleTitle || "О чём этот текст"}</p>
          {ruleSummary && <p className="mt-1">{ruleSummary}</p>}
          {ruleMnemonic && <p className="mt-2 font-hand text-2xl text-[#8A6014]">{ruleMnemonic}</p>}
          <p className="mt-2 text-xs text-[#6B5424]">
            Склони и произнеси слово вслух: если буква безударная и её можно проверить — подбери проверочное. Если не проверяется — вспомни словарик.
          </p>
        </div>
      )}

      {/* Sheet */}
      <div className="notebook-sheet paper-card mt-4 rounded-[30px] py-7 pr-5 sm:py-9 sm:pr-9 sm:pl-14">
        {viewClean ? (
          <div className="space-y-5 font-editorial text-lg leading-[2.15] text-[#24201B] sm:text-xl">
            {content.split(/\n+/).filter((s) => s.trim()).map((para, pi) => (
              <p key={pi}>{renderCleanParagraph(para)}</p>
            ))}
          </div>
        ) : (
          <div className="space-y-5 font-editorial text-lg leading-[2.35] text-[#24201B] sm:text-xl">
            {parsed.paragraphs.map((nodes, pi) => (
              <p key={pi}>
                {nodes.map((n, ni) => {
                  if (n.type === "text") return <span key={ni}>{n.text}</span>;
                  const g = parsed.gaps.find((x) => x.id === n.id)!;
                  const typed = values[n.id] || "";
                  const len = g.answer.length || 1;
                  const isActive = activeGap === n.id;
                  const isOk = typed.toLowerCase() === g.answer.toLowerCase();
                  return (
                    <button
                      key={ni}
                      ref={(el) => {
                        btnRefs.current[n.id] = el;
                      }}
                      type="button"
                      onClick={() => selectGap(n.id)}
                      onKeyDown={(e) => onGapKeyDown(e, n.id)}
                      aria-label={`Пропуск ${n.id + 1} (${len} букв.)`}
                      className={`mx-0.5 my-1 inline-flex items-center justify-center gap-0.5 rounded-lg border-2 px-1.5 py-0 align-baseline font-editorial text-xl font-bold transition-all sm:text-2xl ${
                        checked
                          ? isOk
                            ? "border-[#5E6B3C] bg-[#E9ECDD] text-[#2F3B1D]"
                            : "border-[#D4552D] bg-[#F9E5DA] text-[#B33E1B]"
                          : isActive
                            ? "border-[#D4552D] bg-[#FBF8F1] shadow-md ring-3 ring-[#D4552D]/20"
                            : typed
                              ? "border-[#24201B]/30 bg-[#FBF8F1] text-[#24201B]"
                              : "border-dashed border-[#24201B]/30 bg-[#FBF8F1]/85 text-[#B0A695]"
                      }`}
                    >
                      {Array.from({ length: len }).map((_, k) => {
                        const ch = checked ? g.answer[k] : typed[k] || "";
                        return (
                          <span
                            key={k}
                            className={`inline-block min-w-[0.85em] border-b-2 text-center ${
                              checked && !isOk
                                ? "border-[#D4552D] text-[#B33E1B]"
                                : ch
                                  ? "border-[#D4552D]"
                                  : "border-[#8A8072]/40"
                            }`}
                          >
                            {ch || "·"}
                          </span>
                        );
                      })}
                    </button>
                  );
                })}
              </p>
            ))}
          </div>
        )}
      </div>

      {/* On-screen keyboard + Check button */}
      {!viewClean && (
        <div className="mt-5 rounded-[28px] border border-[#24201B]/12 bg-[#FBF8F1] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5D554B]">
            <span className="font-semibold">
              Экранные буквы · печатаешь в слово с пропуском №{(activeGap ?? 0) + 1}
            </span>
            <span>
              Заполнено пропусков: {filledCount} из {parsed.gapCount}
            </span>
          </div>

          <div className="mt-3 space-y-1.5">
            {KB_ROWS.map((row, ri) => (
              <div key={ri} className="flex flex-wrap justify-center gap-1 sm:gap-1.5">
                {row.map((letter) => (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => writeLetter(letter)}
                    className="h-9 w-7 rounded-lg border border-[#24201B]/15 bg-white font-editorial text-base font-bold text-[#24201B] shadow-[0_2px_0_rgba(36,32,27,0.14)] transition-transform active:translate-y-0.5 sm:h-11 sm:w-9 sm:text-lg"
                  >
                    {letter}
                  </button>
                ))}
                {ri === KB_ROWS.length - 1 && (
                  <button
                    type="button"
                    onClick={backspace}
                    className="h-9 rounded-lg border border-[#24201B]/20 bg-[#ECE5D6] px-3 font-sans text-xs font-semibold text-[#5D554B] shadow-[0_2px_0_rgba(36,32,27,0.12)] sm:h-11"
                  >
                    Стереть ⌫
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[#24201B]/10 pt-4">
            <button type="button" onClick={runCheck} disabled={saving} className="btn btn-orange px-6 py-3 text-sm">
              <Check className="h-4 w-4" /> {saving ? "Проверяем…" : "Проверить диктант"}
            </button>
            <span className="text-xs text-[#8A8072]">
              Можно печатать прямо с клавиатуры: кликни по пропуску и набирай буквы (Tab — следующий пропуск).
            </span>
          </div>
        </div>
      )}

      {/* Results */}
      {checked && !viewClean && (
        <div className="mt-6 rounded-[28px] border-2 border-[#5E6B3C]/25 bg-[#FBF8F1] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-editorial text-3xl font-bold text-[#24201B]">
                Результат: {pct}% точности
              </p>
              <p className="mt-1 text-sm text-[#5D554B]">
                Верно {correctCount} из {parsed.gapCount} орфограмм.
              </p>
            </div>
            <Link href="/mistakes" className="btn btn-olive px-5 py-2.5 text-sm">
              Открыть работу над ошибками <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {savedCount !== null && (
            <p className="mt-3 rounded-xl bg-[#E9ECDD] px-3.5 py-2 text-xs font-semibold text-[#354024]">
              {loggedIn
                ? wrongGaps.length === 0
                  ? "Ни одной ошибки — тетрадь ошибок остаётся чистой!"
                  : `Новые ошибки добавлены в твою «Работу над ошибками» (карточек в этом проходе: ${savedCount}).`
                : "Ошибки сохраняются в localStorage вашего браузера."}
            </p>
          )}
          {!loggedIn && savedCount === null && (
            <p className="mt-3 text-xs text-[#8A8072]">Гостевой режим — ошибки показаны ниже, но не сохранены.</p>
          )}

          {wrongGaps.length > 0 ? (
            <div className="mt-5 space-y-3">
              <p className="flex items-center gap-2 text-sm font-semibold text-[#B33E1B]">
                <AlertCircle className="h-4 w-4" /> Разбор слов, где закралась ошибка:
              </p>
              {wrongGaps.map((g) => {
                const val = values[g.id] || "…";
                const uWord = g.before + val + g.after;
                return (
                  <div key={g.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#24201B]/8">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <p className="font-editorial text-xl font-bold text-[#24201B]">
                        {g.before}
                        <span className="mx-0.5 rounded-md bg-[#D4552D]/15 px-2 py-0.5 text-[#B33E1B]">{g.answer}</span>
                        {g.after}
                      </p>
                      <p className="text-sm text-[#5D554B]">
                        Ты написал: <span className="font-semibold text-[#B33E1B] line-through">{uWord}</span>
                      </p>
                    </div>
                    <p className="mt-1 text-xs text-[#8A8072]">{g.contextWithGap}</p>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-5 font-hand text-3xl text-[#5E6B3C]">Всё чисто! Ни единой помарки — так держать!</p>
          )}

          {ruleSlug && (
            <Link href={`/rules/${ruleSlug}`} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#D4552D] hover:underline">
              <BookOpen className="h-4 w-4" /> Перечитать правило «{ruleTitle}»
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

function renderCleanParagraph(para: string) {
  // Highlight [[...]] content in burnt orange on clean text
  const parts = para.split(/(\[\[[^\]]+\]\])/g);
  return parts.map((seg, i) => {
    const m = seg.match(/^\[\[([^\]]+)\]\]$/);
    if (m) {
      return (
        <mark key={i} className="rounded bg-[#D4552D]/14 px-1 font-bold text-[#B33E1B]">
          {m[1]}
        </mark>
      );
    }
    return <span key={i}>{seg}</span>;
  });
}
