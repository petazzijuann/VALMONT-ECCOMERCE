"use client";

import { useRef } from "react";
import Link from "next/link";
import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import WebGLImage from "./fx/WebGLImage";
import Magnetic from "./fx/Magnetic";
import { HERO } from "@/data/campaign";

const TITLE = "VALMONT";

/**
 * Portada: foto de campaña a pantalla completa con efecto WebGL, título
 * gigante que entra letra por letra y parallax al scrollear.
 * Las fotos (una ancha y una vertical para el celular) están en data/campaign.
 */

export default function HeroSection() {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
      tl.from(".hero-curtain", { scaleY: 1, duration: 1.1, ease: "expo.inOut" })
        .from(".hero-letter", { yPercent: 110, duration: 1.3, stagger: 0.06 }, "-=0.45")
        .from(".hero-line > span", { yPercent: 110, duration: 1, stagger: 0.08 }, "-=1.05")
        .from(".hero-fade", { opacity: 0, y: 16, duration: 0.9, stagger: 0.08 }, "-=0.8");

      // Parallax al scrollear: la foto baja y se oscurece, el título sube.
      const st = { trigger: ref.current, start: "top top", end: "bottom top", scrub: true };
      gsap.to(".hero-media", { yPercent: 18, scale: 1.06, ease: "none", scrollTrigger: st });
      gsap.to(".hero-shade", { opacity: 0.75, ease: "none", scrollTrigger: st });
      gsap.to(".hero-title", { yPercent: -35, ease: "none", scrollTrigger: st });
      gsap.to(".hero-copy", { y: -80, opacity: 0, ease: "none", scrollTrigger: { ...st, end: "45% top" } });
    },
    { scope: ref }
  );

  return (
    <section
      ref={ref}
      className="relative flex min-h-[max(560px,calc(100svh-6rem))] flex-col overflow-hidden bg-green-dark text-brand-cream"
    >
      {/* Foto */}
      <div className="hero-media absolute inset-0 will-change-transform">
        <WebGLImage
          src={HERO.src}
          mobileSrc={HERO.mobileSrc}
          alt={HERO.alt}
          priority
          strength={1.1}
          focus={{ x: 0.62, y: 0.12 }}
          className="h-full w-full"
        />
      </div>

      {/* Sombras para que el texto se lea */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-green-dark via-green-dark/30 via-45% to-transparent to-75%" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-green-dark/50 via-transparent via-50% to-transparent max-md:hidden" />
      <div className="hero-shade pointer-events-none absolute inset-0 bg-green-dark opacity-0" />

      {/* Telón de entrada */}
      <div className="hero-curtain pointer-events-none absolute inset-0 z-30 origin-top scale-y-0 bg-green-dark" />

      {/* Fila superior */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl items-start justify-between px-4 pt-6 sm:px-6 md:pt-8 lg:px-8">
        <p className="hero-fade label-tag text-[11px] tracking-[0.3em] text-cream-dark">
          NUEVA COLECCIÓN · 2026
        </p>
        <p className="hero-fade label-tag hidden text-[11px] tracking-[0.3em] text-cream-dark sm:block">
          ROSARIO — ARGENTINA
        </p>
      </div>

      {/* Texto principal */}
      <div className="hero-copy relative z-10 mx-auto mt-auto w-full max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <h2 className="font-bebas text-[clamp(44px,min(7vw,11svh),104px)] leading-[0.9]">
          <span className="hero-line line-mask"><span>URBANO</span></span>
          <span className="hero-line line-mask"><span className="text-outline-cream">ELEGANTE</span></span>
        </h2>
        <p className="hero-fade mt-4 max-w-sm text-sm leading-relaxed text-brand-cream/80 sm:text-base">
          Remeras, buzos y pantalones elegidos uno por uno. Entran pocas unidades
          por talle y se van rápido.
        </p>
        <div className="hero-fade mt-6 flex flex-wrap items-center gap-3 md:gap-4">
          <Magnetic>
            <Link
              href="/tienda"
              className="group relative inline-flex items-center gap-3 overflow-hidden bg-brand-cream px-8 py-4 text-sm font-bold tracking-widest text-brand-green"
            >
              <span className="relative z-10">COMPRAR AHORA</span>
              <span className="relative z-10 transition-transform duration-300 group-hover:translate-x-1">→</span>
              <span className="absolute inset-0 origin-left scale-x-0 bg-white transition-transform duration-500 ease-out group-hover:scale-x-100" />
            </Link>
          </Magnetic>
          <Magnetic>
            <Link
              href="#nuevos"
              className="inline-flex items-center border border-brand-cream/50 px-8 py-4 text-sm font-bold tracking-widest text-brand-cream transition-colors hover:border-brand-cream hover:bg-brand-cream/10"
            >
              NUEVOS INGRESOS
            </Link>
          </Magnetic>
        </div>
      </div>

      {/* Título gigante */}
      <h1
        aria-label={TITLE}
        className="hero-title pointer-events-none relative z-10 mt-4 flex justify-center overflow-hidden pb-[1vw] pt-[1vw] font-bebas leading-[0.85] text-brand-cream md:mt-2"
        // Se achica en pantallas bajas para que entre entero junto con los botones.
        style={{ fontSize: "max(min(29vw, 120px), min(29vw, 38svh, 94svh - 430px, 360px))" }}
      >
        {TITLE.split("").map((letter, i) => (
          <span key={i} aria-hidden className="hero-letter inline-block">
            {letter}
          </span>
        ))}
      </h1>

      {/* Indicador de scroll */}
      <div className="hero-fade absolute right-6 top-1/2 z-10 hidden -translate-y-1/2 flex-col items-center gap-3 md:flex">
        <span className="label-tag text-[10px] tracking-[0.3em] text-cream-dark [writing-mode:vertical-rl]">
          SCROLL
        </span>
        <span className="relative h-16 w-px overflow-hidden bg-cream-dark/30">
          <span className="absolute inset-x-0 top-0 h-1/2 animate-[scrollLine_1.6s_ease-in-out_infinite] bg-brand-cream" />
        </span>
      </div>

      <style>{`
        @keyframes scrollLine {
          0%   { transform: translateY(-100%); }
          100% { transform: translateY(200%); }
        }
      `}</style>
    </section>
  );
}
