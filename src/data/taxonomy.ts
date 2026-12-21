export const TOPICS = [
  {
    name: "Корни и гласные",
    short: "Корни",
    tagline: "Проверяемые и чередующиеся гласные, проверочные слова",
    tone: "orange",
  },
  {
    name: "Приставки и знаки",
    short: "Приставки",
    tagline: "З/С, ПРЕ-/ПРИ-, разделительные Ъ и Ь",
    tone: "olive",
  },
  {
    name: "Суффиксы и НН",
    short: "Суффиксы",
    tagline: "Н и НН, мягкий знак после шипящих",
    tone: "ochre",
  },
  {
    name: "НЕ и НИ",
    short: "НЕ и НИ",
    tagline: "Слитно и раздельно, смысловые ловушки",
    tone: "orange",
  },
  {
    name: "Слитно и раздельно",
    short: "Слитно/раздельно",
    tagline: "Наречия, союзы, сложные слова и дефис",
    tone: "olive",
  },
  {
    name: "Словарные слова",
    short: "Словарные",
    tagline: "Непроверяемые слова, паронимы и слова ОГЭ",
    tone: "ochre",
  },
] as const;

export const TOPIC_NAMES: string[] = TOPICS.map((t) => t.name);

export const GRADES = [6, 7, 8, 9] as const;

export const GRADE_META: Record<number, { label: string; subtitle: string }> = {
  6: { label: "6 класс", subtitle: "Корни, приставки на З/С и первые НЕ с глаголами" },
  7: { label: "7 класс", subtitle: "ПРЕ- и ПРИ-, причастия, Н и НН, мягкий знак" },
  8: { label: "8 класс", subtitle: "Н/НН в причастиях, наречия, союзы и знаки" },
  9: { label: "9 класс", subtitle: "Сложные случаи и подготовка к орфографии ОГЭ" },
};

export type ExerciseMode = "letter" | "choice" | "sort";

export const MODES: Record<
  ExerciseMode,
  {
    id: ExerciseMode;
    title: string;
    shortTitle: string;
    subtitle: string;
    description: string;
    action: string;
    accent: string;
    badgeClass: string;
  }
> = {
  letter: {
    id: "letter",
    title: "Вставь букву",
    shortTitle: "Буква",
    subtitle: "Проверочные слова и буквы в корне",
    description:
      "Читай слово прямо в предложении, вспоминай проверочное или учитывай правило чередования и вставляй пропущенную букву.",
    action: "Начать с букв",
    accent: "#D4552D",
    badgeClass: "bg-[#D4552D]/12 text-[#A83A18] border-[#D4552D]/25",
  },
  choice: {
    id: "choice",
    title: "Выбери написание",
    shortTitle: "Написание",
    subtitle: "Слитно, раздельно, приставки и суффиксы",
    description:
      "Перед тобой несколько готовых вариантов написания фрагмента — выбери тот, что звучит и пишется по правилу.",
    action: "Выбирать написание",
    accent: "#5F6B3C",
    badgeClass: "bg-[#5F6B3C]/12 text-[#44502A] border-[#5F6B3C]/25",
  },
  sort: {
    id: "sort",
    title: "Разнеси по столбцам",
    shortTitle: "Столбцы",
    subtitle: "Сортировка слов по группам",
    description:
      "Разложи слова по двум или трём столбцам. Видно всю группу сразу — проще заметить закономерность и запомнить исключения.",
    action: "Разложить по столбцам",
    accent: "#B3831F",
    badgeClass: "bg-[#D9A838]/20 text-[#7E5C10] border-[#D9A838]/40",
  },
};

export function getMode(mode: string): (typeof MODES)[ExerciseMode] {
  if (mode === "choice") return MODES.choice;
  if (mode === "sort") return MODES.sort;
  return MODES.letter;
}

export const MISTAKE_STATUS: Record<
  string,
  { label: string; className: string }
> = {
  new: {
    label: "Новая",
    className: "bg-[#D4552D]/12 text-[#A83A18] border-[#D4552D]/30",
  },
  learning: {
    label: "В работе",
    className: "bg-[#D9A838]/20 text-[#7E5C10] border-[#D9A838]/40",
  },
  mastered: {
    label: "Освоено",
    className: "bg-[#5F6B3C]/15 text-[#44502A] border-[#5F6B3C]/30",
  },
};

// [[...]] markup helpers (used in rule examples, rule body and texts)
export function stripMarkup(text: string): string {
  return text.replace(/\[\[([^\]]*)\]\]/g, "$1");
}

export type HighlightPart = { text: string; hi: boolean };

export function parseHighlight(text: string): HighlightPart[] {
  const parts: HighlightPart[] = [];
  const re = /\[\[([^\]]*)\]\]/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) {
      parts.push({ text: text.slice(last, m.index), hi: false });
    }
    parts.push({ text: m[1], hi: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), hi: false });
  return parts;
}

export type DictationNode =
  | { type: "text"; text: string }
  | { type: "gap"; id: number; answer: string };

export type ParsedDictation = {
  paragraphs: DictationNode[][]; // paragraphs, each an inline sequence of text and gaps
  gaps: {
    id: number;
    answer: string;
    before: string; // letters right before gap in the same word
    after: string; // letters right after gap in the same word
    fullWord: string; // e.g. берёза
    contextWithGap: string; // sentence containing …
  }[];
  fullPlainText: string;
  gapCount: number;
};

export function parseDictation(content: string): ParsedDictation {
  const paragraphs: DictationNode[][] = [];
  const gaps: ParsedDictation["gaps"] = [];
  const rawParagraphs = content.split(/\n+/).filter((p) => p.trim().length > 0);

  rawParagraphs.forEach((rawP) => {
    const nodes: DictationNode[] = [];
    const re = /\[\[([^\]]+)\]\]/g;
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(rawP)) !== null) {
      if (m.index > last) nodes.push({ type: "text", text: rawP.slice(last, m.index) });
      const id = gaps.length;
      nodes.push({ type: "gap", id, answer: m[1] });
      gaps.push({ id, answer: m[1], before: "", after: "", fullWord: "", contextWithGap: "" });
      last = m.index + m[0].length;
    }
    if (last < rawP.length) nodes.push({ type: "text", text: rawP.slice(last) });
    paragraphs.push(nodes);
  });

  // Compute fullWord (surrounding word letters + answer) and sentence context
  paragraphs.forEach((nodes) => {
    const plainParts = nodes.map((n) =>
      n.type === "text" ? n.text : "…"
    );
    const joined = plainParts.join("");
    nodes.forEach((n, i) => {
      if (n.type !== "gap") return;
      const g = gaps[n.id];
      let beforeWord = "";
      for (let j = i - 1; j >= 0; j--) {
        const nd = nodes[j];
        if (nd.type === "text") {
          const match = nd.text.match(/[А-Яа-яЁё-]+$/);
          if (match) {
            beforeWord = match[0] + beforeWord;
            // continue only if text segment ends at boundary? Stop unless hyphen/letters continue
            break;
          }
          if (!/[а-яА-ЯёЁ]$/.test(nd.text)) break;
        } else {
          beforeWord = nd.answer + beforeWord;
        }
      }
      let afterWord = "";
      for (let j = i + 1; j < nodes.length; j++) {
        const nd = nodes[j];
        if (nd.type === "text") {
          const match = nd.text.match(/^[А-Яа-яЁё-]+/);
          if (match) afterWord = afterWord + match[0];
          break;
        } else {
          afterWord = afterWord + nd.answer;
        }
      }
      g.before = beforeWord;
      g.after = afterWord;
      g.fullWord = (beforeWord + n.answer + afterWord).replace(/^[-]+|[-]+$/g, "") || n.answer;

      // sentence context containing this gap
      const pos = plainParts.slice(0, i).join("").length;
      const leftStr = joined.slice(0, pos);
      const rightStr = joined.slice(pos);
      const leftMatch = leftStr.match(/(?:^|[.!?]\s+)([^.!?]*)$/);
      const leftCtx = leftMatch ? leftMatch[1] : leftStr;
      const rightMatch = rightStr.match(/^[^.!?]*[.!?]?/);
      const rightCtx = rightMatch ? rightMatch[0] : rightStr;
      g.contextWithGap = (leftCtx + "…" + rightCtx.slice(1)).trim();
    });
  });

  return {
    paragraphs,
    gaps,
    fullPlainText: stripMarkup(content),
    gapCount: gaps.length,
  };
}

export function slugify(input: string): string {
  const map: Record<string, string> = {
    а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z",
    и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r",
    с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sch",
    ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
  };
  return input
    .toLowerCase()
    .split("")
    .map((ch) => map[ch] ?? (/[a-z0-9]/.test(ch) ? ch : "-"))
    .join("")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "pravilo";
}
