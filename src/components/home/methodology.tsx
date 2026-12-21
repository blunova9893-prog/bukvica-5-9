"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

const STEPS = [
  {
    num: "01",
    title: "Правило понимают, а не заучивают",
    text: "В справочнике каждое правило объяснено живым языком, а орфограммы в примерах выделены цветом. Ты видишь причину — почему здесь «о», а там «а», почему НЕ сближается с причастием, а с глаголом уходит в сторону.",
    tag: "Справочник",
  },
  {
    num: "02",
    title: "Одно правило смотрят с трёх сторон",
    text: "Вставка буквы проверяет узнавание, выбор написания тренирует внимание к пробелам и буквам целиком, а разнесение по столбцам собирает слова в систему. Слова запоминаются в связях, а не поодиночке.",
    tag: "3 режима практики",
  },
  {
    num: "03",
    title: "Ошибка записывается — и работает",
    text: "Каждое слово, в котором ты ошибся в упражнении или в диктанте, аккуратно падает в «Работу над ошибками». Там рядом лежат твой вариант, правильное написание, правило и твоя личная заметка.",
    tag: "Тетрадь ошибок",
  },
  {
    num: "04",
    title: "Возвращаемся вовремя, а не всё сразу",
    text: "Чтобы слово стало «Освоенным», его нужно написать верно два раза подряд по памяти — вводом с клавиатуры, а не просто угадать из списка. Между попытками — небольшая пауза. Так знание держится месяцами.",
    tag: "Письмо по памяти",
  },
];

const HEADLINE_1 = "Пиши понимая,";
const HEADLINE_2 = "а не наугад";

function hashOffsets(str: string) {
  return Array.from(str).map((ch, i) => {
    if (ch === " ") return { dx: 0, dy: 0, dr: 0, delay: 0 };
    const h = (i * 73 + str.length * 19 + ch.charCodeAt(0) * 13) % 120;
    const dx = ((h % 17) - 8) * 9;
    const dy = ((h % 11) - 5) * 14 - 20;
    const dr = ((h % 13) - 6) * 11;
    return { dx, dy, dr, delay: i * 32 };
  });
}

export function MethodologySection() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [assembled, setAssembled] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setAssembled(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const off1 = hashOffsets(HEADLINE_1);
  const off2 = hashOffsets(HEADLINE_2);

  const renderWord = (text: string, offsets: ReturnType<typeof hashOffsets>, accent = false, offsetBase = 0) => (
    <span className={`inline-block whitespace-nowrap ${accent ? "text-[#D4552D]" : ""}`}>
      {Array.from(text).map((ch, i) =>
        ch === " " ? (
          <span key={i} className="inline-block w-3 sm:w-5" />
        ) : (
          <span
            key={i}
            className="assemble-letter"
            style={
              {
                "--dx": `${offsets[i].dx}px`,
                "--dy": `${offsets[i].dy}px`,
                "--dr": `${offsets[i].dr}deg`,
                "--delay": `${offsets[i].delay + offsetBase}ms`,
              } as React.CSSProperties
            }
          >
            {ch}
          </span>
        )
      )}
    </span>
  );

  return (
    <section id="methodology" className="border-t border-[#24201B]/10 bg-[#EFE8DA] py-20 sm:py-28">
      <div ref={ref} className="mx-auto max-w-6xl px-4 sm:px-6">
        <p className="font-mono-note text-xs uppercase tracking-[0.2em] text-[#5E6B3C]">Методика «Буквицы»</p>
        <h2
          className="assemble-word mt-4 font-editorial text-4xl font-bold leading-[1.08] tracking-tight text-[#24201B] sm:text-6xl md:text-7xl"
          data-assembled={assembled}
        >
          {renderWord(HEADLINE_1, off1)}{" "}
          <span className="text-[#D4552D]">{renderWord(HEADLINE_2, off2, true, 300)}</span>
        </h2>

        <p className="mt-6 max-w-3xl text-lg leading-relaxed text-[#5D554B]">
          У орфографии нет маленьких побед без системы. Поэтому мы собрали четыре простых шага, которые хорошо работают у учеников 6–9 классов — спокойно, по 10–15 минут в день, без испуга перед «двойкой».
        </p>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <div key={s.num} className="paper-card rounded-[26px] p-6">
              <div className="flex items-center justify-between">
                <span className="font-editorial text-4xl font-bold text-[#D4552D]">{s.num}</span>
                <span className="rounded-full bg-[#ECE5D6] px-3 py-1 text-[11px] font-semibold text-[#5D554B]">{s.tag}</span>
              </div>
              <h3 className="mt-4 font-editorial text-xl font-bold leading-snug text-[#24201B]">{s.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-[#5D554B]">{s.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-6 rounded-[28px] bg-[#FBF8F1] p-7 sm:flex-row sm:items-center sm:p-9">
          <div>
            <p className="font-hand text-3xl text-[#5E6B3C]">Красная ручка может быть доброй</p>
            <p className="mt-1 max-w-xl text-sm text-[#5D554B]">
              Мы не ставим оценки за попытки. Ошибка — это просто сигнал: «сюда стоит вернуться ещё раз». Войди, чтобы твои слова и прогресс бережно сохранялись.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/login" className="btn btn-orange px-5 py-3 text-sm">
              Войти или создать аккаунт
            </Link>
            <Link href="/trainer" className="btn btn-paper px-5 py-3 text-sm">
              Просто попробовать
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
