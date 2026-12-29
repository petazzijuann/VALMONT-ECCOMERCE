"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import { cloudinaryLoader } from "@/lib/cloudinary/loader";
import { categoryLabel } from "@/lib/site";
import { CATEGORY_IMAGES } from "@/data/campaign";
import type { CategoryHighlight } from "@/lib/catalog";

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
    <section ref={ref} className="bg-background pb-20 pt-4 md:pb-28 md:pt-8">
      <div className="mx-auto mb-10 flex max-w-7xl items-end justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <h2 className="cat-head font-bebas text-[clamp(48px,8vw,120px)] leading-[0.95] text-brand-green">
          <span className="line-mask"><span>COMPRÁ POR</span></span>
          <span className="line-mask"><span className="text-outline-green">CATEGORÍA</span></span>
        </h2>
        <p className="hidden max-w-[220px] text-sm text-muted-foreground md:block">
          Elegí por dónde empezar. Todo lo que ves está disponible para comprar hoy.
        </p>
      </div>

      <div className="cat-grid flex flex-col gap-2 px-2 md:h-[78vh] md:min-h-[520px] md:flex-row md:px-4">
        {visible.map((c) => {
          const campaign = CATEGORY_IMAGES[c.category];
          const label = categoryLabel(c.category) ?? c.category;
          return (
            <Link
              key={c.category}
              href={`/tienda?categoria=${c.category}`}
              data-cursor="VER"
              className="cat-panel group relative aspect-[5/4] overflow-hidden bg-green-dark transition-[flex-grow] duration-700 ease-[cubic-bezier(.22,1,.36,1)] md:aspect-auto md:flex-1 md:hover:flex-[1.7]"
            >
              {(campaign || c.image) && (
                <Image
                  src={campaign?.src ?? c.image!}
                  alt=""
                  fill
                  loader={campaign ? undefined : cloudinaryLoader}
                  sizes="(max-width: 768px) 100vw, 50vw"
                  style={{ objectPosition: campaign?.focus }}
                  className="object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.03]"
                />
              )}
              <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-green-dark/85 to-transparent" />

              <div className="absolute inset-x-5 bottom-5 flex items-end justify-between text-brand-cream">
                <h3 className="font-bebas text-[clamp(44px,5vw,84px)] leading-none">
                  {label}
                  <span className="mt-1 block font-inter text-sm normal-case tracking-normal text-brand-cream/85">
                    {c.count} {c.count === 1 ? "prenda" : "prendas"}
                  </span>
                </h3>
                <span aria-hidden className="flex h-12 w-12 items-center justify-center border border-brand-cream/60 transition-colors duration-500 group-hover:bg-brand-cream group-hover:text-brand-green">
                  →
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
