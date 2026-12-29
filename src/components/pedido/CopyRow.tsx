"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Dato para transferir, con botón para copiarlo. */
export default function CopyRow({ label, value, copy }: { label: string; value: string; copy?: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(copy ?? value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {} // sin permiso de portapapeles: el dato queda a la vista
  }

  return (
    <div className="flex items-center justify-between gap-4 border-b border-green-mid py-3 last:border-b-0">
      <div className="min-w-0">
        <p className="text-xs text-cream-dark">{label}</p>
        <p className="break-words text-sm font-medium tabular-nums sm:text-base">{value}</p>
      </div>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? `${label} copiado` : `Copiar ${label}`}
        className="flex shrink-0 items-center gap-1.5 border border-brand-cream/40 px-3 py-2 text-xs transition-colors hover:border-brand-cream hover:bg-brand-cream/10"
      >
        {copied ? <Check size={14} /> : <Copy size={14} />}
        <span aria-live="polite">{copied ? "Copiado" : "Copiar"}</span>
      </button>
    </div>
  );
}
