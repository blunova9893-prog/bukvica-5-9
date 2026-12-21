"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy } from "lucide-react";
import { useStore } from "@/lib/store";

export function DuplicateButton({
  kind,
  id,
  editAfter = true,
  label = "Сделать мою копию",
}: {
  kind: "rule" | "exercise" | "text";
  id: string;
  editAfter?: boolean;
  label?: string;
}) {
  const store = useStore();
  const [error, setError] = useState("");
  const router = useRouter();

  function run() {
    setError("");
    const res =
      kind === "rule"
        ? store.duplicateRule(id)
        : kind === "exercise"
          ? store.duplicateExercise(id)
          : store.duplicateText(id);
    if (!res.ok) {
      if (res.needLogin) {
        router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      setError(res.error || "Не получилось скопировать.");
      return;
    }
    if (kind === "rule" && res.slug) {
      router.push(editAfter ? `/rules/${res.slug}/edit` : `/rules/${res.slug}`);
    } else if (res.id) {
      if (kind === "exercise") router.push(editAfter ? `/exercises/${res.id}/edit` : `/exercises/${res.id}`);
      else router.push(editAfter ? `/texts/${res.id}/edit` : `/texts/${res.id}`);
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button type="button" onClick={run} className="btn btn-paper px-4 py-2 text-sm">
        <Copy className="h-4 w-4" />
        {label}
      </button>
      {error && <span className="text-xs text-[#B33E1B]">{error}</span>}
    </span>
  );
}
