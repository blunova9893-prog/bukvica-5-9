"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GraduationCap, Users, ArrowRight, KeyRound, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";

export function AuthForm({ nextUrl, initialSwitch }: { nextUrl: string; initialSwitch: boolean }) {
  const store = useStore();
  const router = useRouter();
  const [tab, setTab] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [grade, setGrade] = useState<number>(7);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setPending(true);
    const res =
      tab === "login"
        ? store.login(login, password)
        : store.register({ name, login, password, grade });
    setPending(false);
    if (!res.ok) {
      setError(res.error || "Что-то пошло не так. Попробуй ещё раз.");
      return;
    }
    router.push(nextUrl);
  }

  function demo(role: "student" | "teacher") {
    setError("");
    setPending(true);
    const res = store.quickDemo(role);
    setPending(false);
    if (!res.ok) {
      setError(res.error || "Демо-вход временно недоступен.");
      return;
    }
    const target = nextUrl !== "/progress" ? nextUrl : role === "teacher" ? "/exercises" : nextUrl;
    router.push(target);
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-12">
      {/* Left: notebook cover card with demo accounts */}
      <div className="lg:col-span-5">
        <p className="font-mono-note text-xs uppercase tracking-[0.2em] text-[#D4552D]">Личная тетрадь ученика</p>
        <h1 className="mt-3 font-editorial text-4xl font-bold leading-tight sm:text-5xl">
          Войди, и каждая ошибка будет работать на тебя
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#5D554B]">
          Без входа тренироваться тоже можно — просто ошибки и прогресс нигде не сохранятся. После входа у тебя появится собственная тетрадь работы над ошибками, закладки, свои правила, упражнения и тексты.
        </p>

        <div className="mt-7 space-y-3">
          <p className="font-semibold text-sm text-[#24201B]">Попробовать в один клик (без пароля):</p>

          <div className="paper-card rounded-3xl p-5">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#5E6B3C] text-white">
                <GraduationCap className="h-6 w-6" />
              </span>
              <div className="flex-1">
                <p className="font-editorial text-xl font-bold">Ученик — Алёна, 8 класс</p>
                <p className="mt-1 text-xs leading-relaxed text-[#5D554B]">
                  В аккаунте уже есть слова в работе над ошибками и статистика за 2 недели. Можно всё редактировать и удалять, добавлять свои слова, правила, упражнения и тексты.
                </p>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => demo("student")}
                  className="btn btn-olive mt-3 px-4 py-2 text-xs"
                >
                  Войти учеником <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="paper-card rounded-3xl p-5">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#D4552D] text-white">
                <Users className="h-6 w-6" />
              </span>
              <div className="flex-1">
                <p className="font-editorial text-xl font-bold">Учитель — Марина Владимировна</p>
                <p className="mt-1 text-xs leading-relaxed text-[#5D554B]">
                  Роль учителя позволяет редактировать и удалять любые материалы справочника (не только свои), пополнять правила, создавать упражнения в 3 режимах и свои тексты-диктанты.
                </p>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => demo("teacher")}
                  className="btn btn-orange mt-3 px-4 py-2 text-xs"
                >
                  Войти учителем <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <p className="font-hand text-2xl text-[#5E6B3C]">Логины и пароли для входа вручную:</p>
          <div className="rounded-2xl border border-[#24201B]/10 bg-[#FBF8F1] px-4 py-3 font-mono-note text-xs text-[#5D554B]">
            student / student123 · teacher / teacher123
          </div>
        </div>
      </div>

      {/* Right: classic login/register form */}
      <div className="lg:col-span-7">
        <div className="notebook-sheet paper-card rounded-[32px] p-6 sm:p-10 sm:pl-20">
          <div className="flex items-center gap-3">
            <KeyRound className="h-5 w-5 text-[#D4552D]" />
            <span className="font-mono-note text-xs uppercase tracking-widest text-[#5D554B]">
              {initialSwitch ? "Переключить аккаунт" : "Вход в аккаунт"}
            </span>
          </div>

          <div className="mt-5 inline-flex rounded-full bg-[#EBE3D2] p-1">
            <button
              type="button"
              onClick={() => { setTab("login"); setError(""); }}
              className={`rounded-full px-5 py-2 text-sm font-semibold transition-all ${
                tab === "login" ? "bg-[#FBF8F1] text-[#24201B] shadow-sm" : "text-[#5D554B]"
              }`}
            >
              Вход
            </button>
            <button
              type="button"
              onClick={() => { setTab("register"); setError(""); }}
              className={`rounded-full px-5 py-2 text-sm font-semibold transition-all ${
                tab === "register" ? "bg-[#FBF8F1] text-[#24201B] shadow-sm" : "text-[#5D554B]"
              }`}
            >
              Регистрация
            </button>
          </div>

          <h2 className="mt-6 font-editorial text-3xl font-bold">
            {tab === "login" ? "Рады видеть тебя снова" : "Заведём свою тетрадь?"}
          </h2>

          <form onSubmit={submit} className="mt-6 space-y-4">
            {tab === "register" && (
              <div>
                <label htmlFor="reg-name" className="block text-sm font-semibold text-[#24201B]">
                  Как тебя звать
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Например, Иван Петров"
                  className="mt-1.5 w-full rounded-2xl border border-[#24201B]/20 bg-[#FBF8F1] px-4 py-3 text-base text-[#24201B] focus:border-[#D4552D] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-login" className="block text-sm font-semibold text-[#24201B]">
                Логин
              </label>
              <input
                id="auth-login"
                type="text"
                autoComplete="username"
                required
                value={login}
                onChange={(e) => setLogin(e.target.value)}
                placeholder="ivan или student"
                className="mt-1.5 w-full rounded-2xl border border-[#24201B]/20 bg-[#FBF8F1] px-4 py-3 text-base text-[#24201B] focus:border-[#D4552D] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="auth-pass" className="block text-sm font-semibold text-[#24201B]">
                Пароль
              </label>
              <input
                id="auth-pass"
                type="password"
                autoComplete={tab === "login" ? "current-password" : "new-password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={tab === "register" ? "Не меньше 6 символов" : "Твой пароль"}
                className="mt-1.5 w-full rounded-2xl border border-[#24201B]/20 bg-[#FBF8F1] px-4 py-3 text-base text-[#24201B] focus:border-[#D4552D] focus:outline-none"
              />
            </div>

            {tab === "register" && (
              <div>
                <span className="block text-sm font-semibold text-[#24201B]">В каком ты классе?</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[6, 7, 8, 9].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGrade(g)}
                      className={`rounded-full px-4 py-2 text-sm font-semibold transition-all ${
                        grade === g
                          ? "bg-[#D4552D] text-white shadow-[0_2px_0_#B33E1B]"
                          : "border border-[#24201B]/20 bg-[#FBF8F1] text-[#24201B]"
                      }`}
                    >
                      {g} класс
                    </button>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <p role="alert" className="rounded-2xl border border-[#D4552D]/30 bg-[#F9E5DA] px-4 py-3 text-sm text-[#9A3414]">
                {error}
              </p>
            )}

            <button type="submit" disabled={pending} className="btn btn-orange w-full py-3.5 text-base">
              {pending ? "Секунду…" : tab === "login" ? "Войти в тетрадь" : "Создать аккаунт и войти"}
            </button>
          </form>

          <p className="mt-5 flex items-center gap-2 text-xs text-[#8A8072]">
            <Sparkles className="h-3.5 w-3.5 text-[#D5A13A]" />
            Без базы данных и сервера: аккаунты, пароли-хеши и прогресс хранятся только в localStorage вашего браузера.
          </p>
        </div>
      </div>
    </div>
  );
}
