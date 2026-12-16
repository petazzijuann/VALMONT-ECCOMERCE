"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

const ROW_A = ["URBANO ELEGANTE", "NUEVA COLECCIÓN", "HECHO EN ARGENTINA", "EDICIÓN LIMITADA"];
const ROW_B = ["VALMONT", "DEFINÍ TU ESTILO", "VALMONT", "ROSARIO 2026"];

/**
 * Dos filas de texto que se desplazan en sentidos opuestos. La velocidad
 * aumenta con la velocidad del scroll y cambia de sentido al scrollear
 * hacia arriba.
 */
export default function MarqueeSection() {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const rows = gsap.utils.toArray<HTMLElement>(".mq-track");
      const tweens = rows.map((row, i) =>
        gsap.to(row, {
          xPercent: i % 2 === 0 ? -50 : 0,
          startAt: { xPercent: i % 2 === 0 ? 0 : -50 },
          duration: 28,
          ease: "none",
          repeat: -1,
        })
      );

      let direction = 1;
      const st = ScrollTrigger.create({
        trigger: ref.current,
        start: "top bottom",
        end: "bottom top",
        onUpdate: (self) => {
          const v = self.getVelocity();
          if (v !== 0) direction = v > 0 ? 1 : -1;
          const boost = 1 + Math.min(Math.abs(v) / 250, 6);
          tweens.forEach((t) => {
            gsap.to(t, { timeScale: boost * direction, duration: 0.15, overwrite: true });
            gsap.to(t, { timeScale: direction, duration: 1.2, delay: 0.15, ease: "power2.out", overwrite: false });
          });
        },
      });

      return () => st.kill();
    },
    { scope: ref }
  );

  const row = (items: string[], outline: boolean) => (
    <div className="mq-track flex w-max whitespace-nowrap will-change-transform">
      {[0, 1].map((copy) => (
        <div key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
          {[...items, ...items].map((t, i) => (
            <span key={i} className="flex items-center">
              <span
                className={`font-bebas px-6 text-[clamp(44px,7vw,110px)] leading-none ${
                  outline ? "text-outline-cream" : "text-brand-cream"
                }`}
              >
                {t}
              </span>
              <span className="text-[clamp(20px,2.5vw,36px)] text-cream-dark">✦</span>
            </span>
          ))}
        </div>
      ))}
    </div>
  );

  return (
    <div ref={ref} className="relative overflow-hidden bg-brand-green py-8 md:py-12" aria-label="VALMONT — urbano elegante">
      <div className="-rotate-2 scale-105 space-y-2">
        {row(ROW_A, false)}
        {row(ROW_B, true)}
      </div>
    </div>
  );
}
