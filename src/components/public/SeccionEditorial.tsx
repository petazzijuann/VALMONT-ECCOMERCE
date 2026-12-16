"use client";

import { useRef } from "react";
import Link from "next/link";
import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import WebGLImage from "./fx/WebGLImage";

interface ImageItem {
  src: string;
  alt: string;
}

interface Props {
  label: string;
  title: string;
  images: [ImageItem, ImageItem];
  description?: string;
  href?: string;
  /** Fondo verde oscuro en vez de claro. */
  dark?: boolean;
  /** Invierte la disposición (foto grande a la derecha). */
  reverse?: boolean;
}

/**
 * Sección tipo lookbook: título gigante que se desliza con el scroll,
 * dos fotos superpuestas con parallax a distinta velocidad y efecto WebGL
 * al pasar el mouse.
 */
export default function SeccionEditorial({
  label,
  title,
  images,
  description,
  href = "/tienda",
  dark = false,
  reverse = false,
}: Props) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const st = { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: true };

      gsap.fromTo(".ed-bigtitle", { xPercent: reverse ? -25 : 5 }, { xPercent: reverse ? 5 : -25, ease: "none", scrollTrigger: st });
      gsap.fromTo(".ed-img-a", { yPercent: 8 }, { yPercent: -8, ease: "none", scrollTrigger: st });
      gsap.fromTo(".ed-img-b", { yPercent: 30 }, { yPercent: -30, ease: "none", scrollTrigger: st });

      gsap.from(".ed-reveal", {
        clipPath: "inset(0 0 100% 0)",
        duration: 1.4,
        ease: "expo.out",
        stagger: 0.15,
        scrollTrigger: { trigger: ref.current, start: "top 70%" },
      });
      gsap.from(".ed-copy > *", {
        y: 30,
        opacity: 0,
        duration: 1,
        ease: "expo.out",
        stagger: 0.08,
        scrollTrigger: { trigger: ".ed-copy", start: "top 85%" },
      });
    },
    { scope: ref }
  );

  const fg = dark ? "text-brand-cream" : "text-brand-green";
  const outline = dark ? "text-outline-cream" : "text-outline-green";

  return (
    <section
      ref={ref}
      className={`relative overflow-hidden py-24 md:py-36 ${dark ? "bg-green-dark" : "bg-background"}`}
    >
      {/* Título gigante que cruza la sección */}
      <p
        aria-hidden
        className={`ed-bigtitle pointer-events-none absolute left-0 top-10 whitespace-nowrap font-bebas text-[clamp(120px,22vw,360px)] leading-none opacity-90 ${outline}`}
      >
        {title} · {title}
      </p>

      <div
        className={`relative mx-auto grid max-w-7xl grid-cols-12 items-end gap-4 px-4 pt-[12vw] sm:px-6 lg:px-8 ${
          reverse ? "[direction:rtl]" : ""
        }`}
      >
        {/* Foto grande */}
        <div className="ed-img-a col-span-12 [direction:ltr] md:col-span-7">
          <div className="ed-reveal" data-cursor="VER">
            <Link href={href} aria-label={`Ver colección ${title}`}>
              <WebGLImage
                src={images[0].src}
                alt={images[0].alt}
                sizes="(max-width: 768px) 100vw, 60vw"
                className="aspect-[4/5] w-full"
                strength={0.9}
              />
            </Link>
          </div>
        </div>

        {/* Foto chica + texto */}
        <div className="col-span-12 flex flex-col gap-8 [direction:ltr] md:col-span-5">
          <div className="ed-img-b ed-reveal w-2/3 self-end md:w-4/5" data-cursor="VER">
            <Link href={href} aria-label={`Ver colección ${title}`}>
              <WebGLImage
                src={images[1].src}
                alt={images[1].alt}
                sizes="(max-width: 768px) 70vw, 35vw"
                className="aspect-[3/4] w-full"
                strength={0.9}
              />
            </Link>
          </div>

          <div className="ed-copy">
            <p className={`label-tag mb-3 text-[11px] tracking-[0.3em] ${dark ? "text-cream-dark" : "text-green-mid"}`}>
              {label}
            </p>
            <h2 className={`font-bebas text-[clamp(48px,6vw,96px)] leading-[0.85] ${fg}`}>{title}</h2>
            {description && (
              <p className={`mt-4 max-w-sm text-sm leading-relaxed ${dark ? "text-brand-cream/70" : "text-muted-foreground"}`}>
                {description}
              </p>
            )}
            <Link
              href={href}
              className={`label-tag mt-6 inline-flex items-center gap-2 border-b pb-1 transition-opacity hover:opacity-60 ${
                dark ? "border-brand-cream text-brand-cream" : "border-brand-green text-brand-green"
              }`}
            >
              EXPLORAR LA COLECCIÓN →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
