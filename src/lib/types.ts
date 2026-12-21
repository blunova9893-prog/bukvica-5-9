// Pure shared types for the local-first (localStorage) version of «Буквица».
// No database or server imports here.

export type SortItem = { word: string; bucket: number; label?: string };

export type UserRole = "student" | "teacher";

export type StoredUser = {
  id: string;
  name: string;
  login: string;
  passwordHash: string;
  role: UserRole;
  grade: number | null;
  createdAt: string; // ISO string
};

export type SessionUser = {
  id: string;
  name: string;
  login: string;
  role: UserRole;
  grade: number | null;
};

export type RuleItem = {
  id: string;
  slug: string;
  code: string;
  title: string;
  topic: string;
  grade: number;
  summary: string;
  body: string;
  examples: string[];
  exceptions: string;
  mnemonic: string;
  authorId: string | null; // null = built-in rule embedded in code
  authorName: string | null;
};

export type ExerciseItem = {
  id: string;
  ruleId: string | null;
  mode: "letter" | "choice" | "sort";
  grade: number;
  topic: string;
  prompt: string;
  instruction: string;
  options: string[];
  answerIndex: number;
  sortItems: SortItem[];
  explanation: string;
  hint: string;
  word: string;
  authorId: string | null;
};

export type TextItem = {
  id: string;
  title: string;
  description: string;
  grade: number;
  topic: string;
  ruleId: string | null;
  source: string;
  content: string;
  authorId: string | null;
};

export type MistakeStatus = "new" | "learning" | "mastered";

export type MistakeRecord = {
  id: string;
  userId: string; // id of local user or "guest" for browser-local notebook
  ruleId: string | null;
  exerciseId: string | null;
  textId: string | null;
  word: string;
  plainWord: string;
  wrongAnswer: string;
  correctAnswer: string;
  promptSnapshot: string;
  note: string;
  status: MistakeStatus;
  source: string;
  errorCount: number;
  correctStreak: number;
  createdAt: string;
  nextReviewAt: string;
};

export type AttemptRecord = {
  id: string;
  userId: string;
  exerciseId: string | null;
  ruleId: string | null;
  mode: string;
  isCorrect: boolean;
  label: string;
  createdAt: string;
};

export function canEditItem(user: SessionUser | null, authorId: string | null | undefined): boolean {
  if (!user) return false;
  if (user.role === "teacher") return true;
  if (authorId === null || authorId === undefined) return false;
  return authorId === user.id;
}
