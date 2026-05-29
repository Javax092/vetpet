"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

export function CopyButton({
  value,
  className
}: {
  value: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
      }}
      className={cn("rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700", className)}
    >
      {copied ? "URL copiada" : "Copiar URL do webhook"}
    </button>
  );
}
