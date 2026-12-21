"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Type, SplitSquareHorizontal, Columns3 } from "lucide-react";

const MODES_CARDS = [
  {
    id: "letter",
    icon: Type,
    accent: "#D4552D",
    bg: "bg-[#FBF8F1]",
    title: "Вставь букву",
    tagline: "Проверочные слова и чередования",
    text: "Видишь всё предложение и слово с пропуском — вспоминаешь проверочное или правило корня и выбираешь букву.",
    sample: "В лесу шумела с…сна?",
    chips: ["е", "и", "я"],
    href: "/trainer?mode=letter",
    cta: "Вставлять буквы",
  },
  {
    id: "choice",
    icon: SplitSquareHorizontal,
    accent: "#5E6B3C",
    bg: "bg-[#F5F6EE]",
    title: "Выбери написание",
    tagline: "Слитно, раздельно, дефис и ловушки",
    text: "Несколько готовых вариантов одного слова или словосочетания: читаешь контекст и находишь единственный верный.",
    sample: "Он сказал это … серьёзно",
    chips: ["приоткрыть", "не смотря", "то же"],
    href: "/trainer?mode=choice",
    cta: "Выбирать написание",
  },
  {
    id: "sort",
    icon: Columns3,
    accent: "#B3831F",
    bg: "bg-[#FBF6E9]",
    title: "Разнеси по столбцам",
    tagline: "Видеть систему и исключения",
    text: "Раскладываешь слова по двум или трём колонкам. Так память сразу строит таблицу — не отдельные слова, а закономерность.",
    sample: "лаг / лож, О / А, Н / НН",
    chips: ["ПРИ-", "ПРЕ-"],
    href: "/trainer?mode=sort",
    cta: "Раскладывать по столбцам",
  },
];

export function TrainingFan() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.22 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="font-mono-note text-xs uppercase tracking-[0.18em] text-[#D4552D]">Тренировка тремя способами</p>
          <h2 className="mt-2 font-editorial text-4xl font-bold tracking-tight sm:text-5xl">
            Три листа из одной тетради
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-[#5D554B]">
          Одно и то же правило крепче держится в памяти, когда ты используешь его по-разному: вставляешь букву, сравниваешь варианты и раскладываешь слова.
        </p>
      </div>

      <div ref={ref} className="mt-12 grid gap-7 md:grid-cols-3 md:gap-6">
        {MODES_CARDS.map((m, i) => {
          const Icon = m.icon;
          // Initial folded fan (stacked like closed paper fan sheets), then spreads out on scroll into view
          const closedTransform = `translateY(${i * 14}px) translateX(${(i - 1) * 30}px) rotate(${(i - 1) * 9}deg) scale(0.95)`;
          const openTransform = `translateY(0) translateX(0) rotate(${i === 0 ? -2 : i === 2 ? 2 : 0}deg) scale(1)`;

          return (
            <div
              key={m.id}
              className={`${m.bg} paper-card flex flex-col rounded-[28px] p-7 transition-all duration-[900ms] ease-[cubic-bezier(0.2,1.2,0.32,1)] hover:!rotate-0 hover:-translate-y-2 sm:p-8`}
              style={{
                transform: visible ? openTransform : closedTransform,
                opacity: visible ? 1 : 0.35,
                transitionDelay: `${i * 130}ms`,
                zIndex: i === 1 ? 3 : i,
              }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-sm"
                  style={{ background: m.accent }}
                >
                  <Icon className="h-6 w-6" />
                </span>
                <span className="font-mono-note text-xs uppercase tracking-widest text-[#8A8072]">Режим 0{i + 1}</span>
              </div>

              <h3 className="mt-6 font-editorial text-3xl font-bold text-[#24201B]">{m.title}</h3>
              <p className="mt-1 text-sm font-semibold" style={{ color: m.accent }}>
                {m.tagline}
              </p>
              <p className="mt-4 flex-1 text-[15px] leading-relaxed text-[#5D554B]">{m.text}</p>

              <div className="notebook-sheet mt-6 rounded-2xl border border-[#24201B]/10 p-4 pl-12">
                <p className="font-editorial text-lg font-semibold text-[#24201B]">{m.sample}</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {m.chips.map((c) => (
                    <span
                      key={c}
                      className="rounded-full bg-[#FBF8F1] px-3 py-1 text-xs font-semibold text-[#5D554B] shadow-sm ring-1 ring-[#24201B]/12"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              <Link href={m.href} className="btn mt-6 w-full py-3 text-sm text-white" style={{ background: m.accent }}>
                {m.cta} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}
