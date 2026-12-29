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
  title: string;
  images: [ImageItem, ImageItem];
  description?: string;
  href?: string;
  linkLabel?: string;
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
  title,
  images,
  description,
  href = "/tienda",
  linkLabel = "Ver la tienda",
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
      gsap.fromTo(".ed-img-b", { yPercent: 14 }, { yPercent: -14, ease: "none", scrollTrigger: st });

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
      className={`relative overflow-hidden py-20 md:py-28 ${dark ? "bg-green-dark" : "bg-background"}`}
    >
      {/* Título gigante que cruza la sección */}
      <p
        aria-hidden
        className={`ed-bigtitle pointer-events-none absolute left-0 top-10 whitespace-nowrap font-bebas text-[clamp(120px,22vw,360px)] leading-none opacity-90 ${outline}`}
      >
        {title} · {title}
      </p>

      <div className="relative mx-auto grid max-w-7xl grid-cols-12 items-center gap-x-4 gap-y-10 px-4 pt-[14vw] sm:px-6 md:pt-[9vw] lg:px-8">
        {/* Foto grande */}
        <div className={`ed-img-a col-span-12 md:col-span-6 ${reverse ? "md:order-2 md:col-start-7" : ""}`}>
          <div className="ed-reveal" data-cursor="VER">
            <Link href={href} aria-label={`Ver colección ${title}`}>
              <WebGLImage
                src={images[0].src}
                alt={images[0].alt}
                sizes="(max-width: 768px) 100vw, 50vw"
                className="aspect-[4/5] w-full"
                strength={0.9}
              />
            </Link>
          </div>
        </div>

        {/* Texto + foto chica */}
        <div className={`col-span-12 flex flex-col gap-10 md:col-span-5 ${reverse ? "md:order-1 md:col-start-1" : "md:col-start-8"}`}>
          <div className="ed-copy">
            <h2 className={`font-bebas text-[clamp(56px,7vw,112px)] leading-[0.85] ${fg}`}>{title}</h2>
            {description && (
              <p className={`mt-4 max-w-sm leading-relaxed ${dark ? "text-brand-cream/75" : "text-muted-foreground"}`}>
                {description}
              </p>
            )}
            <Link
              href={href}
              className={`mt-6 inline-flex items-center gap-2 border-b pb-1 text-sm font-medium transition-opacity hover:opacity-60 ${
                dark ? "border-brand-cream text-brand-cream" : "border-brand-green text-brand-green"
              }`}
            >
              {linkLabel} →
            </Link>
          </div>

          <div className={`ed-img-b ed-reveal w-2/3 md:w-3/5 ${reverse ? "self-start" : "self-end md:self-start"}`} data-cursor="VER">
            <Link href={href} aria-label={`Ver colección ${title}`}>
              <WebGLImage
                src={images[1].src}
                alt={images[1].alt}
                sizes="(max-width: 768px) 70vw, 25vw"
                className="aspect-[3/4] w-full"
                strength={0.9}
              />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
