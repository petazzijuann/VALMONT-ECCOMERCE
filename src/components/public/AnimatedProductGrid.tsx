"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import ProductCard from "./ProductCard";
import type { ProductPublic } from "@/types";

/**
 * "Nuevos ingresos": en compu la sección queda fija y los productos se
 * desplazan en horizontal con el scroll (con contador y barra de progreso).
 * En celular es un carrusel horizontal nativo con snap.
 */
export default function AnimatedProductGrid({ products }: { products: ProductPublic[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(1);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      gsap.from(".ni-head > span > span", {
        yPercent: 110,
        duration: 1.1,
        ease: "expo.out",
        stagger: 0.08,
        scrollTrigger: { trigger: sectionRef.current, start: "top 80%" },
      });

      const mm = gsap.matchMedia();
      mm.add("(min-width: 768px)", () => {
        const track = trackRef.current;
        if (!track) return;
        const distance = () => Math.max(0, track.scrollWidth - window.innerWidth + 64);
        // alto del menú fijo (barra de anuncios + navbar) para no quedar tapado
        const navH = () => (document.querySelector<HTMLElement>("[data-site-header]")?.offsetHeight ?? 0);

        gsap.to(track, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: () => `top ${navH()}`,
            end: () => `+=${distance()}`,
            pin: true,
            scrub: 0.8,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              setCurrent(Math.min(products.length, 1 + Math.round(self.progress * (products.length - 1))));
              gsap.set(".ni-progress", { scaleX: self.progress });
            },
          },
        });

        // leve inclinación de las tarjetas según la velocidad
        gsap.utils.toArray<HTMLElement>(".ni-card").forEach((card, i) => {
          gsap.from(card, { y: 80 + (i % 3) * 30, opacity: 0, duration: 1, ease: "expo.out", delay: i * 0.05,
            scrollTrigger: { trigger: sectionRef.current, start: "top 70%" } });
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [products.length] }
  );

  if (products.length === 0) return null;

  return (
    <section
      id="nuevos"
      ref={sectionRef}
      className="relative flex flex-col justify-center overflow-hidden bg-brand-cream py-16 md:min-h-[calc(100svh-96px)] md:py-10"
    >
      <div className="mx-auto mb-10 flex w-full max-w-7xl items-end justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <div>
          <p className="label-tag mb-3 text-[11px] tracking-[0.3em] text-green-mid">RECIÉN LLEGADOS</p>
          <h2 className="ni-head font-bebas text-[clamp(48px,8vw,120px)] leading-[0.85] text-brand-green">
            <span className="line-mask"><span>NUEVOS</span></span>
            <span className="line-mask"><span className="text-outline-green">INGRESOS</span></span>
          </h2>
        </div>
        <div className="hidden items-end gap-6 md:flex">
          <p className="font-bebas text-6xl leading-none text-brand-green tabular-nums">
            {String(current).padStart(2, "0")}
            <span className="text-2xl text-green-mid">/{String(products.length).padStart(2, "0")}</span>
          </p>
          <Link
            href="/tienda"
            className="label-tag mb-1 border-b border-brand-green pb-1 text-brand-green transition-opacity hover:opacity-60"
          >
            VER TODO →
          </Link>
        </div>
      </div>

      <div
        ref={trackRef}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 scrollbar-none sm:px-6 md:snap-none md:overflow-visible md:pl-[max(2rem,calc((100vw-80rem)/2+2rem))] md:pr-8"
      >
        {products.map((product, i) => (
          <div
            key={product.id}
            className={`ni-card w-[72vw] shrink-0 snap-start sm:w-[44vw] md:w-[26vw] lg:w-[22vw] ${
              i % 2 === 1 ? "md:mt-16" : ""
            }`}
          >
            <ProductCard product={product} />
          </div>
        ))}
        <Link
          href="/tienda"
          data-cursor="VER"
          className="ni-card group flex aspect-[3/4] w-[72vw] shrink-0 snap-start self-start items-center justify-center bg-brand-green text-brand-cream sm:w-[44vw] md:w-[26vw] lg:w-[22vw]"
        >
          <span className="text-center font-bebas text-5xl leading-none transition-transform duration-500 group-hover:scale-110">
            VER TODA
            <br />
            LA TIENDA →
          </span>
        </Link>
      </div>

      <div className="mx-auto mt-8 hidden h-px w-full max-w-7xl bg-brand-green/20 md:block">
        <div className="ni-progress h-full origin-left scale-x-0 bg-brand-green" />
      </div>
    </section>
  );
}
