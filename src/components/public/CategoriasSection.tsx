"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import { cloudinaryLoader } from "@/lib/cloudinary/loader";
import type { CategoryHighlight } from "@/lib/catalog";

const LABELS: Record<string, string> = {
  remeras: "REMERAS",
  pantalones: "PANTALONES",
  buzos: "BUZOS",
  accesorios: "ACCESORIOS",
};

/**
 * Tres paneles grandes por categoría. En compu, el panel con el mouse
 * se expande y los otros se achican (efecto acordeón).
 */
export default function CategoriasSection({ items }: { items: CategoryHighlight[] }) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from(".cat-head > span > span", {
        yPercent: 110,
        duration: 1.1,
        ease: "expo.out",
        stagger: 0.08,
        scrollTrigger: { trigger: ".cat-head", start: "top 85%" },
      });
      gsap.from(".cat-panel", {
        clipPath: "inset(100% 0 0 0)",
        duration: 1.3,
        ease: "expo.out",
        stagger: 0.12,
        scrollTrigger: { trigger: ".cat-grid", start: "top 80%" },
      });
    },
    { scope: ref }
  );

  const visible = items.filter((c) => c.count > 0);
  if (visible.length === 0) return null;

  return (
    <section ref={ref} className="bg-background py-20 md:py-28">
      <div className="mx-auto mb-10 flex max-w-7xl items-end justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <h2 className="cat-head font-bebas text-[clamp(48px,8vw,120px)] leading-[0.85] text-brand-green">
          <span className="line-mask"><span>COMPRÁ POR</span></span>
          <span className="line-mask"><span className="text-outline-green">CATEGORÍA</span></span>
        </h2>
        <p className="hidden max-w-[220px] text-sm text-muted-foreground md:block">
          Elegí por dónde empezar. Todo lo que ves está disponible para comprar hoy.
        </p>
      </div>

      <div className="cat-grid flex h-[78vh] min-h-[520px] flex-col gap-2 px-2 md:flex-row md:px-4">
        {visible.map((c, i) => (
          <Link
            key={c.category}
            href={`/tienda?categoria=${c.category}`}
            data-cursor="VER"
            className="cat-panel group relative flex-1 overflow-hidden bg-green-dark transition-[flex-grow] duration-700 ease-[cubic-bezier(.22,1,.36,1)] md:hover:flex-[2.2]"
          >
            {c.image && (
              <Image
                src={c.image}
                alt={LABELS[c.category] ?? c.category}
                fill
                loader={cloudinaryLoader}
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover opacity-80 transition-[transform,opacity] duration-1000 ease-out group-hover:scale-105 group-hover:opacity-100"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-green-dark/90 via-green-dark/10 to-transparent" />

            <span className="absolute left-5 top-5 label-tag text-[11px] text-brand-cream/80">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="absolute right-5 top-5 label-tag text-[11px] text-brand-cream/80">
              {c.count} {c.count === 1 ? "PRODUCTO" : "PRODUCTOS"}
            </span>

            <div className="absolute inset-x-5 bottom-5 flex items-end justify-between">
              <h3 className="font-bebas text-[clamp(40px,5vw,84px)] leading-none text-brand-cream">
                {LABELS[c.category] ?? c.category.toUpperCase()}
              </h3>
              <span className="mb-2 flex h-12 w-12 items-center justify-center border border-brand-cream/50 text-brand-cream transition-all duration-500 group-hover:rotate-[-45deg] group-hover:bg-brand-cream group-hover:text-brand-green">
                →
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
