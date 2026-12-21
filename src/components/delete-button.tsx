"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

export function DeleteButton({
  onDelete,
  redirectTo,
  label = "Удалить",
  small = false,
}: {
  onDelete: () => { ok: boolean; error?: string };
  redirectTo?: string;
  label?: string;
  small?: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  function run() {
    setError("");
    const res = onDelete();
    if (!res.ok) {
      setError(res.error || "Не удалось удалить.");
      setConfirming(false);
      return;
    }
    if (redirectTo) router.push(redirectTo);
    router.refresh();
  }

  if (!confirming) {
    return (
      <span className="inline-flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className={`inline-flex items-center gap-1.5 rounded-full font-medium text-[#B33E1B] transition-colors hover:bg-[#D4552D]/10 ${
            small ? "px-2.5 py-1 text-xs" : "border border-[#D4552D]/30 px-4 py-2 text-sm"
          }`}
        >
          <Trash2 className={small ? "h-3.5 w-3.5" : "h-4 w-4"} />
          {label}
        </button>
        {error && <span className="text-xs text-[#B33E1B]">{error}</span>}
      </span>
    );
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 rounded-full bg-[#D4552D]/8 px-2 py-1">
      <span className="px-1 text-xs font-medium text-[#8A2E12]">Точно удалить?</span>
      <button
        type="button"
        onClick={run}
        className="rounded-full bg-[#D4552D] px-2.5 py-1 text-xs font-semibold text-white"
      >
        Да, удалить
      </button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className="rounded-full bg-white px-2.5 py-1 text-xs text-[#5D554B]"
      >
        Отмена
      </button>
    </span>
  );
}
