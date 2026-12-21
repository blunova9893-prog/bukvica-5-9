"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sparkles, ArrowLeft, PlusCircle } from "lucide-react";
import { TOPIC_NAMES, parseDictation, parseHighlight } from "@/data/taxonomy";
import { useStore, type NewTextInput } from "@/lib/store";
type TextInput = NewTextInput;
import { DeleteButton } from "@/components/delete-button";

export function TextForm({
  initial,
}: {
  initial?: TextInput & { id: string };
}) {
  const store = useStore();
  const rulesList = store.rules.map((r) => ({ id: r.id, title: r.title, grade: r.grade, topic: r.topic }));
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [grade, setGrade] = useState(initial?.grade ?? 6);
  const [topic, setTopic] = useState(initial?.topic ?? TOPIC_NAMES[0]);
  const [ruleId, setRuleId] = useState<string>(initial?.ruleId ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [source, setSource] = useState(initial?.source ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const parsed = parseDictation(content || "");

  function insertSample() {
    const sample = "Тёплый весенний ветер гладил сосн[[о]]вые ветки, а девочка остановилась у садовой калитки и проверила, сухие ли вокруг неё тр[[а]]вы.";
    setContent((prev) => (prev.trim() ? `${prev.trim()}\n\n${sample}` : sample));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const data: TextInput = {
      title,
      grade,
      topic,
      ruleId: ruleId || null,
      description,
      source,
      content,
    };
    startTransition(() => {
      const res = initial ? store.updateText(initial.id, data) : store.createText(data);
      if (!res.ok) {
        setError(res.error || "Проверь заполнение формы.");
        return;
      }
      router.push(`/texts/${res.id}`);
      router.refresh();
    });
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-12">
      <form onSubmit={submit} className="paper-card rounded-[30px] p-6 sm:p-8 lg:col-span-7">
        <Link href={initial ? `/texts/${initial.id}` : "/texts"} className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5D554B] hover:text-[#D4552D]">
          <ArrowLeft className="h-3.5 w-3.5" /> К текстам
        </Link>
        <h1 className="mt-3 font-editorial text-3xl font-bold text-[#24201B] sm:text-4xl">
          {initial ? "Редактировать текст" : "Создать текст для диктанта"}
        </h1>

        <div className="mt-6">
          <label htmlFor="t-title" className="block text-sm font-semibold">Заглавие текста</label>
          <input
            id="t-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Например: Весенний лес после дождя"
            className="mt-1.5 w-full rounded-2xl border border-[#24201B]/20 bg-[#FBF8F1] px-4 py-3 text-base font-semibold focus:border-[#D4552D] focus:outline-none"
          />
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="t-rule" className="block text-sm font-semibold">Главное правило к тексту</label>
            <select
              id="t-rule"
              value={ruleId}
              onChange={(e) => {
                const rid = e.target.value;
                setRuleId(rid);
                const r = rulesList.find((x) => x.id === rid);
                if (r) {
                  setGrade(r.grade);
                  setTopic(r.topic);
                }
              }}
              className="mt-1.5 w-full rounded-xl border border-[#24201B]/20 bg-[#FBF8F1] px-3 py-2.5 text-sm"
            >
              <option value="">Без привязки (выбрать ниже)</option>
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

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="t-topic" className="block text-xs font-semibold text-[#5D554B]">Рубрика (если без правила)</label>
            <select
              id="t-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#24201B]/15 bg-[#FBF8F1] px-3 py-2 text-xs"
            >
              {TOPIC_NAMES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="t-source" className="block text-xs font-semibold text-[#5D554B]">Подпись источника</label>
            <input
              id="t-source"
              type="text"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="Мой авторский текст"
              className="mt-1 w-full rounded-xl border border-[#24201B]/15 bg-[#FBF8F1] px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="t-desc" className="block text-xs font-semibold text-[#5D554B]">Короткое описание (необязательно)</label>
          <input
            id="t-desc"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Про что этот текст и какие слова в нём встретятся…"
            className="mt-1 w-full rounded-xl border border-[#24201B]/15 bg-[#FBF8F1] px-3 py-2 text-sm"
          />
        </div>

        <div className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="t-content" className="block text-sm font-semibold">
              Сам текст с разметкой пропусков [[буква]]
            </label>
            <button type="button" onClick={insertSample} className="btn btn-paper px-3 py-1.5 text-xs">
              <PlusCircle className="h-3.5 w-3.5" /> Вставить пример
            </button>
          </div>

          <div className="mt-2 rounded-2xl border border-[#D5A13A]/40 bg-[#FBF2DA] p-3.5 text-xs leading-relaxed text-[#4B3810]">
            <p className="font-semibold">Как обозначить пропуски — очень просто:</p>
            <p className="mt-1">
              Напиши <strong>правильное слово</strong> целиком, а букву, которую ученик должен вписать сам, заключи в двойные скобки. Например, слово «тропинка» запиши как <code className="rounded bg-white px-1.5 py-0.5">тр[[о]]пинка</code>. Тогда ученик увидит на листе «тр…пинка» и вспомнит проверочное слово «тропа»!
            </p>
          </div>

          <textarea
            id="t-content"
            rows={12}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={"Пиши или вставляй связный текст абзацами, а в нужных словах оборачивай проверяемые буквы в [[...]]\n\nНапример: В саду распустились яблони, а под ними росла сочная тр[[а]]ва."}
            className="notebook-sheet mt-3 w-full rounded-2xl border border-[#24201B]/20 px-5 py-4 font-editorial text-lg leading-[2] text-[#24201B] focus:border-[#D4552D] focus:outline-none"
          />
          <p className="mt-2 text-xs font-semibold text-[#5D554B]">
            Сейчас в тексте пропусков (орфограмм): <span className="text-[#D4552D]">{parsed.gapCount}</span>
            {parsed.gapCount < 3 && " — для публикации нужно хотя бы 3."}
          </p>
        </div>

        {error && (
          <p role="alert" className="mt-5 rounded-2xl bg-[#F9E5DA] px-4 py-3 text-sm font-medium text-[#9A3414]">
            {error}
          </p>
        )}

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button type="submit" disabled={pending} className="btn btn-orange px-7 py-3 text-sm">
            <Sparkles className="h-4 w-4" />
            {pending ? "Сохраняем…" : initial ? "Сохранить текст" : "Создать текст и перейти к диктанту"}
          </button>
          {initial && <DeleteButton onDelete={() => store.deleteText(initial.id)} redirectTo="/texts" />}
        </div>
      </form>

      {/* Live preview */}
      <div className="lg:col-span-5 lg:sticky lg:top-24">
        <p className="mb-3 font-mono-note text-xs uppercase tracking-widest text-[#8A8072]">Как увидит ученик</p>
        <div className="notebook-sheet paper-card rounded-[26px] p-6 pl-12">
          <p className="font-editorial text-2xl font-bold text-[#24201B]">{title || "Название текста"}</p>
          <div className="mt-4 space-y-3 font-editorial text-base leading-[2.1] text-[#24201B]">
            {parsed.paragraphs.length ? (
              parsed.paragraphs.slice(0, 3).map((nodes, pi) => (
                <p key={pi}>
                  {nodes.map((n, ni) =>
                    n.type === "text" ? (
                      <span key={ni}>{n.text}</span>
                    ) : (
                      <span key={ni} className="mx-0.5 inline-block min-w-[1.6rem] rounded border-2 border-dashed border-[#D4552D] bg-white px-1 text-center text-[#D4552D]">
                        …
                      </span>
                    )
                  )}
                </p>
              ))
            ) : (
              <p className="text-[#8A8072]">Начни печатать слева — здесь сразу появится предпросмотр с пропусками.</p>
            )}
          </div>
          <div className="mt-5 border-t border-[#24201B]/10 pt-3">
            <p className="text-xs font-semibold text-[#5D554B]">Пример подсветки правильных ответов в чистовике:</p>
            <p className="mt-1 font-editorial text-base">
              {parseHighlight("Пр[[и]]вет, [[т]]ропинка, с[[о]]сна!").map((p, i) =>
                p.hi ? <span key={i} className="font-bold text-[#D4552D]">{p.text}</span> : <span key={i}>{p.text}</span>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
