"use client";

import { useState } from "react";

export const NEWSLETTER_KEY = "valmont_email_popup";

type Status = "idle" | "loading" | "success" | "duplicate" | "error";

const MESSAGE: Partial<Record<Status, string>> = {
  success:   "¡Listo! Te avisamos cuando entre algo nuevo.",
  duplicate: "Ese email ya estaba en la lista.",
  error:     "No pudimos anotarte. Intentá de nuevo.",
};

/** Alta a la lista de novedades. La usan el pie y el aviso flotante. */
export default function NewsletterForm({ onDone }: { onDone?: () => void }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (status === "loading") return;
    setStatus("loading");
    try {
      const res = await fetch("/api/subscriptions", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email }),
      });
      if (res.ok || res.status === 409) {
        setStatus(res.ok ? "success" : "duplicate");
        try { localStorage.setItem(NEWSLETTER_KEY, "subscribed"); } catch {}
        onDone?.();
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  }

  return (
    <div>
      {status !== "success" && (
        <form onSubmit={handleSubmit} className="flex">
          <input
            type="email"
            required
            autoComplete="email"
            aria-label="Tu email"
            placeholder="tu@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="min-w-0 flex-1 border border-r-0 border-brand-cream/30 bg-transparent px-4 py-3 text-base text-brand-cream transition-colors placeholder:text-cream-dark/60 focus:border-brand-cream focus:outline-none sm:text-sm"
          />
          <button
            type="submit"
            disabled={status === "loading"}
            className="shrink-0 bg-brand-cream px-5 text-sm font-bold text-brand-green transition-colors hover:bg-white disabled:opacity-60"
          >
            {status === "loading" ? "…" : "Sumarme"}
          </button>
        </form>
      )}
      <p role="status" className="mt-2 text-sm text-brand-cream empty:mt-0">{MESSAGE[status]}</p>
    </div>
  );
}
