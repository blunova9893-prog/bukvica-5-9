import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  unique,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  login: text("login").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("student"), // 'student' | 'teacher'
  grade: integer("grade"), // 6..9 or null
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const rules = pgTable("rules", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  code: text("code").notNull().default("§"), // e.g. "§ 1"
  title: text("title").notNull(),
  topic: text("topic").notNull(),
  grade: integer("grade").notNull(), // 6..9
  summary: text("summary").notNull(), // short essence
  body: text("body").notNull(), // full rule text (paragraphs separated by \n\n)
  examples: jsonb("examples").$type<string[]>().notNull().default([]), // supports [[highlight]] markup
  exceptions: text("exceptions").notNull().default(""),
  mnemonic: text("mnemonic").notNull().default(""),
  authorId: integer("author_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type SortItem = { word: string; bucket: number; label?: string };

export const exercises = pgTable("exercises", {
  id: serial("id").primaryKey(),
  ruleId: integer("rule_id").references(() => rules.id, { onDelete: "set null" }),
  mode: text("mode").notNull(), // 'letter' | 'choice' | 'sort'
  grade: integer("grade").notNull(),
  topic: text("topic").notNull().default(""),
  prompt: text("prompt").notNull(), // sentence/task text, with … for letter/choice
  instruction: text("instruction").notNull().default(""),
  options: jsonb("options").$type<string[]>().notNull().default([]), // choices or bucket names
  answerIndex: integer("answer_index").notNull().default(0),
  sortItems: jsonb("sort_items").$type<SortItem[]>().notNull().default([]),
  explanation: text("explanation").notNull().default(""), // «Почему так?»
  hint: text("hint").notNull().default(""), // toggle hint
  word: text("word").notNull().default(""), // target word for mistake cards
  authorId: integer("author_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const texts = pgTable("texts", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  grade: integer("grade").notNull(),
  topic: text("topic").notNull().default(""),
  ruleId: integer("rule_id").references(() => rules.id, { onDelete: "set null" }),
  source: text("source").notNull().default(""),
  content: text("content").notNull(), // markup [[letter]] defines gaps
  authorId: integer("author_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const mistakes = pgTable("mistakes", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  ruleId: integer("rule_id").references(() => rules.id, { onDelete: "set null" }),
  exerciseId: integer("exercise_id").references(() => exercises.id, { onDelete: "set null" }),
  textId: integer("text_id").references(() => texts.id, { onDelete: "set null" }),
  word: text("word").notNull(), // correct word/writing (may include [[highlight]])
  plainWord: text("plain_word").notNull(), // plain word without markup for dictation check
  wrongAnswer: text("wrong_answer").notNull().default(""),
  correctAnswer: text("correct_answer").notNull().default(""),
  promptSnapshot: text("prompt_snapshot").notNull().default(""),
  note: text("note").notNull().default(""),
  status: text("status").notNull().default("new"), // 'new' | 'learning' | 'mastered'
  source: text("source").notNull().default("exercise"), // 'exercise' | 'text' | 'manual' | 'daily'
  errorCount: integer("error_count").notNull().default(1),
  correctStreak: integer("correct_streak").notNull().default(0),
  nextReviewAt: timestamp("next_review_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const attempts = pgTable("attempts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  exerciseId: integer("exercise_id").references(() => exercises.id, { onDelete: "set null" }),
  ruleId: integer("rule_id").references(() => rules.id, { onDelete: "set null" }),
  mode: text("mode").notNull(), // 'letter' | 'choice' | 'sort' | 'text' | 'mistake' | 'daily'
  isCorrect: boolean("is_correct").notNull(),
  label: text("label").notNull().default(""), // short display summary
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const savedRules = pgTable(
  "saved_rules",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    ruleId: integer("rule_id")
      .notNull()
      .references(() => rules.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique("saved_rules_user_rule_unique").on(table.userId, table.ruleId)]
);

export type UserRow = typeof users.$inferSelect;
export type RuleRow = typeof rules.$inferSelect;
export type ExerciseRow = typeof exercises.$inferSelect;
export type TextRow = typeof texts.$inferSelect;
export type MistakeRow = typeof mistakes.$inferSelect;
export type AttemptRow = typeof attempts.$inferSelect;
