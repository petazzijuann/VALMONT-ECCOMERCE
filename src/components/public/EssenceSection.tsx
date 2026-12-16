"use client";

import { useRef } from "react";
import Link from "next/link";
import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import Magnetic from "./fx/Magnetic";

const STATEMENT =
  "VALMONT nace de una idea simple: la moda no sigue tendencias, las crea. Cada prenda es una declaración — calidad premium, diseño urbano y un carácter que no se negocia.";

/** Manifiesto: las palabras se iluminan una por una al scrollear. */
export default function EssenceSection() {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.fromTo(
        ".es-word",
        { opacity: 0.15 },
        {
          opacity: 1,
          ease: "none",
          stagger: 0.05,
          scrollTrigger: { trigger: ".es-text", start: "top 80%", end: "bottom 45%", scrub: true },
        }
      );
      gsap.from(".es-year", {
        yPercent: 100,
        duration: 1.4,
        ease: "expo.out",
        scrollTrigger: { trigger: ref.current, start: "top 75%" },
      });
    },
    { scope: ref }
  );

  return (
    <section ref={ref} className="relative overflow-hidden bg-green-dark px-4 py-28 text-brand-cream sm:px-6 md:py-40 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-16 md:grid-cols-12">
        <div className="md:col-span-4">
          <p className="label-tag mb-4 text-[11px] tracking-[0.3em] text-cream-dark">NUESTRA ESENCIA</p>
          <div className="overflow-hidden">
            <p className="es-year font-bebas text-[clamp(96px,14vw,200px)] leading-[0.8] text-outline-cream">2026</p>
          </div>
          <p className="label-tag mt-4 text-[11px] tracking-[0.3em] text-cream-dark">ROSARIO, SANTA FE</p>
        </div>

        <div className="md:col-span-8">
          <p className="es-text font-bebas text-[clamp(36px,4.6vw,72px)] leading-[1.02]">
            {STATEMENT.split(" ").map((w, i) => (
              <span key={i} className="es-word inline-block pr-[0.25em]">
                {w}
              </span>
            ))}
          </p>
          <div className="mt-12">
            <Magnetic>
              <Link
                href="/tienda"
                className="group relative inline-flex items-center gap-3 overflow-hidden border border-brand-cream px-8 py-4 text-sm font-bold tracking-widest"
              >
                <span className="relative z-10 transition-colors duration-500 group-hover:text-brand-green">
                  DESCUBRÍ LA COLECCIÓN →
                </span>
                <span className="absolute inset-0 origin-bottom scale-y-0 bg-brand-cream transition-transform duration-500 ease-out group-hover:scale-y-100" />
              </Link>
            </Magnetic>
          </div>
        </div>
      </div>
    </section>
  );
}
