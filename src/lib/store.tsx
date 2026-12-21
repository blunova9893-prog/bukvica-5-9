"use client";

import Link from "next/link";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
  type ReactNode,
} from "react";
import {
  CATALOG_RULES,
  CATALOG_EXERCISES,
  CATALOG_TEXTS,
  DEMO_USER_ID,
  DEMO_TEACHER_ID,
  GUEST_ID,
  ruleIdBySlug,
} from "@/data/catalog";
import { TOPIC_NAMES, parseDictation, stripMarkup, slugify } from "@/data/taxonomy";
import type {
  AttemptRecord,
  MistakeRecord,
  MistakeStatus,
  RuleItem,
  ExerciseItem,
  SortItem,
  StoredUser,
  SessionUser,
  TextItem,
  UserRole,
} from "@/lib/types";

const STORAGE_KEY = "bukvitsa_local_store_v1";

// Deterministic local hash for localStorage-only profiles (no server needed)
export function hashLocalPassword(password: string, salt: string): string {
  const s = `${salt}::${password}::bukvitsa-local`;
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x5bd1e995);
  }
  return `${(h1 >>> 0).toString(16)}${(h2 >>> 0).toString(16)}`;
}

function makeId(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export type NewRuleInput = {
  title: string;
  topic: string;
  grade: number;
  summary: string;
  body: string;
  examples: string[];
  exceptions: string;
  mnemonic: string;
};

export type NewExerciseInput = {
  mode: "letter" | "choice" | "sort";
  ruleId: string | null;
  grade: number;
  prompt: string;
  instruction: string;
  options: string[];
  answerIndex: number;
  sortItems: SortItem[];
  explanation: string;
  hint: string;
  word: string;
};

export type NewTextInput = {
  title: string;
  grade: number;
  topic: string;
  ruleId: string | null;
  description: string;
  source: string;
  content: string;
};

export type NewMistakeInput = {
  word: string;
  wrongAnswer: string;
  ruleId: string | null;
  note: string;
  status?: string;
};

export type WrongPartInput = {
  word: string;
  wrongAnswer: string;
  correctAnswer: string;
  promptSnapshot?: string;
  explanation?: string;
};

type PersistedState = {
  version: 1;
  users: StoredUser[];
  sessionUserId: string | null;
  customRules: RuleItem[];
  editedRules: Record<string, RuleItem>;
  deletedRuleIds: string[];
  customExercises: ExerciseItem[];
  editedExercises: Record<string, ExerciseItem>;
  deletedExerciseIds: string[];
  customTexts: TextItem[];
  editedTexts: Record<string, TextItem>;
  deletedTextIds: string[];
  mistakes: MistakeRecord[];
  attempts: AttemptRecord[];
  savedRuleIds: Record<string, string[]>;
};

function buildDemoData() {
  const now = Date.now();
  const demoMistakesSpecs = [
    { slug: "bezudarnye-v-korne", word: "гора", wrong: "гара", status: "new", note: "Проверочное слово — горы, буква О ударная.", daysAgo: 0 },
    { slug: "bezudarnye-v-korne", word: "трава", wrong: "трова", status: "learning", note: "Проверяю словом «травы» — буква А.", daysAgo: 1 },
    { slug: "bezudarnye-v-korne", word: "страна", wrong: "строна", status: "mastered", note: "Страны — пишем А.", daysAgo: 5 },
    { slug: "lag-lozh", word: "положить", wrong: "полажить", status: "learning", note: "Перед Ж пишем О: положить.", daysAgo: 2 },
    { slug: "pristavki-z-s", word: "беспечный", wrong: "безпечный", status: "new", note: "После приставки П — глухой, значит БЕС-.", daysAgo: 0 },
    { slug: "pre-i-pri", word: "приоткрыть", wrong: "преоткрыть", status: "learning", note: "Открыть немного — неполнота действия → ПРИ-.", daysAgo: 3 },
    { slug: "myagkiy-znak-posle-shipyashchikh", word: "ночь", wrong: "ноч", status: "new", note: "Ночь — 3-е склонение, мягкий знак обязателен.", daysAgo: 0 },
    { slug: "n-i-nn-v-prilagatelnykh", word: "гусиный", wrong: "гусинный", status: "learning", note: "Суффикс -ин- с одной Н.", daysAgo: 2 },
    { slug: "soedinitelnye-o-i-e", word: "пароход", wrong: "парехот", status: "mastered", note: "Пар + ход, соединительная О.", daysAgo: 8 },
    { slug: "mok-mak-i-drugie", word: "мокнуть", wrong: "макнуть", status: "new", note: "Промокает от дождя — состояние, корень МОК с О.", daysAgo: 0 },
    { slug: "ortograficheskij-slovar-oge", word: "чувство", wrong: "чуство", status: "learning", note: "Проговариваю букву В про себя: чуВство.", daysAgo: 4 },
  ];

  const mistakes: MistakeRecord[] = demoMistakesSpecs.map((s, i) => {
    const rId = ruleIdBySlug(s.slug);
    const ex = CATALOG_EXERCISES.find((e) => e.ruleId === rId && e.word === s.word) ??
      CATALOG_EXERCISES.find((e) => e.word === s.word);
    const created = new Date(now - s.daysAgo * 86400000).toISOString();
    return {
      id: `dm-${i + 1}`,
      userId: DEMO_USER_ID,
      ruleId: rId,
      exerciseId: ex?.id ?? null,
      textId: null,
      word: s.word,
      plainWord: s.word,
      wrongAnswer: s.wrong,
      correctAnswer: s.word,
      promptSnapshot: ex?.prompt ?? "",
      note: s.note,
      status: s.status as MistakeStatus,
      source: "exercise",
      errorCount: s.status === "mastered" ? 2 : 1,
      correctStreak: s.status === "mastered" ? 3 : 0,
      createdAt: created,
      nextReviewAt: created,
    };
  });

  const attempts: AttemptRecord[] = [];
  let seed = 42;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let day = 13; day >= 0; day--) {
    const perDay = day === 0 ? 6 : day % 3 === 1 ? 0 : 3 + Math.floor(rand() * 5);
    for (let k = 0; k < perDay; k++) {
      const ex = CATALOG_EXERCISES[Math.floor(rand() * CATALOG_EXERCISES.length)];
      attempts.push({
        id: `da-${day}-${k}`,
        userId: DEMO_USER_ID,
        exerciseId: ex.id,
        ruleId: ex.ruleId,
        mode: ex.mode,
        isCorrect: rand() < 0.8,
        label: ex.word,
        createdAt: new Date(now - day * 86400000 - (k + 1) * 1900000).toISOString(),
      });
    }
  }
  return { mistakes, attempts };
}

function makeDefaultState(): PersistedState {
  const nowIso = new Date().toISOString();
  const demoData = buildDemoData();
  return {
    version: 1,
    users: [
      {
        id: DEMO_USER_ID,
        name: "Алёна Соколова",
        login: "student",
        passwordHash: hashLocalPassword("student123", "student"),
        role: "student",
        grade: 8,
        createdAt: nowIso,
      },
      {
        id: DEMO_TEACHER_ID,
        name: "Марина Владимировна",
        login: "teacher",
        passwordHash: hashLocalPassword("teacher123", "teacher"),
        role: "teacher",
        grade: null,
        createdAt: nowIso,
      },
    ],
    sessionUserId: null,
    customRules: [],
    editedRules: {},
    deletedRuleIds: [],
    customExercises: [],
    editedExercises: {},
    deletedExerciseIds: [],
    customTexts: [],
    editedTexts: {},
    deletedTextIds: [],
    mistakes: demoData.mistakes,
    attempts: demoData.attempts,
    savedRuleIds: {},
  };
}

type SaveResult = { ok: boolean; error?: string; id?: string; slug?: string; needLogin?: boolean };

export type StoreContextValue = {
  isHydrated: boolean;
  user: SessionUser | null;
  ownerId: string;
  login: (login: string, password: string) => { ok: boolean; error?: string };
  register: (input: { name: string; login: string; password: string; grade: number }) => { ok: boolean; error?: string };
  quickDemo: (role: UserRole) => { ok: boolean; error?: string };
  logout: () => void;

  rules: RuleItem[];
  exercises: ExerciseItem[];
  texts: TextItem[];

  createRule: (input: NewRuleInput) => SaveResult;
  updateRule: (id: string, input: NewRuleInput) => SaveResult;
  deleteRule: (id: string) => SaveResult;
  duplicateRule: (id: string) => SaveResult;

  createExercise: (input: NewExerciseInput) => SaveResult;
  updateExercise: (id: string, input: NewExerciseInput) => SaveResult;
  deleteExercise: (id: string) => SaveResult;
  duplicateExercise: (id: string) => SaveResult;

  createText: (input: NewTextInput) => SaveResult;
  updateText: (id: string, input: NewTextInput) => SaveResult;
  deleteText: (id: string) => SaveResult;
  duplicateText: (id: string) => SaveResult;

  mistakes: MistakeRecord[];
  attempts: AttemptRecord[];
  savedIds: string[];
  toggleSaveRule: (ruleId: string) => boolean;

  createMistake: (input: NewMistakeInput) => SaveResult;
  updateMistake: (id: string, input: NewMistakeInput) => SaveResult;
  deleteMistake: (id: string) => SaveResult;
  practiceMistake: (id: string, typed: string) => {
    ok: boolean;
    error?: string;
    isCorrect?: boolean;
    plainWord?: string;
    status?: string;
    correctStreak?: number;
  };

  recordExerciseResult: (input: {
    exerciseId: string | null;
    ruleId: string | null;
    mode: string;
    isCorrect: boolean;
    label: string;
    wrongParts: WrongPartInput[];
  }) => void;

  recordDictationResult: (input: {
    textId: string;
    ruleId: string | null;
    totalGaps: number;
    correctCount: number;
    wrongItems: { fullWord: string; userWord: string; answer: string; context: string }[];
  }) => { saved: number };
};

const StoreContext = createContext<StoreContextValue | null>(null);

function canEditLocal(user: SessionUser | null, authorId: string | null | undefined): boolean {
  if (!user) return false;
  if (user.role === "teacher") return true;
  if (authorId === null || authorId === undefined) return false;
  return authorId === user.id;
}

export function LocalStoreProvider({ children }: { children: ReactNode }) {
  const defaultState = useMemo(() => makeDefaultState(), []);
  const [state, setState] = useState<PersistedState>(defaultState);
  const [isHydrated, setIsHydrated] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  const commit = useCallback((updater: (prev: PersistedState) => PersistedState) => {
    const next = updater(stateRef.current);
    stateRef.current = next;
    setState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (e) {
      console.warn("Не удалось записать в localStorage:", e);
    }
    return next;
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedState;
        if (parsed && parsed.version === 1) {
          const merged: PersistedState = {
            ...makeDefaultState(),
            ...parsed,
            users: Array.isArray(parsed.users) && parsed.users.length ? parsed.users : makeDefaultState().users,
          };
          stateRef.current = merged;
          setState(merged);
        }
      }
    } catch (e) {
      console.warn("Ошибка чтения localStorage:", e);
    }
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        const next = JSON.parse(e.newValue) as PersistedState;
        stateRef.current = next;
        setState(next);
      } catch {
        // ignore malformed storage from other tab
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const user = useMemo<SessionUser | null>(() => {
    const found = state.users.find((u) => u.id === state.sessionUserId);
    if (!found) return null;
    return { id: found.id, name: found.name, login: found.login, role: found.role, grade: found.grade };
  }, [state.users, state.sessionUserId]);

  const ownerId = user?.id ?? GUEST_ID;

  // Derived merged collections
  const rules = useMemo<RuleItem[]>(() => {
    const base = CATALOG_RULES.filter((r) => !state.deletedRuleIds.includes(r.id)).map(
      (r) => state.editedRules[r.id] ?? r
    );
    const custom = state.customRules.filter((r) => !state.deletedRuleIds.includes(r.id));
    return [...base, ...custom].sort((a, b) => {
      if (a.grade !== b.grade) return a.grade - b.grade;
      const ca = a.authorId === null ? 0 : 1;
      const cb = b.authorId === null ? 0 : 1;
      return ca - cb;
    });
  }, [state.deletedRuleIds, state.editedRules, state.customRules]);

  const exercises = useMemo<ExerciseItem[]>(() => {
    const base = CATALOG_EXERCISES.filter((e) => !state.deletedExerciseIds.includes(e.id)).map(
      (e) => state.editedExercises[e.id] ?? e
    );
    const custom = state.customExercises.filter((e) => !state.deletedExerciseIds.includes(e.id));
    return [...base, ...custom].sort((a, b) => {
      if (a.grade !== b.grade) return a.grade - b.grade;
      return a.id.localeCompare(b.id);
    });
  }, [state.deletedExerciseIds, state.editedExercises, state.customExercises]);

  const texts = useMemo<TextItem[]>(() => {
    const base = CATALOG_TEXTS.filter((t) => !state.deletedTextIds.includes(t.id)).map(
      (t) => state.editedTexts[t.id] ?? t
    );
    const custom = state.customTexts.filter((t) => !state.deletedTextIds.includes(t.id));
    return [...base, ...custom].sort((a, b) => {
      if (a.grade !== b.grade) return a.grade - b.grade;
      return a.id.localeCompare(b.id);
    });
  }, [state.deletedTextIds, state.editedTexts, state.customTexts]);

  const mistakes = useMemo(() => state.mistakes.filter((m) => m.userId === ownerId), [state.mistakes, ownerId]);
  const attempts = useMemo(
    () => state.attempts.filter((a) => a.userId === ownerId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [state.attempts, ownerId]
  );
  const savedIds = useMemo(() => state.savedRuleIds[ownerId] ?? [], [state.savedRuleIds, ownerId]);

  const getRuleAuthorName = (authorId: string | null, s: PersistedState): string => {
    if (authorId === null) return "Редакция «Буквицы»";
    const u = s.users.find((u) => u.id === authorId);
    return u ? u.name : "Ученик «Буквицы»";
  };

  // ==================== AUTH ====================

  const login = useCallback(
    (rawLogin: string, password: string) => {
      const login = rawLogin.trim().toLowerCase();
      const s = stateRef.current;
      const u = s.users.find((x) => x.login.toLowerCase() === login);
      if (!u || u.passwordHash !== hashLocalPassword(password, u.login.toLowerCase())) {
        return { ok: false, error: "Неверный логин или пароль. Проверь данные или войди в демо-аккаунт в один клик." };
      }
      commit((prev) => ({ ...prev, sessionUserId: u.id }));
      return { ok: true };
    },
    [commit]
  );

  const register = useCallback(
    (input: { name: string; login: string; password: string; grade: number }) => {
      const name = input.name.trim();
      const login = input.login.trim().toLowerCase();
      const s = stateRef.current;
      if (name.length < 2) return { ok: false, error: "Напиши имя (минимум 2 буквы)." };
      if (!/^[a-zа-яё0-9_-]{3,24}$/i.test(login)) {
        return { ok: false, error: "Логин — от 3 до 24 символов: буквы, цифры, дефис или подчёркивание." };
      }
      if (input.password.length < 6) return { ok: false, error: "Пароль должен быть не короче 6 символов." };
      if (![6, 7, 8, 9].includes(Number(input.grade))) return { ok: false, error: "Выбери класс от 6 до 9." };
      if (s.users.some((u) => u.login.toLowerCase() === login)) {
        return { ok: false, error: "Такой логин уже есть в этом браузере. Попробуй другой или войди." };
      }
      const newUser: StoredUser = {
        id: makeId("user"),
        name,
        login,
        passwordHash: hashLocalPassword(input.password, login),
        role: "student",
        grade: Number(input.grade),
        createdAt: new Date().toISOString(),
      };
      commit((prev) => ({ ...prev, users: [...prev.users, newUser], sessionUserId: newUser.id }));
      return { ok: true };
    },
    [commit]
  );

  const quickDemo = useCallback(
    (role: UserRole) => {
      const id = role === "teacher" ? DEMO_TEACHER_ID : DEMO_USER_ID;
      commit((prev) => ({ ...prev, sessionUserId: id }));
      return { ok: true };
    },
    [commit]
  );

  const logout = useCallback(() => {
    commit((prev) => ({ ...prev, sessionUserId: null }));
  }, [commit]);

  // ==================== RULES CRUD ====================

  function validateRuleInput(d: NewRuleInput): string | null {
    if (!d.title || d.title.trim().length < 3) return "Придумай название правила (минимум 3 символа).";
    if (!TOPIC_NAMES.includes(d.topic)) return "Выбери рубрику из списка.";
    if (![6, 7, 8, 9].includes(Number(d.grade))) return "Укажи класс от 6 до 9.";
    if (!d.summary || d.summary.trim().length < 10) return "Напиши краткую суть правила.";
    if (!d.body || d.body.trim().length < 30) return "Распиши правило подробнее (минимум 30 символов).";
    return null;
  }

  function uniqueRuleSlug(base: string, existingRules: RuleItem[]): string {
    const root = slugify(base) || "pravilo";
    const existingSlugs = new Set<string>();
    existingRules.forEach((r) => existingSlugs.add(r.slug));
    let slug = root;
    let n = 1;
    while (existingSlugs.has(slug)) {
      n++;
      slug = `${root}-${n}`;
    }
    return slug;
  }

  const createRule = useCallback((d: NewRuleInput): SaveResult => {
    const s = stateRef.current;
    const u = stateRef.current.users.find((x) => x.id === s.sessionUserId);
    if (!u) return { ok: false, error: "Войди в аккаунт, чтобы создавать правила.", needLogin: true };
    const err = validateRuleInput(d);
    if (err) return { ok: false, error: err };
    const slug = uniqueRuleSlug(d.title, rules);
    const item: RuleItem = {
      id: makeId("rule"),
      slug,
      code: `Моё §${s.customRules.length + 1}`,
      title: d.title.trim(),
      topic: d.topic,
      grade: Number(d.grade),
      summary: d.summary.trim(),
      body: d.body.trim(),
      examples: d.examples.map((x) => x.trim()).filter(Boolean),
      exceptions: (d.exceptions || "").trim(),
      mnemonic: (d.mnemonic || "").trim(),
      authorId: u.id,
      authorName: u.name,
    };
    commit((prev) => ({ ...prev, customRules: [...prev.customRules, item] }));
    return { ok: true, id: item.id, slug: item.slug };
  }, [commit, rules]);

  const updateRule = useCallback((id: string, d: NewRuleInput): SaveResult => {
    const s = stateRef.current;
    const u = s.users.find((x) => x.id === s.sessionUserId) ? getSessionUserLocal(s) : null;
    if (!u) return { ok: false, error: "Войди в аккаунт.", needLogin: true };
    const existing = rules.find((r) => r.id === id);
    if (!existing) return { ok: false, error: "Правило не найдено." };
    if (!canEditLocal(u, existing.authorId)) return { ok: false, error: "Можно редактировать только свои правила (или войти под учителем)." };
    const err = validateRuleInput(d);
    if (err) return { ok: false, error: err };

    const updated: RuleItem = {
      ...existing,
      title: d.title.trim(),
      topic: d.topic,
      grade: Number(d.grade),
      summary: d.summary.trim(),
      body: d.body.trim(),
      examples: d.examples.map((x) => x.trim()).filter(Boolean),
      exceptions: (d.exceptions || "").trim(),
      mnemonic: (d.mnemonic || "").trim(),
    };
    commit((prev) => {
      const isCustom = prev.customRules.some((r) => r.id === id);
      if (isCustom) {
        return { ...prev, customRules: prev.customRules.map((r) => (r.id === id ? updated : r)) };
      }
      return { ...prev, editedRules: { ...prev.editedRules, [id]: updated } };
    });
    return { ok: true, id, slug: updated.slug };
  }, [commit, rules]);

  const deleteRule = useCallback((id: string): SaveResult => {
    const s = stateRef.current;
    const u = getSessionUserLocal(s);
    if (!u) return { ok: false, error: "Войди в аккаунт." };
    const existing = rules.find((r) => r.id === id);
    if (!existing) return { ok: true };
    if (!canEditLocal(u, existing.authorId)) return { ok: false, error: "Удалять можно только свои правила (общие — учителю)." };
    commit((prev) => ({
      ...prev,
      customRules: prev.customRules.filter((r) => r.id !== id),
      deletedRuleIds: prev.deletedRuleIds.includes(id) ? prev.deletedRuleIds : [...prev.deletedRuleIds, id],
    }));
    return { ok: true };
  }, [commit, rules]);

  const duplicateRule = useCallback((id: string): SaveResult => {
    const s = stateRef.current;
    const u = getSessionUserLocal(s);
    if (!u) return { ok: false, error: "Войди, чтобы сохранить свою копию.", needLogin: true };
    const existing = rules.find((r) => r.id === id);
    if (!existing) return { ok: false, error: "Правило не найдено." };
    const slug = uniqueRuleSlug(`${existing.title} моя версия`, rules);
    const item: RuleItem = {
      ...existing,
      id: makeId("rule"),
      slug,
      code: "Моё",
      authorId: u.id,
      authorName: u.name,
    };
    commit((prev) => ({ ...prev, customRules: [...prev.customRules, item] }));
    return { ok: true, id: item.id, slug: item.slug };
  }, [commit, rules]);

  const toggleSaveRule = useCallback((ruleId: string): boolean => {
    const s = stateRef.current;
    const owner = getSessionUserLocal(s)?.id ?? GUEST_ID;
    const cur = s.savedRuleIds[owner] ?? [];
    const nextList = cur.includes(ruleId) ? cur.filter((x) => x !== ruleId) : [...cur, ruleId];
    commit((prev) => ({ ...prev, savedRuleIds: { ...prev.savedRuleIds, [owner]: nextList } }));
    return nextList.includes(ruleId);
  }, [commit]);

  // ==================== EXERCISES CRUD ====================

  function cleanExerciseLocal(d: NewExerciseInput): { error: string } | { clean: NewExerciseInput & { topic: string } } {
    if (![6, 7, 8, 9].includes(Number(d.grade))) return { error: "Укажи класс от 6 до 9." };
    const r = rules.find((r) => r.id === d.ruleId);
    const topic = r ? r.topic : "";
    const ruleId = r ? r.id : null;
    const prompt = (d.prompt || "").replace(/\.\.\./g, "…").trim();
    const explanation = (d.explanation || "").trim();
    const hint = (d.hint || "").trim();
    if (!explanation) return { error: "Заполни объяснение «Почему так?»." };
    if (!hint) return { error: "Напиши подсказку." };

    if (d.mode === "letter" || d.mode === "choice") {
      if (!prompt || (prompt.match(/…/g) || []).length !== 1) {
        return { error: "В задании должно быть ровно одно многоточие … на месте пропуска." };
      }
      const options = d.options.map((o) => o.trim()).filter(Boolean).slice(0, 4);
      if (options.length < 2) return { error: "Укажи минимум 2 варианта ответа." };
      if (new Set(options).size !== options.length) return { error: "Варианты ответа не должны повторяться." };
      if (d.answerIndex < 0 || d.answerIndex >= options.length) return { error: "Отметь правильный вариант ответа." };
      return {
        clean: {
          ...d,
          prompt,
          instruction: d.instruction.trim() || (d.mode === "letter" ? "Вставь пропущенную букву." : "Выбери верное написание."),
          options,
          explanation,
          hint,
          word: d.word.trim() || options[d.answerIndex],
          ruleId,
          topic,
        },
      };
    }
    const options = d.options.map((o) => o.trim()).filter(Boolean).slice(0, 3);
    if (options.length < 2) return { error: "Для сортировки нужно минимум 2 столбца." };
    const sortItems = d.sortItems
      .map((it) => ({ label: (it.label || "").trim() || it.word.trim(), word: (it.word || "").trim(), bucket: Number(it.bucket) }))
      .filter((it) => it.word);
    if (sortItems.length < 4) return { error: "Добавь минимум 4 слова для сортировки." };
    if (sortItems.some((it) => it.bucket < 0 || it.bucket >= options.length || Number.isNaN(it.bucket))) {
      return { error: "У каждого слова должен быть выбран существующий столбец." };
    }
    return {
      clean: {
        ...d,
        mode: "sort",
        prompt: prompt || "Разнеси слова по столбцам.",
        instruction: d.instruction.trim() || "Выбери правильный столбец для каждого слова.",
        options,
        answerIndex: 0,
        sortItems,
        explanation,
        hint,
        word: sortItems[0].word,
        ruleId,
        topic,
      },
    };
  }

  const createExercise = useCallback((d: NewExerciseInput): SaveResult => {
    const s = stateRef.current;
    const u = getSessionUserLocal(s);
    if (!u) return { ok: false, error: "Войди в аккаунт, чтобы создавать упражнения.", needLogin: true };
    const res = cleanExerciseLocal(d);
    if ("error" in res) return { ok: false, error: res.error };
    const c = res.clean;
    const item: ExerciseItem = {
      ...c,
      id: makeId("ex"),
      authorId: u.id,
    };
    commit((prev) => ({ ...prev, customExercises: [...prev.customExercises, item] }));
    return { ok: true, id: item.id };
  }, [commit, rules]);

  const updateExercise = useCallback((id: string, d: NewExerciseInput): SaveResult => {
    const s = stateRef.current;
    const u = getSessionUserLocal(s);
    if (!u) return { ok: false, error: "Войди в аккаунт." };
    const existing = exercises.find((e) => e.id === id);
    if (!existing) return { ok: false, error: "Упражнение не найдено." };
    if (!canEditLocal(u, existing.authorId)) return { ok: false, error: "Редактировать можно только свои упражнения (общие — учителю)." };
    const res = cleanExerciseLocal(d);
    if ("error" in res) return { ok: false, error: res.error };
    const updated: ExerciseItem = { ...existing, ...res.clean, id };
    commit((prev) => {
      if (prev.customExercises.some((e) => e.id === id)) {
        return { ...prev, customExercises: prev.customExercises.map((e) => (e.id === id ? updated : e)) };
      }
      return { ...prev, editedExercises: { ...prev.editedExercises, [id]: updated } };
    });
    return { ok: true, id };
  }, [commit, exercises, rules]);

  const deleteExercise = useCallback((id: string): SaveResult => {
    const s = stateRef.current;
    const u = getSessionUserLocal(s);
    if (!u) return { ok: false, error: "Войди в аккаунт." };
    const existing = exercises.find((e) => e.id === id);
    if (!existing) return { ok: true };
    if (!canEditLocal(u, existing.authorId)) return { ok: false, error: "Удалять можно только свои упражнения (общие — учителю)." };
    commit((prev) => ({
      ...prev,
      customExercises: prev.customExercises.filter((e) => e.id !== id),
      deletedExerciseIds: prev.deletedExerciseIds.includes(id) ? prev.deletedExerciseIds : [...prev.deletedExerciseIds, id],
    }));
    return { ok: true };
  }, [commit, exercises]);

  const duplicateExercise = useCallback((id: string): SaveResult => {
    const s = stateRef.current;
    const u = getSessionUserLocal(s);
    if (!u) return { ok: false, error: "Войди, чтобы сделать копию.", needLogin: true };
    const existing = exercises.find((e) => e.id === id);
    if (!existing) return { ok: false, error: "Упражнение не найдено." };
    const item: ExerciseItem = { ...existing, id: makeId("ex"), authorId: u.id };
    commit((prev) => ({ ...prev, customExercises: [...prev.customExercises, item] }));
    return { ok: true, id: item.id };
  }, [commit, exercises]);

  // ==================== TEXTS CRUD ====================

  function validateTextInput(d: NewTextInput): string | null {
    if (!d.title || d.title.trim().length < 3) return "Название текста должно быть не короче 3 символов.";
    if (![6, 7, 8, 9].includes(Number(d.grade))) return "Выбери класс от 6 до 9.";
    if (!d.content || d.content.trim().length < 80) return "Текст слишком короткий — напиши хотя бы несколько предложений.";
    if (parseDictation(d.content).gapCount < 3) {
      return "Добавь хотя бы 3 пропуска в двойных скобках, например: тр[[о]]пинка.";
    }
    return null;
  }

  const createText = useCallback((d: NewTextInput): SaveResult => {
    const s = stateRef.current;
    const u = getSessionUserLocal(s);
    if (!u) return { ok: false, error: "Войди в аккаунт, чтобы создавать тексты.", needLogin: true };
    const err = validateTextInput(d);
    if (err) return { ok: false, error: err };
    const r = rules.find((r) => r.id === d.ruleId);
    const item: TextItem = {
      id: makeId("txt"),
      title: d.title.trim(),
      grade: Number(d.grade),
      topic: r ? r.topic : d.topic || TOPIC_NAMES[0],
      ruleId: r ? r.id : null,
      description: (d.description || "").trim(),
      source: (d.source || "").trim() || `Автор: ${u.name}`,
      content: d.content.trim(),
      authorId: u.id,
    };
    commit((prev) => ({ ...prev, customTexts: [...prev.customTexts, item] }));
    return { ok: true, id: item.id };
  }, [commit, rules]);

  const updateText = useCallback((id: string, d: NewTextInput): SaveResult => {
    const s = stateRef.current;
    const u = getSessionUserLocal(s);
    if (!u) return { ok: false, error: "Войди в аккаунт." };
    const existing = texts.find((t) => t.id === id);
    if (!existing) return { ok: false, error: "Текст не найден." };
    if (!canEditLocal(u, existing.authorId)) return { ok: false, error: "Редактировать можно только свои тексты (общие — учителю)." };
    const err = validateTextInput(d);
    if (err) return { ok: false, error: err };
    const r = rules.find((r) => r.id === d.ruleId);
    const updated: TextItem = {
      ...existing,
      title: d.title.trim(),
      grade: Number(d.grade),
      topic: r ? r.topic : d.topic || TOPIC_NAMES[0],
      ruleId: r ? r.id : null,
      description: (d.description || "").trim(),
      source: (d.source || "").trim(),
      content: d.content.trim(),
    };
    commit((prev) => {
      if (prev.customTexts.some((t) => t.id === id)) {
        return { ...prev, customTexts: prev.customTexts.map((t) => (t.id === id ? updated : t)) };
      }
      return { ...prev, editedTexts: { ...prev.editedTexts, [id]: updated } };
    });
    return { ok: true, id };
  }, [commit, texts, rules]);

  const deleteText = useCallback((id: string): SaveResult => {
    const s = stateRef.current;
    const u = getSessionUserLocal(s);
    if (!u) return { ok: false, error: "Войди в аккаунт." };
    const existing = texts.find((t) => t.id === id);
    if (!existing) return { ok: true };
    if (!canEditLocal(u, existing.authorId)) return { ok: false, error: "Удалять можно только свои тексты (общие — учителю)." };
    commit((prev) => ({
      ...prev,
      customTexts: prev.customTexts.filter((t) => t.id !== id),
      deletedTextIds: prev.deletedTextIds.includes(id) ? prev.deletedTextIds : [...prev.deletedTextIds, id],
    }));
    return { ok: true };
  }, [commit, texts]);

  const duplicateText = useCallback((id: string): SaveResult => {
    const s = stateRef.current;
    const u = getSessionUserLocal(s);
    if (!u) return { ok: false, error: "Войди, чтобы сделать копию.", needLogin: true };
    const existing = texts.find((t) => t.id === id);
    if (!existing) return { ok: false, error: "Текст не найден." };
    const item: TextItem = { ...existing, id: makeId("txt"), authorId: u.id, source: existing.source || "Копия ученика" };
    commit((prev) => ({ ...prev, customTexts: [...prev.customTexts, item] }));
    return { ok: true, id: item.id };
  }, [commit, texts]);

  // ==================== MISTAKES & PROGRESS ====================

  function upsertMistakeInPrev(prev: PersistedState, owner: string, mData: {
    ruleId: string | null;
    exerciseId?: string | null;
    textId?: string | null;
    source: string;
    part: WrongPartInput;
  }): PersistedState {
    const plain = mData.part.word.trim();
    if (!plain) return prev;
    const now = new Date().toISOString();
    const idx = prev.mistakes.findIndex((m) => m.userId === owner && m.plainWord === plain);
    if (idx !== -1) {
      const row = prev.mistakes[idx];
      const nextRow: MistakeRecord = {
        ...row,
        wrongAnswer: mData.part.wrongAnswer.slice(0, 200),
        correctAnswer: (mData.part.correctAnswer || plain).slice(0, 200),
        errorCount: row.errorCount + 1,
        correctStreak: 0,
        status: row.status === "mastered" ? "learning" : row.status,
        ruleId: mData.ruleId ?? row.ruleId,
        nextReviewAt: now,
      };
      const list = [...prev.mistakes];
      list[idx] = nextRow;
      return { ...prev, mistakes: list };
    }
    const item: MistakeRecord = {
      id: makeId("m"),
      userId: owner,
      ruleId: mData.ruleId,
      exerciseId: mData.exerciseId ?? null,
      textId: mData.textId ?? null,
      word: plain,
      plainWord: plain,
      wrongAnswer: mData.part.wrongAnswer.slice(0, 200),
      correctAnswer: (mData.part.correctAnswer || plain).slice(0, 200),
      promptSnapshot: (mData.part.promptSnapshot || "").slice(0, 500),
      note: (mData.part.explanation || "").slice(0, 500),
      status: "new",
      source: mData.source,
      errorCount: 1,
      correctStreak: 0,
      createdAt: now,
      nextReviewAt: now,
    };
    return { ...prev, mistakes: [...prev.mistakes, item] };
  }

  const recordExerciseResult: StoreContextValue["recordExerciseResult"] = useCallback((input) => {
    commit((prev) => {
      const owner = getSessionUserLocal(prev)?.id ?? GUEST_ID;
      const attempt: AttemptRecord = {
        id: makeId("a"),
        userId: owner,
        exerciseId: input.exerciseId,
        ruleId: input.ruleId,
        mode: input.mode,
        isCorrect: input.isCorrect,
        label: input.label,
        createdAt: new Date().toISOString(),
      };
      let next: PersistedState = { ...prev, attempts: [...prev.attempts, attempt] };
      for (const p of (input.wrongParts || []).slice(0, 20)) {
        next = upsertMistakeInPrev(next, owner, { ruleId: input.ruleId, exerciseId: input.exerciseId, source: "exercise", part: p });
      }
      return next;
    });
  }, [commit]);

  const recordDictationResult: StoreContextValue["recordDictationResult"] = useCallback((input) => {
    let saved = 0;
    commit((prev) => {
      const owner = getSessionUserLocal(prev)?.id ?? GUEST_ID;
      const attempt: AttemptRecord = {
        id: makeId("a"),
        userId: owner,
        exerciseId: null,
        ruleId: input.ruleId,
        mode: "text",
        isCorrect: input.wrongItems.length === 0,
        label: `Текст: ${input.correctCount} из ${input.totalGaps}`,
        createdAt: new Date().toISOString(),
      };
      let next: PersistedState = { ...prev, attempts: [...prev.attempts, attempt] };
      for (const w of input.wrongItems.slice(0, 30)) {
        next = upsertMistakeInPrev(next, owner, {
          ruleId: input.ruleId,
          textId: input.textId,
          source: "text",
          part: {
            word: w.fullWord,
            wrongAnswer: w.userWord,
            correctAnswer: w.answer,
            promptSnapshot: w.context,
            explanation: rules.find((r) => r.id === input.ruleId)?.summary || "",
          },
        });
        saved++;
      }
      return next;
    });
    return { saved };
  }, [commit, rules]);

  const createMistake = useCallback((d: NewMistakeInput): SaveResult => {
    const word = (d.word || "").trim();
    const plain = stripMarkup(word).trim();
    if (plain.length < 2) return { ok: false, error: "Впиши правильное слово (минимум 2 символа)." };
    const item: MistakeRecord = {
      id: makeId("m"),
      userId: stateRef.current.sessionUserId || GUEST_ID,
      ruleId: d.ruleId || null,
      exerciseId: null,
      textId: null,
      word,
      plainWord: plain,
      wrongAnswer: (d.wrongAnswer || "").trim(),
      correctAnswer: plain,
      promptSnapshot: "",
      note: (d.note || "").trim(),
      status: "new",
      source: "manual",
      errorCount: 1,
      correctStreak: 0,
      createdAt: new Date().toISOString(),
      nextReviewAt: new Date().toISOString(),
    };
    commit((prev) => ({ ...prev, mistakes: [...prev.mistakes, item] }));
    return { ok: true, id: item.id };
  }, [commit]);

  const updateMistake = useCallback((id: string, d: NewMistakeInput): SaveResult => {
    const owner = stateRef.current.sessionUserId || GUEST_ID;
    const row = stateRef.current.mistakes.find((m) => m.id === id && m.userId === owner);
    if (!row) return { ok: false, error: "Запись не найдена." };
    const word = (d.word || "").trim();
    const plain = stripMarkup(word).trim();
    if (plain.length < 2) return { ok: false, error: "Слово должно быть не короче 2 символов." };
    const status = ["new", "learning", "mastered"].includes(d.status || "") ? (d.status as MistakeStatus) : row.status;
    commit((prev) => ({
      ...prev,
      mistakes: prev.mistakes.map((m) =>
        m.id === id
          ? {
              ...m,
              word,
              plainWord: plain,
              wrongAnswer: (d.wrongAnswer || "").trim(),
              correctAnswer: plain,
              ruleId: d.ruleId || null,
              note: (d.note || "").trim(),
              status,
            }
          : m
      ),
    }));
    return { ok: true };
  }, [commit]);

  const deleteMistake = useCallback((id: string): SaveResult => {
    const owner = stateRef.current.sessionUserId || GUEST_ID;
    commit((prev) => ({
      ...prev,
      mistakes: prev.mistakes.filter((m) => !(m.id === id && m.userId === owner)),
    }));
    return { ok: true };
  }, [commit]);

  const practiceMistake: StoreContextValue["practiceMistake"] = useCallback((id, typed) => {
    const owner = stateRef.current.sessionUserId || GUEST_ID;
    const row = stateRef.current.mistakes.find((m) => m.id === id && m.userId === owner);
    if (!row) return { ok: false, error: "Карточка не найдена." };
    const norm = (x: string) => x.trim().replace(/\s+/g, " ").toLowerCase();
    const isCorrect = norm(typed) === norm(row.plainWord);
    const newStreak = isCorrect ? row.correctStreak + 1 : 0;
    const newStatus: MistakeStatus = isCorrect ? (newStreak >= 2 ? "mastered" : "learning") : "learning";
    const nextDate = new Date(Date.now() + (newStatus === "mastered" ? 7 : newStreak === 1 ? 1 : 0) * 86400000);
    if (newStatus !== "mastered" && newStreak !== 1) nextDate.setHours(nextDate.getHours() + 1);

    commit((prev) => ({
      ...prev,
      mistakes: prev.mistakes.map((m) =>
        m.id === id
          ? {
              ...m,
              correctStreak: newStreak,
              status: newStatus,
              errorCount: isCorrect ? m.errorCount : m.errorCount + 1,
              nextReviewAt: nextDate.toISOString(),
            }
          : m
      ),
      attempts: [
        ...prev.attempts,
        {
          id: makeId("a"),
          userId: owner,
          exerciseId: row.exerciseId,
          ruleId: row.ruleId,
          mode: "mistake",
          isCorrect,
          label: row.plainWord,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
    return { ok: true, isCorrect, plainWord: row.plainWord, status: newStatus, correctStreak: newStreak };
  }, [commit]);

  // Silence unused parameter warnings for getRuleAuthorName if not used externally
  void getRuleAuthorName;

  const value: StoreContextValue = {
    isHydrated,
    user,
    ownerId,
    login,
    register,
    quickDemo,
    logout,
    rules,
    exercises,
    texts,
    createRule,
    updateRule,
    deleteRule,
    duplicateRule,
    createExercise,
    updateExercise,
    deleteExercise,
    duplicateExercise,
    createText,
    updateText,
    deleteText,
    duplicateText,
    mistakes,
    attempts,
    savedIds,
    toggleSaveRule,
    createMistake,
    updateMistake,
    deleteMistake,
    practiceMistake,
    recordExerciseResult,
    recordDictationResult,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

function getSessionUserLocal(s: PersistedState): SessionUser | null {
  const found = s.users.find((u) => u.id === s.sessionUserId);
  if (!found) return null;
  return { id: found.id, name: found.name, login: found.login, role: found.role, grade: found.grade };
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within LocalStoreProvider");
  return ctx;
}

// Small helper shown on pages where creating/editing items requires signing into a local profile.
export function RequireAuth({
  children,
  nextPath,
}: {
  children: ReactNode;
  nextPath: string;
}) {
  const { user, isHydrated, quickDemo } = useStore();
  if (!isHydrated) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center text-sm text-[#5D554B]">Открываем локальную тетрадь…</div>
    );
  }
  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="paper-card rounded-[32px] p-8 sm:p-10">
          <p className="font-editorial text-3xl font-bold text-[#24201B]">Войди в локальный аккаунт</p>
          <p className="mt-3 text-sm leading-relaxed text-[#5D554B]">
            Чтобы создавать, редактировать и удалять свои правила, упражнения и тексты, выбери аккаунт ученика или учителя. Все аккаунты и данные хранятся только в этом браузере.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href={`/login?next=${encodeURIComponent(nextPath)}`} className="btn btn-orange px-5 py-2.5 text-sm">
              Войти или зарегистрироваться
            </Link>
            <button
              type="button"
              onClick={() => quickDemo("teacher")}
              className="btn btn-olive px-4 py-2.5 text-xs"
            >
              Войти учителем и продолжить
            </button>
          </div>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}


