"use client";

import Link from "next/link";
import { BarChart3, BookOpen, Award, Flame, Target, ArrowRight } from "lucide-react";
import { useStore } from "@/lib/store";
import { SaveRuleButton } from "@/components/save-rule-button";

const MODE_SHORT: Record<string, string> = {
  letter: "Буква",
  choice: "Написание",
  sort: "Столбцы",
  text: "Диктант",
  mistake: "Повторение",
};

const fmtShort = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Moscow",
});

const fmtDay = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "numeric", timeZone: "Europe/Moscow" });
const dayKeyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Moscow", year: "numeric", month: "2-digit", day: "2-digit" });

export default function ProgressPage() {
  const { attempts, mistakes, rules, savedIds, user } = useStore();

  const ruleMap = new Map(rules.map((r) => [r.id, r]));
  const totalAttempts = attempts.length;
  const correctAttempts = attempts.filter((a) => a.isCorrect).length;
  const accuracy = totalAttempts ? Math.round((correctAttempts / totalAttempts) * 100) : 0;

  const activeMistakes = mistakes.filter((m) => m.status !== "mastered").length;
  const masteredMistakes = mistakes.filter((m) => m.status === "mastered").length;

  const days: { key: string; label: string; count: number; ok: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = dayKeyFmt.format(d);
    days.push({ key, label: fmtDay.format(d), count: 0, ok: 0 });
  }
  for (const a of attempts) {
    const k = dayKeyFmt.format(new Date(a.createdAt));
    const bucket = days.find((d) => d.key === k);
    if (bucket) {
      bucket.count++;
      if (a.isCorrect) bucket.ok++;
    }
  }
  const maxDayCount = Math.max(1, ...days.map((d) => d.count));

  const daySet = new Set(attempts.map((a) => dayKeyFmt.format(new Date(a.createdAt))));
  let streak = 0;
  const todayKey = dayKeyFmt.format(new Date());
  let cursorOffset = daySet.has(todayKey) ? 0 : 1;
  while (daySet.has(dayKeyFmt.format(new Date(Date.now() - cursorOffset * 86400000)))) {
    streak++;
    cursorOffset++;
  }

  const gradeStats = [6, 7, 8, 9].map((g) => {
    const ruleIds = new Set(rules.filter((r) => r.grade === g).map((r) => r.id));
    const gAttempts = attempts.filter((a) => a.ruleId !== null && ruleIds.has(a.ruleId));
    const ok = gAttempts.filter((a) => a.isCorrect).length;
    return { grade: g, count: gAttempts.length, pct: gAttempts.length ? Math.round((ok / gAttempts.length) * 100) : 0 };
  });

  const ruleStats = rules
    .map((r) => {
      const rA = attempts.filter((a) => a.ruleId === r.id);
      const ok = rA.filter((a) => a.isCorrect).length;
      const errs = mistakes.filter((m) => m.ruleId === r.id && m.status !== "mastered").length;
      return {
        rule: r,
        count: rA.length,
        pct: rA.length ? Math.round((ok / rA.length) * 100) : null,
        openMistakes: errs,
      };
    })
    .filter((s) => s.count > 0 || s.openMistakes > 0)
    .sort((a, b) => b.openMistakes - a.openMistakes || (a.pct ?? 100) - (b.pct ?? 100))
    .slice(0, 4);

  const savedRules = rules.filter((r) => savedIds.includes(r.id));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono-note text-xs uppercase tracking-[0.2em] text-[#5E6B3C]">Статистика в localStorage браузера</p>
          <h1 className="mt-2 font-editorial text-4xl font-bold text-[#24201B] sm:text-6xl">Прогресс</h1>
          <p className="mt-2 text-base text-[#5D554B]">
            {user
              ? `${user.name} · ${user.role === "teacher" ? "учитель" : `${user.grade || 6} класс`}`
              : "Локальная тетрадь этого браузера — вход в аккаунт не обязателен"}
          </p>
        </div>
        <Link href="/trainer" className="btn btn-orange px-5 py-3 text-sm">Новая тренировка <ArrowRight className="h-4 w-4" /></Link>
      </div>

      {!user && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#5E6B3C]/25 bg-[#E9ECDD] px-4 py-3 text-xs text-[#354024]">
          <span>Хочешь хранить отдельные профили учеников в одном браузере или посмотреть заполненную демо-тетрадь? Загляни во «Вход»!</span>
          <Link href="/login" className="font-semibold text-[#B33E1B] underline">Перейти ко входу</Link>
        </div>
      )}

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="paper-card rounded-3xl p-5">
          <Target className="h-6 w-6 text-[#D4552D]" />
          <p className="mt-3 font-editorial text-5xl font-bold text-[#24201B]">{accuracy}%</p>
          <p className="mt-1 text-xs font-semibold text-[#5D554B]">Общая точность ответов</p>
        </div>
        <div className="paper-card rounded-3xl p-5">
          <BarChart3 className="h-6 w-6 text-[#5E6B3C]" />
          <p className="mt-3 font-editorial text-5xl font-bold text-[#24201B]">{totalAttempts}</p>
          <p className="mt-1 text-xs font-semibold text-[#5D554B]">Выполнено заданий</p>
        </div>
        <div className="paper-card rounded-3xl p-5">
          <Award className="h-6 w-6 text-[#D5A13A]" />
          <p className="mt-3 font-editorial text-5xl font-bold text-[#5E6B3C]">{masteredMistakes}</p>
          <p className="mt-1 text-xs font-semibold text-[#5D554B]">Слов освоено ({activeMistakes} в работе)</p>
        </div>
        <div className="paper-card rounded-3xl p-5">
          <Flame className="h-6 w-6 text-[#D4552D]" />
          <p className="mt-3 font-editorial text-5xl font-bold text-[#D4552D]">{streak}</p>
          <p className="mt-1 text-xs font-semibold text-[#5D554B]">Дней подряд практики</p>
        </div>
      </div>

      <div className="paper-card mt-8 rounded-[30px] p-6 sm:p-8">
        <h2 className="font-editorial text-2xl font-bold text-[#24201B]">Активность за последние 14 дней</h2>
        <div className="mt-6 flex items-end justify-between gap-1.5 border-b border-[#24201B]/15 pb-1 sm:gap-3" style={{ height: 180 }}>
          {days.map((d) => {
            const h = d.count ? Math.max(18, Math.round((d.count / maxDayCount) * 150)) : 6;
            const okH = d.count ? Math.round((d.ok / d.count) * h) : 0;
            return (
              <div key={d.key} className="flex flex-1 flex-col items-center justify-end self-end" style={{ height: "100%" }}>
                {d.count > 0 && <span className="mb-1 text-[10px] font-semibold text-[#5D554B]">{d.count}</span>}
                <div className="flex w-full max-w-[34px] flex-col justify-end overflow-hidden rounded-t-lg" style={{ height: `${h}px` }}>
                  <div className="w-full bg-[#D4552D]/75" style={{ height: `${Math.max(0, h - okH)}px` }} />
                  <div className="w-full bg-[#5E6B3C]" style={{ height: `${okH}px` }} />
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex justify-between text-[9px] text-[#8A8072] sm:text-[10px]">
          {days.map((d, i) => (
            <span key={d.key} className="flex-1 text-center">{i % 2 === 0 ? d.label : ""}</span>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[#5D554B]">
          <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-[#5E6B3C]" /> Верные ответы</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-[#D4552D]/75" /> С ошибкой</span>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="paper-card rounded-[30px] p-6 sm:p-8 lg:col-span-5">
          <h2 className="font-editorial text-2xl font-bold">Точность по классам</h2>
          <div className="mt-5 space-y-4">
            {gradeStats.map((g) => (
              <div key={g.grade}>
                <div className="flex justify-between text-xs font-semibold">
                  <span>{g.grade} класс</span>
                  <span className="text-[#5D554B]">{g.count ? `${g.pct}% (${g.count})` : "пока не тренировал"}</span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#ECE5D6]">
                  <div className="h-full rounded-full bg-[#5E6B3C]" style={{ width: `${g.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-7 flex flex-wrap gap-2">
            {[6, 7, 8, 9].map((g) => (
              <Link key={g} href={`/trainer?grade=${g}`} className="btn btn-paper px-3 py-1.5 text-xs">Тренировать {g} класс</Link>
            ))}
          </div>
        </div>

        <div className="paper-card rounded-[30px] p-6 sm:p-8 lg:col-span-7">
          <h2 className="font-editorial text-2xl font-bold">Что стоит подтянуть</h2>
          {ruleStats.length ? (
            <ul className="mt-5 space-y-3">
              {ruleStats.map((s) => (
                <li key={s.rule.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FBF8F1] p-4 ring-1 ring-[#24201B]/8">
                  <div>
                    <p className="font-editorial text-lg font-bold text-[#24201B]">{s.rule.title}</p>
                    <p className="text-xs text-[#5D554B]">
                      {s.pct !== null ? `Точность ${s.pct}% · решено ${s.count}` : "Пока нет решений"}
                      {s.openMistakes > 0 ? ` · ошибок в тетради: ${s.openMistakes}` : ""}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Link href={`/rules/${s.rule.slug}`} className="btn btn-paper px-3 py-1.5 text-xs">Правило</Link>
                    <Link href={`/trainer?rule=${s.rule.slug}`} className="btn btn-orange px-3 py-1.5 text-xs">Повторить</Link>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-[#5D554B]">Рекомендации появятся после первых заданий!</p>
          )}
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="paper-card rounded-[30px] p-6 sm:p-8 lg:col-span-5">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[#5E6B3C]" />
            <h2 className="font-editorial text-2xl font-bold">Мои закладки</h2>
          </div>
          {savedRules.length ? (
            <ul className="mt-5 space-y-2.5">
              {savedRules.map((rule) => (
                <li key={rule.id} className="flex items-center justify-between gap-2 rounded-2xl bg-[#FBF8F1] px-4 py-3 ring-1 ring-[#24201B]/8">
                  <Link href={`/rules/${rule.slug}`} className="font-semibold text-[#24201B] hover:text-[#D4552D]">
                    {rule.title} <span className="text-xs font-normal text-[#8A8072]">({rule.grade} кл.)</span>
                  </Link>
                  <SaveRuleButton ruleId={rule.id} small />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-[#5D554B]">Пока нет сохранённых правил — нажми «В закладки» на странице любого правила.</p>
          )}
        </div>

        <div className="paper-card rounded-[30px] p-6 sm:p-8 lg:col-span-7">
          <h2 className="font-editorial text-2xl font-bold">Последние попытки</h2>
          {attempts.length ? (
            <ul className="mt-4 divide-y divide-[#24201B]/8">
              {attempts.slice(0, 10).map((a) => {
                const r = a.ruleId ? ruleMap.get(a.ruleId) : undefined;
                return (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <div>
                      <span className={`mr-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${a.isCorrect ? "bg-[#5E6B3C]/15 text-[#354024]" : "bg-[#D4552D]/12 text-[#B33E1B]"}`}>
                        {a.isCorrect ? "Верно" : "Ошибка"}
                      </span>
                      <span className="font-semibold text-[#24201B]">{a.label || "Задание"}</span>
                      {r && <span className="ml-2 text-xs text-[#5E6B3C]">({r.title.slice(0, 34)})</span>}
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-[#8A8072]">
                      <span>{MODE_SHORT[a.mode] || a.mode}</span>
                      <span>{fmtShort.format(new Date(a.createdAt))}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-[#5D554B]">История появится после первых решённых заданий.</p>
          )}
        </div>
      </div>
    </div>
  );
}
