"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";

function wavePath(baseY: number, amp: number, phase: number, liftBottom = true) {
  const y1 = baseY + Math.sin(phase) * amp;
  const y2 = baseY + Math.cos(phase * 1.1 + 0.8) * amp * 0.9;
  const y3 = baseY + Math.sin(phase * 0.85 + 2.1) * amp;
  const bottom = liftBottom ? 160 : 160;
  return `M0,${y1.toFixed(2)} C240,${(y1 - amp * 1.4).toFixed(2)} 360,${y2.toFixed(2)} 600,${y2.toFixed(2)} C840,${y2.toFixed(2)} 1040,${y3.toFixed(2)} 1200,${y3.toFixed(2)} C1310,${y3.toFixed(2)} 1390,${(y1 + 4).toFixed(2)} 1440,${y1.toFixed(2)} L1440,${bottom} L0,${bottom} Z`;
}

export function SiteFooter() {
  const oliveRef = useRef<SVGPathElement | null>(null);
  const orangeRef = useRef<SVGPathElement | null>(null);
  const inkRef = useRef<SVGPathElement | null>(null);

  useEffect(() => {
    let raf = 0;
    let lastY = window.scrollY;
    let velocity = 0;
    let amp = 8;
    let velAmp = 0;
    let phase = 0;

    const tick = () => {
      const y = window.scrollY;
      const dy = y - lastY;
      lastY = y;
      velocity = velocity * 0.78 + Math.abs(dy) * 0.22;
      phase += 0.016 + Math.min(velocity, 80) * 0.0012;

      // Spring target amplitude depends on scroll speed
      const targetAmp = Math.min(36, 7 + velocity * 0.85);
      const stiffness = 0.07;
      const damping = 0.82;
      velAmp += (targetAmp - amp) * stiffness;
      velAmp *= damping;
      amp += velAmp;

      if (oliveRef.current) oliveRef.current.setAttribute("d", wavePath(44, amp * 0.55, phase));
      if (orangeRef.current) orangeRef.current.setAttribute("d", wavePath(62, amp, phase * 1.15 + 1));
      if (inkRef.current) inkRef.current.setAttribute("d", wavePath(118, amp * 0.32, phase * 0.9 + 2));

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <footer className="mt-20" aria-label="Подвал сайта">
      <div style={{ background: "#F4EFE5" }}>
        <svg
          viewBox="0 0 1440 160"
          className="block h-[86px] w-full sm:h-[120px]"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path ref={oliveRef} fill="#5E6B3C" d={wavePath(44, 7, 0)} />
          <path ref={orangeRef} fill="#D4552D" d={wavePath(62, 7, 1)} />
          <path ref={inkRef} fill="#1F1C18" d={wavePath(118, 3, 2)} />
        </svg>
      </div>

      <div className="bg-[#1F1C18] pb-10 pt-4 text-[#F4EFE5]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D4552D] font-editorial text-2xl font-bold text-[#FFF6EA]">
                  Б
                </span>
                <div>
                  <p className="font-editorial text-3xl font-bold">Буквица</p>
                  <p className="font-mono-note text-[11px] uppercase tracking-[0.16em] text-[#E8B98E]">
                    Орфография · 6–9 классы
                  </p>
                </div>
              </div>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#C9C2B6]">
                Русская орфография как ремесло: правило понимают, слово проверяют, ошибку записывают в тетрадь и бережно возвращаются к ней — без зубрёжки на час и без страха перед красной ручкой.
              </p>
              <p className="mt-5 font-hand text-2xl text-[#E9B48C]">
                «Красиво писать — значит думать ясно».
              </p>
            </div>

            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
              <div>
                <p className="font-mono-note text-xs uppercase tracking-widest text-[#D99A78]">Учебник</p>
                <ul className="mt-3 space-y-2 text-sm text-[#E6DFD3]">
                  <li><Link className="hover:text-white" href="/rules">Все правила</Link></li>
                  <li><Link className="hover:text-white" href="/rules?grade=6">6 класс</Link></li>
                  <li><Link className="hover:text-white" href="/rules?grade=7">7 класс</Link></li>
                  <li><Link className="hover:text-white" href="/rules?grade=8">8 класс</Link></li>
                  <li><Link className="hover:text-white" href="/rules?grade=9">9 класс</Link></li>
                </ul>
              </div>
              <div>
                <p className="font-mono-note text-xs uppercase tracking-widest text-[#D99A78]">Практика</p>
                <ul className="mt-3 space-y-2 text-sm text-[#E6DFD3]">
                  <li><Link className="hover:text-white" href="/trainer">Быстрая тренировка</Link></li>
                  <li><Link className="hover:text-white" href="/exercises">Каталог упражнений</Link></li>
                  <li><Link className="hover:text-white" href="/texts">Тексты и диктанты</Link></li>
                  <li><Link className="hover:text-white" href="/mistakes">Работа над ошибками</Link></li>
                  <li><Link className="hover:text-white" href="/progress">Мой прогресс</Link></li>
                </ul>
              </div>
              <div>
                <p className="font-mono-note text-xs uppercase tracking-widest text-[#D99A78]">Подход</p>
                <ul className="mt-3 space-y-2 text-sm text-[#E6DFD3]">
                  <li><Link className="hover:text-white" href="/#methodology">Методика</Link></li>
                  <li><Link className="hover:text-white" href="/#daily">Вопрос дня</Link></li>
                  <li><Link className="hover:text-white" href="/login">Войти / Регистрация</Link></li>
                  <li><Link className="hover:text-white" href="/rules/new">Добавить правило</Link></li>
                  <li><Link className="hover:text-white" href="/texts/new">Написать диктант</Link></li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col justify-between gap-3 border-t border-white/10 pt-5 text-xs text-[#9F978B] sm:flex-row">
            <p>«Буквица» · Тренажёр русской орфографии для учеников 6–9 классов</p>
            <p>Правила · Упражнения · Диктанты · Работа над ошибками</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
