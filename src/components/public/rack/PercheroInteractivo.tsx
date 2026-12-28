"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { cloudinaryLoader } from "@/lib/cloudinary/loader";
import { formatARS } from "@/lib/utils";
import type { ProductPublic } from "@/types";
import { toRackPieces, type RackPiece } from "./rack-data";

/**
 * Perchero interactivo de la home.
 *  - Vista RACK: barra con ganchos; se arrastra (mouse o dedo) o se mueve con
 *    el scroll horizontal del trackpad, con inercia. La prenda del centro se
 *    agranda y proyecta sombra; las prendas se balancean con el movimiento.
 *  - Vista DETALLE: una prenda colgada al centro, flechas para cambiar,
 *    etiquetas de color a la derecha y FRONT / BACK con giro (solo si la
 *    prenda tiene foto de espalda).
 */

type View = "rack" | "detail";
type Side = "front" | "back";

const pad = (n: number) => String(n).padStart(2, "0");
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

const MARQUEE = ["ALL PIECES", "OLD MONEY", "STREETWEAR", "VALMONT", "HECHO PARA LA CALLE", "ENVÍOS A TODO EL PAÍS"];

function Hanger({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 64" fill="none" aria-hidden className={className}>
      <path
        d="M60 26V18c0-4 6-5.5 6-10.5C66 3.5 63 1 60 1s-6 2.5-6 5.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M60 26 10 54c-5 3-3 8 2 8h96c5 0 7-5 2-8L60 26Z"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** La percha queda por dentro de las prendas de arriba: solo asoma el gancho. */
const INNER_HANGER = "[clip-path:inset(0_29%_34%_29%)]";
const isBottom = (category: string) => category === "pantalones";

/**
 * Prenda sin fondo colgada de la percha. El recorte llega ajustado a los bordes
 * de la prenda: las de arriba suben hasta tapar los hombros de la percha (queda
 * a la vista solo el gancho) y los pantalones cuelgan de la barra de abajo.
 */
function HangingGarment({ src, alt, bottom, sizes }: { src: string; alt: string; bottom: boolean; sizes: string }) {
  return (
    <span className={`absolute inset-x-0 bottom-0 ${bottom ? "top-0" : "top-[-9%]"}`}>
      <Image
        src={src}
        alt={alt}
        fill
        draggable={false}
        loader={cloudinaryLoader}
        sizes={sizes}
        className="rack-garment pointer-events-none object-contain object-top"
      />
    </span>
  );
}

export default function PercheroInteractivo({ products }: { products: ProductPublic[] }) {
  const pieces = useMemo<RackPiece[]>(() => toRackPieces(products), [products]);
  const n = pieces.length;

  const [view, setView] = useState<View>("rack");
  const [index, setIndex] = useState(0);
  const [variant, setVariant] = useState(0);
  const [side, setSide] = useState<Side>("front");
  const [dir, setDir] = useState<0 | 1 | -1>(0);

  const sectionRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const garmentRefs = useRef<(HTMLDivElement | null)[]>([]);
  const counterRef = useRef<HTMLSpanElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<View>("rack");
  const visibleRef = useRef(false);
  const swipeRef = useRef<{ x: number; y: number } | null>(null);

  // Estado físico del perchero (no dispara renders).
  const phys = useRef({
    x: 0,
    target: 0,
    min: 0,
    vc: 0,
    dragging: false,
    startX: 0,
    startTarget: 0,
    moved: 0,
    lastX: 0,
    lastT: 0,
    vel: 0,
    focused: -1,
    ready: false,
    centers: [] as number[],
    widths: [] as number[],
    rot: [] as number[],
  });

  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  // ── Loop de animación del perchero ──────────────────────────
  useEffect(() => {
    const vp = viewportRef.current;
    const track = trackRef.current;
    const section = sectionRef.current;
    if (!vp || !track || !section || n === 0) return;
    const s = phys.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const measure = () => {
      s.vc = vp.clientWidth / 2;
      s.min = Math.min(0, vp.clientWidth - track.scrollWidth);
      s.centers = itemRefs.current.map((el) => (el ? el.offsetLeft + el.offsetWidth / 2 : 0));
      s.widths = itemRefs.current.map((el) => el?.offsetWidth ?? 1);
      if (!s.ready && s.centers.length > 2) {
        // Arranca con la 3ra prenda al centro para que el perchero se vea lleno.
        s.ready = true;
        s.target = s.x = clamp(s.vc - s.centers[Math.min(2, n - 1)], s.min, 0);
      }
      s.target = clamp(s.target, s.min, 0);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(vp);
    ro.observe(track);

    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visibleRef.current || viewRef.current !== "rack") return;

      const k = reduce ? 1 : s.dragging ? 0.22 : 0.085;
      const prev = s.x;
      s.x += (s.target - s.x) * k;
      if (Math.abs(s.target - s.x) < 0.05) s.x = s.target;
      const v = s.x - prev;
      track.style.transform = `translate3d(${s.x.toFixed(2)}px,0,0)`;

      let best = 0;
      let bestD = Infinity;
      for (let i = 0; i < n; i++) {
        const g = garmentRefs.current[i];
        if (!g) continue;
        const dist = Math.abs(s.centers[i] + s.x - s.vc);
        if (dist < bestD) {
          bestD = dist;
          best = i;
        }
        const f = Math.max(0, 1 - dist / (s.widths[i] * 1.15));
        // Balanceo: cada prenda reacciona a la velocidad con un poco de retraso.
        const want = reduce ? 0 : clamp(-v * 0.45, -8, 8);
        const r = (s.rot[i] ?? 0) + (want - (s.rot[i] ?? 0)) * (0.07 + (i % 3) * 0.018);
        s.rot[i] = r;
        g.style.transform = `rotate(${r.toFixed(2)}deg) scale(${(0.93 + f * 0.1).toFixed(3)})`;
        g.style.setProperty("--f", f.toFixed(3));
      }
      if (best !== s.focused) {
        s.focused = best;
        if (counterRef.current) counterRef.current.textContent = `${pad(best + 1)} / ${pad(n)}`;
      }
      if (progressRef.current) {
        const p = s.min === 0 ? 1 : clamp(s.x / s.min, 0, 1);
        progressRef.current.style.transform = `scaleX(${(0.06 + p * 0.94).toFixed(3)})`;
      }
    };
    raf = requestAnimationFrame(tick);

    const io = new IntersectionObserver(([e]) => {
      visibleRef.current = e.isIntersecting;
    });
    io.observe(section);

    // Scroll horizontal del trackpad (no se toca el scroll vertical).
    const onWheel = (e: WheelEvent) => {
      if (viewRef.current !== "rack" || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      s.target = clamp(s.target - e.deltaX, s.min, 0);
    };
    vp.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      vp.removeEventListener("wheel", onWheel);
    };
  }, [n]);

  // ── Arrastre con inercia (mouse y touch) ────────────────────
  const onRackPointerDown = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const s = phys.current;
    if (e.pointerType === "mouse") e.preventDefault(); // sin selección ni drag de imagen
    s.dragging = true;
    s.startX = e.clientX;
    s.startTarget = s.target;
    s.moved = 0;
    s.lastX = e.clientX;
    s.lastT = performance.now();
    s.vel = 0;

    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - s.startX;
      s.moved = Math.max(s.moved, Math.abs(dx));
      let t = s.startTarget + dx;
      if (t > 0) t *= 0.35; // efecto goma en los extremos
      if (t < s.min) t = s.min + (t - s.min) * 0.35;
      s.target = t;
      const now = performance.now();
      s.vel = ((ev.clientX - s.lastX) / Math.max(1, now - s.lastT)) * 16;
      s.lastX = ev.clientX;
      s.lastT = now;
    };
    const end = (ev: PointerEvent) => {
      s.dragging = false;
      const fling = ev.type === "pointercancel" ? 0 : s.vel * 14;
      s.target = clamp(s.target + fling, s.min, 0);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  }, []);

  const centerOn = useCallback((i: number) => {
    const s = phys.current;
    if (s.centers[i] == null) return;
    s.target = clamp(s.vc - s.centers[i], s.min, 0);
  }, []);

  const openDetail = useCallback((i: number) => {
    if (phys.current.moved > 6) return; // fue un arrastre, no un clic
    setIndex(i);
    setVariant(0);
    setSide("front");
    setDir(0);
    setView("detail");
  }, []);

  const backToRack = useCallback(() => {
    phys.current.focused = -1; // fuerza a refrescar el contador del rack
    centerOn(index);
    setView("rack");
  }, [centerOn, index]);

  const go = useCallback(
    (delta: 1 | -1) => {
      if (n < 2) return;
      setDir(delta);
      setIndex((i) => (i + delta + n) % n);
      setVariant(0);
      setSide("front");
    },
    [n]
  );

  // Teclado en la vista detalle (solo si la sección está en pantalla).
  useEffect(() => {
    if (view !== "detail") return;
    const onKey = (e: KeyboardEvent) => {
      if (!visibleRef.current) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "Escape") backToRack();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, go, backToRack]);

  if (n === 0) return null;

  const piece = pieces[index];
  const v = piece.variants[Math.min(variant, piece.variants.length - 1)];
  const inDetail = view === "detail";
  // Al pasar a un color sin foto de espalda se vuelve siempre al frente.
  const shownSide: Side = v.back ? side : "front";

  return (
    <section
      ref={sectionRef}
      id="perchero"
      aria-label="Perchero interactivo VALMONT"
      className="relative overflow-hidden bg-[#ecebe1] text-[#141414] [--rack-w:clamp(170px,56vw,230px)] md:[--rack-w:clamp(190px,17vw,260px)]"
    >
      {/* Cabecera de la sección */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 pt-10 md:px-10 md:pt-14">
        <div>
          <button
            type="button"
            onClick={inDetail ? backToRack : undefined}
            aria-pressed={!inDetail}
            className={`group whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.28em] transition-colors ${
              inDetail ? "text-[#141414] hover:text-brand-green" : "cursor-default text-[#141414]"
            }`}
          >
            <span className={`inline-block transition-transform duration-500 ${inDetail ? "mr-2 translate-x-0" : "mr-0 w-0 -translate-x-2 overflow-hidden opacity-0"}`}>
              ←
            </span>
            {inDetail ? "Rack" : "All pieces"}
            <span className="mt-1 block h-px w-full origin-left scale-x-100 bg-current" />
          </button>
        </div>
        <div className="text-center">
          <p className="text-[10px] font-medium uppercase tracking-[0.4em] text-[#141414]/55">Colección VALMONT</p>
          <h2 className="font-bebas text-3xl leading-none tracking-[0.08em] sm:text-4xl md:text-6xl">EL PERCHERO</h2>
        </div>
        <div className="whitespace-nowrap text-right text-[11px] font-semibold uppercase tracking-[0.28em] tabular-nums">
          {inDetail ? (
            <span key="detail">
              {pad(index + 1)} / {pad(n)}
            </span>
          ) : (
            <span key="rack" ref={counterRef}>01 / {pad(n)}</span>
          )}
        </div>
      </div>

      {/* Escenario: las dos vistas apiladas */}
      <div className="relative h-[clamp(620px,82svh,780px)] md:h-[clamp(620px,82svh,900px)]">
        {/* ── VISTA RACK ── */}
        <div
          ref={viewportRef}
          inert={inDetail}
          onPointerDown={onRackPointerDown}
          data-cursor="ARRASTRÁ"
          className={`absolute inset-0 touch-pan-y select-none transition-[opacity,transform] duration-700 ease-[cubic-bezier(.22,1,.36,1)] ${
            inDetail ? "pointer-events-none scale-[0.97] opacity-0" : "opacity-100"
          }`}
        >
          {/* Barra del perchero */}
          <div aria-hidden className="absolute inset-x-0 top-14 h-[3px] bg-[#141414]" />

          <div
            ref={trackRef}
            className="absolute left-0 top-[calc(3.5rem-2px)] flex gap-8 will-change-transform md:gap-14"
            style={{ paddingInline: "calc(50% - var(--rack-w) / 2)" }}
          >
            {pieces.map((p, i) => (
              <div
                key={p.id}
                ref={(el) => {
                  itemRefs.current[i] = el;
                }}
                className="relative shrink-0"
                style={{ width: "var(--rack-w)" }}
              >
                <div
                  ref={(el) => {
                    garmentRefs.current[i] = el;
                  }}
                  className="origin-top will-change-transform"
                >
                  <Hanger
                    className={`mx-auto block w-[58%] text-[#141414] ${
                      p.variants[0].hanger && !isBottom(p.category) ? INNER_HANGER : ""
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => openDetail(i)}
                    onFocus={() => centerOn(i)}
                    data-cursor="VER"
                    aria-label={`Ver ${p.name}`}
                    className={`group relative -mt-[3px] block aspect-[3/4] w-full outline-none focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:ring-offset-4 focus-visible:ring-offset-[#ecebe1] ${
                      p.variants[0].hanger ? "" : "rack-card overflow-hidden bg-[#dad9cc]"
                    }`}
                  >
                    {p.variants[0].hanger ? (
                      <HangingGarment
                        src={p.variants[0].hanger}
                        alt={p.name}
                        bottom={isBottom(p.category)}
                        sizes="(max-width: 768px) 60vw, 280px"
                      />
                    ) : p.variants[0].front && (
                      <Image
                        src={p.variants[0].front}
                        alt={p.name}
                        fill
                        draggable={false}
                        loader={cloudinaryLoader}
                        sizes="(max-width: 768px) 42vw, 260px"
                        className="pointer-events-none object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.04]"
                      />
                    )}
                  </button>
                  <div className="mt-4 text-center">
                    <p className="truncate text-[11px] font-semibold uppercase tracking-[0.2em]">{p.name}</p>
                    <p className="mt-1 text-[11px] tracking-[0.12em] text-[#141414]/60">{formatARS(p.price)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pie: indicación y progreso */}
          <div className="absolute inset-x-5 bottom-8 flex items-center gap-5 md:inset-x-10">
            <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#141414]/60">
              <span className="hidden md:inline">Arrastrá o deslizá</span>
              <span className="md:hidden">Deslizá</span>
            </span>
            <div className="relative h-px flex-1 bg-[#141414]/15">
              <div ref={progressRef} className="absolute inset-0 origin-left scale-x-[0.06] bg-brand-green" />
            </div>
            <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#141414]/60">
              Tocá una prenda
            </span>
          </div>
        </div>

        {/* ── VISTA DETALLE ── */}
        <div
          inert={!inDetail}
          className={`absolute inset-0 transition-[opacity,transform] duration-700 ease-[cubic-bezier(.22,1,.36,1)] [--card-h:38svh] md:[--card-h:clamp(300px,44svh,500px)] ${
            inDetail ? "opacity-100 delay-150" : "pointer-events-none translate-y-4 opacity-0"
          }`}
        >
          <div aria-hidden className="absolute left-1/2 top-14 h-[3px] w-[min(70vw,560px)] -translate-x-1/2 bg-[#141414]" />

          <div className="flex h-full flex-col items-center pt-[calc(3.5rem-2px)]">
            {/* Prenda colgada (con swipe en celular) */}
            <div
              key={`${piece.id}-${view}`}
              className={`flex origin-top touch-pan-y flex-col items-center ${
                inDetail ? (dir === 1 ? "rack-in-next" : dir === -1 ? "rack-in-prev" : "rack-drop") : ""
              }`}
              onPointerDown={(e) => {
                swipeRef.current = { x: e.clientX, y: e.clientY };
              }}
              onPointerUp={(e) => {
                const st = swipeRef.current;
                swipeRef.current = null;
                if (!st || e.pointerType === "mouse") return;
                const dx = e.clientX - st.x;
                if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - st.y)) go(dx < 0 ? 1 : -1);
              }}
            >
              <Hanger
                className={`block w-[min(150px,36vw)] text-[#141414] ${
                  v.hanger && shownSide === "front" && !isBottom(piece.category) ? INNER_HANGER : ""
                }`}
              />
              <div className="-mt-[3px] aspect-[3/4] h-[var(--card-h)] [perspective:1600px]">
                <div
                  className="relative h-full w-full transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)] [transform-style:preserve-3d] motion-reduce:transition-none"
                  style={{ transform: shownSide === "back" ? "rotateY(180deg)" : "none" }}
                >
                  <div
                    className={`absolute inset-0 [backface-visibility:hidden] ${
                      v.hanger ? "" : "overflow-hidden bg-[#dad9cc] shadow-[0_40px_70px_-30px_rgba(15,31,20,0.5)]"
                    }`}
                  >
                    {v.hanger ? (
                      <HangingGarment
                        key={v.hanger}
                        src={v.hanger}
                        alt={`${piece.name} · ${v.name} · frente`}
                        bottom={isBottom(piece.category)}
                        sizes="(max-width: 768px) 80vw, 480px"
                      />
                    ) : v.front && (
                      <Image
                        key={v.front}
                        src={v.front}
                        alt={`${piece.name} · ${v.name} · frente`}
                        fill
                        draggable={false}
                        loader={cloudinaryLoader}
                        sizes="(max-width: 768px) 70vw, 400px"
                        className="rack-fade object-cover"
                      />
                    )}
                  </div>
                  <div className="absolute inset-0 overflow-hidden bg-[#dad9cc] shadow-[0_40px_70px_-30px_rgba(15,31,20,0.5)] [backface-visibility:hidden] [transform:rotateY(180deg)]">
                    {v.back && (
                      <Image
                        key={v.back}
                        src={v.back}
                        alt={`${piece.name} · ${v.name} · espalda`}
                        fill
                        draggable={false}
                        loader={cloudinaryLoader}
                        sizes="(max-width: 768px) 70vw, 400px"
                        className="rack-fade object-cover"
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Título, precio, variantes y toggle */}
            <div className="mt-6 flex w-full flex-col items-center px-5 text-center md:mt-8">
              <h3 className="font-bebas text-3xl leading-none tracking-[0.1em] md:text-4xl">{piece.name.toUpperCase()}</h3>
              <p className="mt-1.5 text-xs tracking-[0.14em] text-[#141414]/65">
                {formatARS(piece.price)}
                {v.sizes.length > 0 && <span className="ml-3 text-[#141414]/50">TALLES {v.sizes.join(" · ")}</span>}
              </p>

              {/* Etiquetas de color: abajo en celular, a la derecha en compu */}
              {piece.variants.length > 1 && (
                <div className="mt-4 flex flex-wrap justify-center gap-2 lg:hidden">
                  {piece.variants.map((pv, j) => (
                    <VariantTag key={pv.name} name={pv.name} active={j === variant} onClick={() => setVariant(j)} />
                  ))}
                </div>
              )}

              <div className="mt-5 flex items-center gap-5">
                {v.back && (
                  <div role="group" aria-label="Vista de la prenda" className="relative flex border border-[#141414]/80 p-[3px]">
                    <span
                      aria-hidden
                      className="absolute inset-y-[3px] left-[3px] w-[calc(50%-3px)] bg-[#141414] transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)]"
                      style={{ transform: shownSide === "back" ? "translateX(100%)" : "none" }}
                    />
                    {(["front", "back"] as const).map((sd) => (
                      <button
                        key={sd}
                        type="button"
                        aria-pressed={shownSide === sd}
                        onClick={() => setSide(sd)}
                        className={`relative z-10 w-20 py-1.5 text-[10px] font-semibold uppercase tracking-[0.3em] transition-colors duration-300 ${
                          shownSide === sd ? "text-[#ecebe1]" : "text-[#141414]"
                        }`}
                      >
                        {sd}
                      </button>
                    ))}
                  </div>
                )}
                <Link
                  href={`/producto/${piece.slug}`}
                  data-cursor="VER"
                  className="text-[10px] font-semibold uppercase tracking-[0.3em] text-brand-green underline-offset-[6px] hover:underline"
                >
                  Ver producto →
                </Link>
              </div>
            </div>
          </div>

          {/* Etiquetas de color a la derecha (compu) */}
          {piece.variants.length > 1 && (
            <div className="absolute right-[5vw] top-1/3 hidden flex-col items-start gap-2.5 lg:flex">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#141414]/55">Color</p>
              {piece.variants.map((pv, j) => (
                <VariantTag key={pv.name} name={pv.name} active={j === variant} onClick={() => setVariant(j)} />
              ))}
            </div>
          )}

          {/* Flechas */}
          {n > 1 && (
            <>
              <ArrowButton side="left" onClick={() => go(-1)} />
              <ArrowButton side="right" onClick={() => go(1)} />
            </>
          )}
        </div>
      </div>

      {/* Marquee inferior continuo */}
      <div aria-hidden className="overflow-hidden border-t border-[#141414]/10 bg-brand-green py-3 text-brand-cream">
        <div className="rack-marquee flex w-max">
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0">
              {MARQUEE.map((w) => (
                <span key={w} className="px-6 font-bebas text-lg tracking-[0.2em] md:text-xl">
                  {w} <span className="pl-6 text-brand-cream/40">·</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function VariantTag({ name, active, onClick }: { name: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`group relative flex items-center gap-2 border py-1.5 pl-2.5 pr-3 text-[10px] font-semibold uppercase tracking-[0.22em] transition-all duration-300 ${
        active
          ? "translate-x-0 border-brand-green bg-brand-green text-brand-cream md:-translate-x-1.5"
          : "border-[#141414]/30 bg-transparent text-[#141414] hover:border-[#141414]"
      }`}
    >
      {/* agujero de la etiqueta */}
      <span className={`size-1.5 rounded-full border ${active ? "border-brand-cream" : "border-[#141414]/60"}`} />
      {name}
    </button>
  );
}

function ArrowButton({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === "left" ? "Prenda anterior" : "Prenda siguiente"}
      className={`absolute top-[34%] flex size-11 items-center justify-center border border-[#141414]/25 bg-[#ecebe1]/70 text-lg backdrop-blur-sm transition-colors hover:border-brand-green hover:bg-brand-green hover:text-brand-cream md:top-[40%] md:size-14 ${
        side === "left" ? "rack-arrow-l" : "rack-arrow-r"
      }`}
    >
      {side === "left" ? "<" : ">"}
    </button>
  );
}
