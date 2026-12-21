"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sparkles, ArrowLeft } from "lucide-react";
import { TOPIC_NAMES, parseHighlight } from "@/data/taxonomy";
import { useStore, type NewRuleInput } from "@/lib/store";
import { DeleteButton } from "@/components/delete-button";

export function RuleForm({
  initial,
}: {
  initial?: NewRuleInput & { id: string; slug: string };
}) {
  const store = useStore();
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [topic, setTopic] = useState(initial?.topic ?? TOPIC_NAMES[0]);
  const [grade, setGrade] = useState<number>(initial?.grade ?? 6);
  const [summary, setSummary] = useState(initial?.summary ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [examplesText, setExamplesText] = useState((initial?.examples ?? []).join("\n"));
  const [exceptions, setExceptions] = useState(initial?.exceptions ?? "");
  const [mnemonic, setMnemonic] = useState(initial?.mnemonic ?? "");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const parsedExamples = examplesText.split("\n").map((s) => s.trim()).filter(Boolean);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const payload: NewRuleInput = {
      title,
      topic,
      grade,
      summary,
      body,
      examples: parsedExamples,
      exceptions,
      mnemonic,
    };
    startTransition(() => {
      const res = initial ? store.updateRule(initial.id, payload) : store.createRule(payload);
      if (!res.ok) {
        setError(res.error || "Проверь поля формы.");
        return;
      }
      router.push(`/rules/${res.slug}`);
      router.refresh();
    });
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-12">
      <form onSubmit={submit} className="paper-card rounded-[30px] p-6 sm:p-8 lg:col-span-7">
        <Link href={initial ? `/rules/${initial.slug}` : "/rules"} className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5D554B] hover:text-[#D4552D]">
          <ArrowLeft className="h-3.5 w-3.5" /> К справочнику
        </Link>
        <h1 className="mt-3 font-editorial text-3xl font-bold sm:text-4xl">
          {initial ? "Редактировать правило" : "Своё правило в справочник"}
        </h1>
        <p className="mt-2 text-sm text-[#5D554B]">
          Напиши понятное объяснение своими словами — так ты и сам лучше запомнишь. А подсветить важные буквы можно двойными скобками.
        </p>

        <div className="mt-6">
          <label htmlFor="r-title" className="block text-sm font-semibold">Название правила</label>
          <input
            id="r-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Например: Приставки ПОД- и ПО-"
            className="mt-1.5 w-full rounded-2xl border border-[#24201B]/20 bg-[#FBF8F1] px-4 py-3 text-base font-semibold focus:border-[#D4552D] focus:outline-none"
          />
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="r-topic" className="block text-sm font-semibold">Рубрика</label>
            <select
              id="r-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#24201B]/20 bg-[#FBF8F1] px-3 py-3 text-sm"
            >
              {TOPIC_NAMES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <span className="block text-sm font-semibold">Для какого класса</span>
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

        <div className="mt-5">
          <label htmlFor="r-summary" className="block text-sm font-semibold">Краткая суть (1–2 предложения)</label>
          <textarea
            id="r-summary"
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Самое главное одной фразой — это видят в указателе и в карточке «Почему так?»"
            className="mt-1.5 w-full rounded-2xl border border-[#24201B]/20 bg-[#FBF8F1] px-4 py-3 text-sm focus:border-[#D4552D] focus:outline-none"
          />
        </div>

        <div className="mt-5">
          <label htmlFor="r-body" className="block text-sm font-semibold">Подробная формулировка (абзацы отделяй пустой строкой)</label>
          <textarea
            id="r-body"
            rows={6}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Объясни правило шаг за шагом, понятным ученику языком…"
            className="mt-1.5 w-full rounded-2xl border border-[#24201B]/20 bg-[#FBF8F1] px-4 py-3 text-sm leading-relaxed focus:border-[#D4552D] focus:outline-none"
          />
        </div>

        <div className="mt-5">
          <label htmlFor="r-ex" className="block text-sm font-semibold">Примеры (каждый с новой строки)</label>
          <textarea
            id="r-ex"
            rows={4}
            value={examplesText}
            onChange={(e) => setExamplesText(e.target.value)}
            placeholder={"под[[о]]кно — предлог перед гласной\nб[[е]]режный — проверка словом «берег»"}
            className="mt-1.5 w-full rounded-2xl border border-[#24201B]/20 bg-[#FBF8F1] px-4 py-3 text-sm focus:border-[#D4552D] focus:outline-none"
          />
          <p className="mt-1 text-xs text-[#8A8072]">
            Буквы в двойных квадратных скобках подсветятся жжёным апельсином — например, г[[о]]ры.
          </p>
        </div>

        <div className="mt-5">
          <label htmlFor="r-exc" className="block text-sm font-semibold">Исключения и ловушки</label>
          <textarea
            id="r-exc"
            rows={3}
            value={exceptions}
            onChange={(e) => setExceptions(e.target.value)}
            placeholder="Где чаще всего ошибаются и какие слова надо помнить особенно…"
            className="mt-1.5 w-full rounded-2xl border border-[#24201B]/20 bg-[#FBF8F1] px-4 py-3 text-sm focus:border-[#D4552D] focus:outline-none"
          />
        </div>

        <div className="mt-5">
          <label htmlFor="r-mn" className="block text-sm font-semibold">Мнемоника / как запомнить (рукописная заметка)</label>
          <input
            id="r-mn"
            type="text"
            value={mnemonic}
            onChange={(e) => setMnemonic(e.target.value)}
            placeholder="Короткий стишок или образ для памяти"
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
            {pending ? "Сохраняем…" : initial ? "Сохранить правило" : "Опубликовать моё правило"}
          </button>
          {initial && <DeleteButton onDelete={() => store.deleteRule(initial.id)} redirectTo="/rules" />}
        </div>
      </form>

      {/* Live preview */}
      <div className="lg:col-span-5 lg:sticky lg:top-24">
        <p className="mb-3 font-mono-note text-xs uppercase tracking-widest text-[#8A8072]">Предпросмотр страницы</p>
        <div className="paper-card rounded-[26px] p-6">
          <div className="flex items-center justify-between text-xs font-semibold text-[#5D554B]">
            <span>{grade} класс</span>
            <span>{topic}</span>
          </div>
          <p className="mt-3 font-editorial text-2xl font-bold text-[#24201B]">{title || "Название твоего правила"}</p>
          <div className="mt-4 rounded-2xl bg-[#5E6B3C] p-4 text-sm leading-relaxed text-white">
            <p className="font-mono-note text-[10px] uppercase tracking-widest text-[#DCE3C8]">Правило</p>
            <p className="mt-1 font-semibold">{summary || "Краткая суть правила появится здесь…"}</p>
          </div>
          {parsedExamples.length > 0 && (
            <ul className="mt-4 space-y-2 text-sm">
              {parsedExamples.slice(0, 4).map((ex, i) => (
                <li key={i} className="font-editorial font-semibold">
                  {parseHighlight(ex).map((p, j) =>
                    p.hi ? (
                      <span key={j} className="rounded bg-[#D4552D]/15 px-1 text-[#B33E1B]">{p.text}</span>
                    ) : (
                      <span key={j}>{p.text}</span>
                    )
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
