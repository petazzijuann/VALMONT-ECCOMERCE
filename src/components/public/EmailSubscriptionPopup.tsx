"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useCartStore } from "@/store/cart";
import NewsletterForm, { NEWSLETTER_KEY } from "./NewsletterForm";

/**
 * Invitación a la lista. Aparece en una esquina, sin tapar la página, recién
 * cuando la persona ya recorrió media portada.
 */
export default function EmailSubscriptionPopup() {
  const [visible, setVisible] = useState(false);
  const cartOpen = useCartStore((s) => s.isOpen);

  useEffect(() => {
    try { if (localStorage.getItem(NEWSLETTER_KEY)) return; } catch { return; }
    const onScroll = () => {
      const half = (document.documentElement.scrollHeight - window.innerHeight) * 0.5;
      if (window.scrollY < half) return;
      setVisible(true);
      window.removeEventListener("scroll", onScroll);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function dismiss() {
    try { localStorage.setItem(NEWSLETTER_KEY, "dismissed"); } catch {}
    setVisible(false);
  }

  if (!visible || cartOpen) return null;

  return (
    <aside
      aria-label="Lista de novedades"
      className="card-reveal fixed inset-x-3 bottom-3 z-30 border border-green-mid bg-brand-green p-5 text-brand-cream shadow-2xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-96 sm:p-6"
    >
      <button type="button" onClick={dismiss} aria-label="Cerrar" className="absolute right-2 top-2 p-2 text-cream-dark transition-colors hover:text-brand-cream">
        <X size={18} />
      </button>
      <h2 className="pr-8 font-bebas text-3xl leading-none">Enterate primero</h2>
      <p className="mb-4 mt-2 text-sm text-cream-dark">Entra poca cantidad de cada prenda. Te avisamos por email cuando llega algo nuevo.</p>
      <NewsletterForm onDone={() => setTimeout(() => setVisible(false), 2500)} />
    </aside>
  );
}
