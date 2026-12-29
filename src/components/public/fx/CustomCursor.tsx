"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";

/**
 * Cursor propio (solo con mouse): un punto crema con mezcla "difference"
 * que sigue al mouse con inercia, crece sobre links/botones y muestra un
 * texto sobre elementos con `data-cursor="VER"` (por ejemplo, productos).
 */
export default function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return;
    const frame = requestAnimationFrame(() => setEnabled(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const dot = dotRef.current;
    if (!enabled || !dot) return;

    document.documentElement.classList.add("has-custom-cursor");
    const xTo = gsap.quickTo(dot, "x", { duration: 0.35, ease: "power3.out" });
    const yTo = gsap.quickTo(dot, "y", { duration: 0.35, ease: "power3.out" });

    // Hasta que se mueve el mouse no se sabe dónde está: el punto queda oculto.
    gsap.set(dot, { opacity: 0 });
    let placed = false;
    const onMove = (e: PointerEvent) => {
      if (!placed) {
        placed = true;
        xTo(e.clientX, e.clientX);
        yTo(e.clientY, e.clientY);
        gsap.to(dot, { opacity: 1, duration: 0.2 });
      }
      xTo(e.clientX);
      yTo(e.clientY);
      const el = e.target as HTMLElement | null;
      const labeled = el?.closest<HTMLElement>("[data-cursor]");
      const interactive = el?.closest("a, button, [role=button], input, select, textarea, label");
      setLabel(labeled?.dataset.cursor ?? null);
      dot.dataset.state = labeled ? "label" : interactive ? "hover" : "idle";
    };
    const onDown = () => gsap.to(dot, { scale: 0.8, duration: 0.15 });
    const onUp = () => gsap.to(dot, { scale: 1, duration: 0.2 });
    const onLeave = () => gsap.to(dot, { opacity: 0, duration: 0.2 });
    const onEnter = () => gsap.to(dot, { opacity: 1, duration: 0.2 });

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    document.addEventListener("pointerleave", onLeave);
    document.addEventListener("pointerenter", onEnter);
    return () => {
      document.documentElement.classList.remove("has-custom-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("pointerenter", onEnter);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={dotRef}
      aria-hidden
      data-state="idle"
      className="vm-cursor pointer-events-none fixed left-0 top-0 z-[9999]"
    >
      <span className="vm-cursor-label">{label}</span>
    </div>
  );
}
