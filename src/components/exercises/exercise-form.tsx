"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Sparkles, ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { SortItem } from "@/lib/types";
import { useStore, type NewExerciseInput } from "@/lib/store";
import { DeleteButton } from "@/components/delete-button";

export type ExerciseInitial = NewExerciseInput & { id: string };

type RuleOption = { id: string; title: string; grade: number; topic: string };

export function ExerciseForm({
  initial,
}: {
  initial?: ExerciseInitial;
}) {
  const store = useStore();
  const router = useRouter();
  const rulesList: RuleOption[] = store.rules.map((r) => ({ id: r.id, title: r.title, grade: r.grade, topic: r.topic }));
  const [mode, setMode] = useState<"letter" | "choice" | "sort">(initial?.mode ?? "letter");
  const [ruleId, setRuleId] = useState<string>(initial?.ruleId ?? rulesList[0]?.id ?? "");
  const [grade, setGrade] = useState<number>(initial?.grade ?? rulesList[0]?.grade ?? 6);
  const [prompt, setPrompt] = useState(initial?.prompt ?? "");
  const [instruction, setInstruction] = useState(initial?.instruction ?? "");
  const [options, setOptions] = useState<string[]>(initial?.options.length ? initial.options : ["е", "и"]);
  const [answerIndex, setAnswerIndex] = useState<number>(initial?.answerIndex ?? 0);
  const [sortItems, setSortItems] = useState<SortItem[]>(
    initial?.sortItems.length
      ? initial.sortItems
      : [
          { label: "", word: "", bucket: 0 },
          { label: "", word: "", bucket: 0 },
          { label: "", word: "", bucket: 1 },
          { label: "", word: "", bucket: 1 },
        ]
  );
  const [explanation, setExplanation] = useState(initial?.explanation ?? "");
  const [hint, setHint] = useState(initial?.hint ?? "");
  const [word, setWord] = useState(initial?.word ?? "");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function switchMode(next: "letter" | "choice" | "sort") {
    setMode(next);
    setError("");
    if (next === "sort") {
      if (options.length < 2 || options[0] === "е") setOptions(["Столбец 1", "Столбец 2"]);
      setOptions((prev) => {
        const base = options.length >= 2 && options[0] !== "е" ? options.slice(0, 3) : ["Столбец 1", "Столбец 2"];
        return base;
      });
      if (!prompt) setPrompt("Разнеси слова с пропуском по столбцам — впиши нужные буквы в уме.");
      if (!instruction) setInstruction("Выбери правильный столбец для каждого слова.");
    } else {
      setOptions((prev) => {
        const cleaned = prev.filter((_, i) => i < 3);
        return cleaned.length >= 2 && cleaned[0] !== "Столбец 1" ? cleaned : next === "letter" ? ["е", "и"] : ["приехать", "преехать"];
      });
      if (!prompt || prompt.startsWith("Разнеси слова")) {
        setPrompt(next === "letter" ? "Солнце светит сквозь л…сную листву." : "На улице шёл … дождь.");
        if (next === "letter") setOptions(["е", "и"]);
        else setOptions(["тёплый", "топлый"]);
      }
    }
  }

  function autoLabel(w: string): string {
    if (!w) return "";
    const m = w.match(/[аеёиоуыэюя]/i);
    if (!m) return w;
    const pos = w.indexOf(m[0]);
    return w.slice(0, pos) + "…" + w.slice(pos + 1);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const payload: NewExerciseInput = {
      mode,
      ruleId: ruleId || null,
      grade,
      prompt,
      instruction,
      options,
      answerIndex,
      sortItems,
      explanation,
      hint,
      word,
    };
    startTransition(() => {
      const res = initial
        ? store.updateExercise(initial.id, payload)
        : store.createExercise(payload);
      if (!res.ok) {
        setError(res.error || "Проверь заполнение полей.");
        return;
      }
      router.push(`/exercises/${res.id}`);
      router.refresh();
    });
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-12">
      <form onSubmit={submit} className="paper-card rounded-[30px] p-6 sm:p-8 lg:col-span-7">
        <Link href={initial ? `/exercises/${initial.id}` : "/exercises"} className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5D554B] hover:text-[#D4552D]">
          <ArrowLeft className="h-3.5 w-3.5" /> Назад
        </Link>
        <h1 className="mt-3 font-editorial text-3xl font-bold text-[#24201B] sm:text-4xl">
          {initial ? "Редактировать упражнение" : "Создать упражнение"}
        </h1>

        {/* Mode */}
        <div className="mt-6">
          <span className="block text-sm font-semibold">Режим упражнения</span>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(
              [
                ["letter", "Вставь букву"],
                ["choice", "Выбери написание"],
                ["sort", "Разнеси по столбцам"],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => switchMode(m)}
                className={`rounded-2xl border-2 px-3 py-3 text-xs font-bold transition-all sm:text-sm ${
                  mode === m ? "border-[#D4552D] bg-[#F9E5DA] text-[#8A2E12]" : "border-[#24201B]/15 bg-[#FBF8F1] text-[#5D554B]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Rule & Grade */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-1">
            <label htmlFor="ex-rule" className="block text-sm font-semibold">Связанное правило</label>
            <select
              id="ex-rule"
              value={ruleId}
              onChange={(e) => {
                const rid = e.target.value;
                setRuleId(rid);
                const r = rulesList.find((x) => x.id === rid);
                if (r) setGrade(r.grade);
              }}
              className="mt-1.5 w-full rounded-xl border border-[#24201B]/20 bg-[#FBF8F1] px-3 py-2.5 text-sm"
            >
              {rulesList.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.grade} кл. · {r.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className="block text-sm font-semibold">Класс</span>
            <div className="mt-1.5 flex gap-1.5">
              {[6, 7, 8, 9].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGrade(g)}
                  className={`flex-1 rounded-xl py-2.5 text-sm font-bold ${grade === g ? "bg-[#5E6B3C] text-white" : "bg-[#ECE5D6] text-[#5D554B]"}`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Prompt */}
        <div className="mt-5">
          <label htmlFor="ex-prompt" className="block text-sm font-semibold">
            {mode === "sort" ? "Текст задания для ученика" : "Предложение или слово с пропуском (одно многоточие …)"}
          </label>
          <textarea
            id="ex-prompt"
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={
              mode === "letter"
                ? "Например: Солнце осветило зелёную л…сную поляну."
                : mode === "choice"
                  ? "Например: На столе лежали … журналы."
                  : "Разнеси слова по правилу: сколько букв Н пишем в суффиксе?"
            }
            className="mt-1.5 w-full rounded-2xl border border-[#24201B]/20 bg-[#FBF8F1] px-4 py-3 text-base leading-relaxed focus:border-[#D4552D] focus:outline-none"
          />
          {mode !== "sort" && (
            <p className="mt-1 text-xs text-[#8A8072]">
              Между буквами слова (для букв) или между пробелами (для целых слов) поставь один символ «…». Верный ответ встанет на это место после проверки.
            </p>
          )}
          <input
            type="text"
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder="Короткая инструкция (необязательно), например: «Выбери правильную букву»"
            className="mt-3 w-full rounded-xl border border-[#24201B]/15 bg-[#FBF8F1] px-3 py-2 text-sm"
          />
        </div>

        {/* Options for letter/choice */}
        {mode !== "sort" ? (
          <div className="mt-6">
            <span className="block text-sm font-semibold">Варианты ответа — выбери правильный кружком слева</span>
            <div className="mt-3 space-y-2">
              {options.map((opt, i) => (
                <div key={i} className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="correctOpt"
                    checked={answerIndex === i}
                    onChange={() => setAnswerIndex(i)}
                    className="h-5 w-5 accent-[#5E6B3C]"
                    aria-label={`Вариант ${i + 1} — правильный`}
                  />
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) =>
                      setOptions((prev) => prev.map((v, idx) => (idx === i ? e.target.value : v)))
                    }
                    placeholder={`Вариант ${i + 1}`}
                    className="flex-1 rounded-xl border border-[#24201B]/20 bg-[#FBF8F1] px-3 py-2.5 text-base font-semibold"
                  />
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = options.filter((_, idx) => idx !== i);
                        setOptions(next);
                        if (answerIndex >= next.length) setAnswerIndex(0);
                        else if (answerIndex > i) setAnswerIndex(answerIndex - 1);
                      }}
                      className="rounded-full p-2 text-[#B33E1B] hover:bg-[#D4552D]/10"
                      aria-label="Удалить вариант"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {options.length < 4 && (
              <button
                type="button"
                onClick={() => setOptions([...options, ""])}
                className="btn btn-paper mt-3 px-4 py-2 text-xs"
              >
                <Plus className="h-3.5 w-3.5" /> Ещё вариант
              </button>
            )}
            <div className="mt-4">
              <label htmlFor="ex-word" className="block text-xs font-semibold text-[#5D554B]">
                Правильное слово целиком для карточки ошибки (необязательно — впишем сами)
              </label>
              <input
                id="ex-word"
                type="text"
                value={word}
                onChange={(e) => setWord(e.target.value)}
                placeholder="Например: лесная"
                className="mt-1 w-full rounded-xl border border-[#24201B]/15 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
        ) : (
          /* Sort editor */
          <div className="mt-6">
            <span className="block text-sm font-semibold">Названия столбцов (2 или 3)</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {options.slice(0, 3).map((b, i) => (
                <input
                  key={i}
                  type="text"
                  value={b}
                  onChange={(e) => {
                    const name = e.target.value;
                    setOptions((prev) => prev.map((v, idx) => (idx === i ? name : v)));
                  }}
                  className="w-40 rounded-xl border border-[#24201B]/20 bg-[#FBF8F1] px-3 py-2 text-sm font-semibold"
                  placeholder={`Столбец ${i + 1}`}
                />
              ))}
              {options.length < 3 && (
                <button type="button" onClick={() => setOptions([...options, "Третий"])} className="btn btn-paper px-3 py-2 text-xs">
                  + 3-й столбец
                </button>
              )}
            </div>

            <div className="mt-5 space-y-2.5">
              <div className="grid grid-cols-12 gap-2 px-1 text-[11px] font-semibold text-[#5D554B]">
                <span className="col-span-4">Как видно на карточке</span>
                <span className="col-span-4">Правильное написание</span>
                <span className="col-span-3">Столбец</span>
                <span className="col-span-1" />
              </div>
              {sortItems.map((it, i) => (
                <div key={i} className="grid grid-cols-12 items-center gap-2">
                  <input
                    type="text"
                    value={it.label || ""}
                    onChange={(e) =>
                      setSortItems((prev) => prev.map((v, idx) => (idx === i ? { ...v, label: e.target.value } : v)))
                    }
                    placeholder={autoLabel(it.word) || "сл…во"}
                    className="col-span-4 rounded-lg border border-[#24201B]/20 bg-[#FBF8F1] px-2 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={it.word}
                    onChange={(e) => {
                      const w = e.target.value;
                      setSortItems((prev) =>
                        prev.map((v, idx) =>
                          idx === i ? { ...v, word: w, label: v.label || autoLabel(w) } : v
                        )
                      );
                    }}
                    placeholder="слово"
                    className="col-span-4 rounded-lg border border-[#24201B]/20 bg-[#FBF8F1] px-2 py-2 text-xs font-semibold"
                  />
                  <select
                    value={Math.min(it.bucket, options.length - 1)}
                    onChange={(e) =>
                      setSortItems((prev) =>
                        prev.map((v, idx) => (idx === i ? { ...v, bucket: Number(e.target.value) } : v))
                      )
                    }
                    className="col-span-3 rounded-lg border border-[#24201B]/20 bg-white px-1.5 py-2 text-xs"
                  >
                    {options.map((b, bi) => (
                      <option key={bi} value={bi}>{b}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setSortItems((prev) => prev.filter((_, idx) => idx !== i))}
                    className="col-span-1 flex justify-center text-[#B33E1B]"
                    aria-label="Удалить слово"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setSortItems([...sortItems, { label: "", word: "", bucket: 0 }])}
              className="btn btn-paper mt-3 px-4 py-2 text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> Добавить слово для сортировки
            </button>
          </div>
        )}

        <div className="mt-6">
          <label htmlFor="ex-hint" className="block text-sm font-semibold">Подсказка (помогает подумать, но не называет ответ)</label>
          <textarea
            id="ex-hint"
            rows={2}
            value={hint}
            onChange={(e) => setHint(e.target.value)}
            placeholder="Вспомни проверочное слово, где сомнительная гласная под ударением…"
            className="mt-1.5 w-full rounded-2xl border border-[#24201B]/20 bg-[#FBF8F1] px-4 py-3 text-sm focus:border-[#D4552D] focus:outline-none"
          />
        </div>

        <div className="mt-5">
          <label htmlFor="ex-expl" className="block text-sm font-semibold">Объяснение «Почему так?» (показывается после проверки)</label>
          <textarea
            id="ex-expl"
            rows={3}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="Правильно «лесная», потому что проверочное слово «лес» с ударным звуком [е]…"
            className="mt-1.5 w-full rounded-2xl border border-[#24201B]/20 bg-[#FBF8F1] px-4 py-3 text-sm focus:border-[#D4552D] focus:outline-none"
          />
        </div>

        {error && (
          <p role="alert" className="mt-5 rounded-2xl bg-[#F9E5DA] px-4 py-3 text-sm font-medium text-[#9A3414]">
            {error}
          </p>
        )}

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button type="submit" disabled={pending} className="btn btn-orange px-7 py-3 text-sm">
            <Sparkles className="h-4 w-4" />
            {pending ? "Сохраняем…" : initial ? "Сохранить изменения" : "Создать упражнение"}
          </button>
          {initial && <DeleteButton onDelete={() => store.deleteExercise(initial.id)} redirectTo="/exercises" />}
        </div>
      </form>

      {/* Live preview */}
      <div className="lg:col-span-5 lg:sticky lg:top-24">
        <p className="mb-3 font-mono-note text-xs uppercase tracking-widest text-[#8A8072]">Живой предпросмотр</p>
        <div className="notebook-sheet paper-card rounded-[26px] p-6 pl-14">
          <span className="rounded-full bg-[#D4552D]/12 px-2.5 py-1 text-[11px] font-semibold text-[#B33E1B]">
            {grade} класс · {mode === "letter" ? "Буква" : mode === "choice" ? "Написание" : "Столбцы"}
          </span>
          <p className="mt-4 font-editorial text-xl font-bold leading-relaxed text-[#24201B]">
            {mode === "sort" ? prompt || "Текст задания сортировки" : prompt.split("…").map((part, i, arr) => (
              <span key={i}>
                {part}
                {i < arr.length - 1 && (
                  <span className="mx-1 inline-block min-w-[2.4rem] rounded-md border-2 border-dashed border-[#D4552D] bg-[#D4552D]/10 px-2 text-center text-[#D4552D]">
                    …
                  </span>
                )}
              </span>
            ))}
          </p>
          {mode !== "sort" ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {options.map((o, i) => (
                <span key={i} className={`rounded-xl border px-3 py-1.5 text-sm font-semibold ${i === answerIndex ? "border-[#5E6B3C]/40 bg-[#E9ECDD] text-[#354024]" : "border-[#24201B]/15 bg-white text-[#5D554B]"}`}>
                  {o || "…"}
                </span>
              ))}
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap gap-2">
              {options.map((b, i) => (
                <span key={i} className="rounded-xl bg-[#E9ECDD] px-3 py-1 text-xs font-semibold text-[#354024]">{b || `Столбец ${i + 1}`}</span>
              ))}
            </div>
          )}
          <p className="mt-4 text-xs text-[#8A8072]">Подсказка скрыта под кнопкой и не перехватывает фокус у клавиатуры.</p>
        </div>
      </div>
    </div>
  );
}
