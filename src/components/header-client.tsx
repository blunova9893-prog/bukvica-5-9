"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X, LogOut, BookOpen, Dumbbell, FileText, RotateCcw, BarChart3 } from "lucide-react";
import type { SessionUser } from "@/lib/auth";
import { logoutAction } from "@/lib/actions/auth";

const NAV = [
  { href: "/rules", label: "Правила", icon: BookOpen },
  { href: "/exercises", label: "Упражнения", icon: Dumbbell },
  { href: "/texts", label: "Тексты", icon: FileText },
  { href: "/mistakes", label: "Ошибки", fullLabel: "Работа над ошибками", icon: RotateCcw },
  { href: "/progress", label: "Прогресс", icon: BarChart3 },
];

export function HeaderClient({
  user,
  mistakeCount,
}: {
  user: SessionUser | null;
  mistakeCount: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  function signOut() {
    startTransition(async () => {
      await logoutAction();
      setOpen(false);
      router.push("/");
      router.refresh();
    });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#24201B]/10 bg-[#F4EFE5]/92 backdrop-blur-md">
      <div className="mx-auto flex h-[74px] max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-3" onClick={() => setOpen(false)}>
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D4552D] p-0.5 shadow-[0_2px_0_#B33E1B] transition-transform group-hover:rotate-[-4deg]">
            <span className="flex h-full w-full items-center justify-center rounded-[10px] border border-[#FFF4E6]/60 font-editorial text-2xl font-bold text-[#FFF8EE]">
              Б
            </span>
          </span>
          <span className="leading-tight">
            <span className="block font-editorial text-[23px] font-bold tracking-tight text-[#24201B]">
              Буквица
            </span>
            <span className="block font-mono-note text-[10px] uppercase tracking-[0.14em] text-[#5D554B]">
              орфография 6–9 классов
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Основная навигация">
          {NAV.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-3.5 py-2 text-[14px] font-medium transition-colors ${
                  active
                    ? "bg-[#24201B] text-[#FBF8F1]"
                    : "text-[#24201B] hover:bg-[#24201B]/6"
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  {item.href === "/mistakes" ? item.fullLabel : item.label}
                  {item.href === "/mistakes" && mistakeCount > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                        active ? "bg-[#D4552D] text-white" : "bg-[#D4552D]/15 text-[#B33E1B]"
                      }`}
                    >
                      {mistakeCount}
                    </span>
                  )}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          {user ? (
            <>
              <Link
                href="/progress"
                className="flex items-center gap-2.5 rounded-full border border-[#24201B]/14 bg-[#FBF8F1] py-1.5 pl-1.5 pr-3.5 transition-colors hover:border-[#5E6B3C]"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#5E6B3C] text-sm font-bold text-[#FBF8F1]">
                  {user.name.trim()[0]?.toUpperCase()}
                </span>
                <span className="text-left leading-tight">
                  <span className="block max-w-[110px] truncate text-xs font-semibold text-[#24201B]">
                    {user.name.split(" ")[0]}
                  </span>
                  <span className="block text-[10px] text-[#5D554B]">
                    {user.role === "teacher" ? "Учитель" : `${user.grade || ""} класс`}
                  </span>
                </span>
              </Link>
              <button
                onClick={signOut}
                disabled={pending}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#24201B]/14 text-[#5D554B] transition-colors hover:border-[#D4552D] hover:text-[#D4552D]"
                title="Выйти из аккаунта"
                aria-label="Выйти из аккаунта"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="btn btn-paper px-4 py-2 text-sm">
                Войти
              </Link>
              <Link href="/trainer" className="btn btn-orange px-4 py-2 text-sm">
                Тренироваться
              </Link>
            </>
          )}
        </div>

        <button
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#24201B]/15 bg-[#FBF8F1] md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? "Закрыть меню" : "Открыть меню"}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-[#24201B]/10 bg-[#F4EFE5] px-4 pb-5 pt-3 shadow-lg md:hidden">
          <div className="grid grid-cols-2 gap-2">
            {NAV.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-2 rounded-2xl border px-3 py-3 text-sm font-medium ${
                    isActive(item.href)
                      ? "border-[#24201B] bg-[#24201B] text-[#FBF8F1]"
                      : "border-[#24201B]/12 bg-[#FBF8F1] text-[#24201B]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#24201B]/10 pt-3">
            {user ? (
              <>
                <div className="text-xs text-[#5D554B]">
                  <span className="font-semibold text-[#24201B]">{user.name}</span> ·{" "}
                  {user.role === "teacher" ? "учитель" : `${user.grade || ""} класс`}
                </div>
                <button onClick={signOut} disabled={pending} className="btn btn-paper px-3 py-1.5 text-xs">
                  Выйти
                </button>
              </>
            ) : (
              <div className="flex w-full gap-2">
                <Link href="/login" onClick={() => setOpen(false)} className="btn btn-paper flex-1 py-2 text-sm">
                  Войти
                </Link>
                <Link href="/trainer" onClick={() => setOpen(false)} className="btn btn-orange flex-1 py-2 text-sm">
                  Тренироваться
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
