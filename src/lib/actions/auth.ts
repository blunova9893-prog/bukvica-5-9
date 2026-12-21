"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  createSession,
  destroySession,
  findUserByLogin,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";

export type ActionResult = { ok: boolean; error?: string };

export async function loginAction(input: {
  login: string;
  password: string;
}): Promise<ActionResult> {
  await ensureSeeded();
  const login = (input.login || "").trim().toLowerCase();
  const password = input.password || "";
  if (!login || !password) {
    return { ok: false, error: "Введи логин и пароль." };
  }
  const user = await findUserByLogin(login);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { ok: false, error: "Неверный логин или пароль. Проверь данные или войди в демо-аккаунт в один клик." };
  }
  await createSession(user.id);
  return { ok: true };
}

export async function registerAction(input: {
  name: string;
  login: string;
  password: string;
  grade: number;
}): Promise<ActionResult> {
  await ensureSeeded();
  const name = (input.name || "").trim();
  const login = (input.login || "").trim().toLowerCase();
  const password = input.password || "";
  const grade = Number(input.grade);

  if (name.length < 2) return { ok: false, error: "Напиши имя (минимум 2 буквы), чтобы мы знали, как тебя звать." };
  if (!/^[a-zа-яё0-9_-]{3,24}$/i.test(login)) {
    return { ok: false, error: "Логин — от 3 до 24 символов: буквы, цифры, дефис или подчёркивание, без пробелов." };
  }
  if (password.length < 6) return { ok: false, error: "Пароль должен быть не короче 6 символов." };
  if (![6, 7, 8, 9].includes(grade)) return { ok: false, error: "Выбери класс от 6 до 9." };

  const existing = await findUserByLogin(login);
  if (existing) return { ok: false, error: "Такой логин уже занят. Придумай другой или войди под ним." };

  const rows = await db
    .insert(users)
    .values({
      name,
      login,
      passwordHash: hashPassword(password),
      role: "student",
      grade,
    })
    .returning({ id: users.id });

  await createSession(rows[0].id);
  return { ok: true };
}

export async function quickDemoAction(role: "student" | "teacher"): Promise<ActionResult> {
  await ensureSeeded();
  const login = role === "teacher" ? "teacher" : "student";
  const found = await db.select().from(users).where(eq(users.login, login)).limit(1);
  if (!found[0]) return { ok: false, error: "Демо-аккаунт пока не создан. Попробуй ещё раз через пару секунд." };
  await createSession(found[0].id);
  return { ok: true };
}

export async function logoutAction(): Promise<ActionResult> {
  await destroySession();
  return { ok: true };
}
