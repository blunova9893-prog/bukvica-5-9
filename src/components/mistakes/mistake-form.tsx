"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createMistakeAction, updateMistakeAction } from "@/lib/actions/practice";

export function MistakeForm({
  rulesList,
  initial,
  onSaved,
}: {
  rulesList: { id: number; title: string; grade: number }[];
  initial?: {
    id: number;
    word: string;
    wrongAnswer: string;
    ruleId: number | null;
    note: string;
    status: string;
  };
  onSaved?: () => void;
}) {
  const router = useRouter();
  const [word, setWord] = useState(initial?.word ?? "");
  const [wrongAnswer, setWrongAnswer] = useState(initial?.wrongAnswer ?? "");
  const [ruleId, setRuleId] = useState<number>(initial?.ruleId ?? 0);
  const [note, setNote] = useState(initial?.note ?? "");
  const [status, setStatus] = useState(initial?.status ?? "new");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    startTransition(async () => {
      const payload = { word, wrongAnswer, ruleId: ruleId || null, note, status };
      const res = initial
        ? await updateMistakeAction(initial.id, payload)
        : await createMistakeAction(payload);
      if (!res.ok) {
        setError(res.error || "Проверь поля формы.");
        return;
      }
      if (onSaved) onSaved();
      else router.push("/mistakes");
      router.refresh();
    });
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
        <p className="mt-1 text-xs text-[#8A8072]">Именно это слово будет проверяться, когда ты решаешь написать его по памяти.</p>
      </div>

      <div>
        <label htmlFor="mw-wrong" className="block text-sm font-semibold">Как оно было написано с ошибкой (необязательно)</label>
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
            onChange={(e) => setRuleId(Number(e.target.value))}
            className="mt-1.5 w-full rounded-xl border border-[#24201B]/20 bg-[#FBF8F1] px-3 py-3 text-xs"
          >
            <option value={0}>Без выбора правила</option>
            {rulesList.map((r) => (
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

      {error && (
        <p role="alert" className="rounded-2xl bg-[#F9E5DA] px-4 py-3 text-sm font-medium text-[#9A3414]">
          {error}
        </p>
      )}

      <button type="submit" disabled={pending} className="btn btn-orange px-6 py-3 text-sm">
        {pending ? "Сохраняем…" : initial ? "Сохранить изменения" : "Записать в тетрадь ошибок"}
      </button>
    </form>
  );
}
