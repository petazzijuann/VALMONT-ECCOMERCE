"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { X, ZoomIn } from "lucide-react";
import { cloudinaryLoader } from "@/lib/cloudinary/loader";

/**
 * Fotos del producto: se deslizan con el dedo, se eligen con las miniaturas
 * y se amplían a pantalla completa.
 */
export default function ImageGallery({ images, name }: { images: string[]; name: string }) {
  const [selected, setSelected] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  if (images.length === 0) {
    return (
      <div className="flex aspect-[3/4] items-center justify-center bg-muted">
        <span className="label-tag text-muted-foreground">SIN IMAGEN</span>
      </div>
    );
  }

  function goTo(i: number) {
    const track = trackRef.current;
    if (!track) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({ left: i * track.clientWidth, behavior: reduced ? "auto" : "smooth" });
  }

  function openZoom() {
    setZoomed(true);
    dialogRef.current?.showModal();
  }

  return (
    <div className="flex flex-col gap-3 md:flex-row-reverse md:gap-4">
      <div className="relative min-w-0 flex-1">
        <div
          ref={trackRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            setSelected(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
          }}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain bg-muted scrollbar-none"
        >
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={openZoom}
              aria-label={`Ampliar foto ${i + 1} de ${images.length}`}
              data-cursor="AMPLIAR"
              className="relative aspect-[3/4] w-full shrink-0 snap-center snap-always"
            >
              <Image
                src={src}
                alt={`${name}, foto ${i + 1}`}
                fill
                loader={cloudinaryLoader}
                preload={i === 0}
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />
            </button>
          ))}
        </div>

        <span aria-hidden className="pointer-events-none absolute right-3 top-3 flex h-9 w-9 items-center justify-center bg-white/90 text-brand-green">
          <ZoomIn size={17} strokeWidth={1.5} />
        </span>

        {images.length > 1 && (
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5 md:hidden">
            {images.map((src, i) => (
              <span key={src} className={`h-1 transition-all duration-300 ${selected === i ? "w-6 bg-brand-green" : "w-3 bg-brand-green/25"}`} />
            ))}
          </div>
        )}
      </div>

      {images.length > 1 && (
        <div className="hidden w-20 shrink-0 flex-col gap-3 md:flex">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Ver foto ${i + 1}`}
              aria-current={selected === i}
              className={`relative aspect-[3/4] w-full overflow-hidden bg-muted outline outline-offset-2 transition-[outline-color,opacity] duration-200 ${
                selected === i ? "outline-brand-green" : "opacity-70 outline-transparent hover:opacity-100"
              }`}
            >
              <Image src={src} alt="" fill loader={cloudinaryLoader} sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      <dialog
        ref={dialogRef}
        aria-label={`Fotos de ${name}`}
        data-lenis-prevent
        onClose={() => setZoomed(false)}
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
        className="m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto overscroll-contain bg-background p-0 backdrop:bg-black/60"
      >
        <button
          type="button"
          autoFocus
          onClick={() => dialogRef.current?.close()}
          aria-label="Cerrar fotos"
          className="fixed right-4 top-4 z-10 flex h-12 w-12 items-center justify-center bg-brand-green text-brand-cream transition-colors hover:bg-green-mid"
        >
          <X size={20} />
        </button>
        {zoomed && (
          <div className="mx-auto flex max-w-4xl flex-col gap-2">
            {[...images.slice(selected), ...images.slice(0, selected)].map((src) => (
              <div key={src} className="relative aspect-[3/4] w-full bg-muted">
                <Image src={src} alt={name} fill loader={cloudinaryLoader} sizes="(max-width: 900px) 100vw, 896px" className="object-cover" />
              </div>
            ))}
          </div>
        )}
      </dialog>
    </div>
  );
}
