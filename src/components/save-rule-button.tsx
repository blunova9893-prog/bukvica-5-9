"use client";

import { Bookmark } from "lucide-react";
import { useStore } from "@/lib/store";

export function SaveRuleButton({ ruleId, small = false }: { ruleId: string; small?: boolean }) {
  const { savedIds, toggleSaveRule } = useStore();
  const saved = savedIds.includes(ruleId);

  return (
    <button
      type="button"
      onClick={() => toggleSaveRule(ruleId)}
      aria-pressed={saved}
      className={`inline-flex items-center gap-1.5 rounded-full font-medium transition-colors ${
        small ? "px-2.5 py-1 text-xs" : "px-4 py-2 text-sm border"
      } ${
        saved
          ? small
            ? "bg-[#5E6B3C]/15 text-[#46522A]"
            : "border-[#5E6B3C]/40 bg-[#5E6B3C]/12 text-[#46522A]"
          : small
            ? "text-[#5D554B] hover:bg-[#24201B]/6"
            : "border-[#24201B]/20 bg-[#FBF8F1] text-[#24201B] hover:border-[#5E6B3C]"
      }`}
    >
      <Bookmark className={small ? "h-3.5 w-3.5" : "h-4 w-4"} fill={saved ? "currentColor" : "none"} />
      {saved ? "В закладках" : "В закладки"}
    </button>
  );
}
