"use client";

import { useEffect, useRef, useState } from "react";
import Image, { getImageProps } from "next/image";

/**
 * Foto con efectos WebGL (three.js):
 *  - distorsión líquida alrededor del mouse
 *  - separación RGB según la velocidad del mouse
 *  - grano de película animado y viñeta
 *  - sombras levemente teñidas al verde VALMONT
 *  - zoom/parallax ligado al scroll (prop `scrollProgress` vía data attr)
 *
 * three.js se carga recién cuando la foto entra en pantalla y solo en
 * dispositivos con mouse (pointer: fine) y sin "reducir movimiento". En el
 * resto se ve la foto normal (next/image), que además sirve de fallback
 * mientras carga el WebGL.
 */

interface Props {
  src: string;
  /** Versión vertical para el celular (menos de 768px). */
  mobileSrc?: string;
  alt: string;
  priority?: boolean;
  sizes?: string;
  className?: string;
  /** Intensidad de la distorsión (0–2). */
  strength?: number;
  /** Escala inicial del zoom lento ("ken burns"). */
  zoom?: number;
  /** Punto de la foto que siempre queda visible al recortar (0–1). Ej: cara arriba → y 0.25. */
  focus?: { x: number; y: number };
}

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uTex;
  uniform vec2  uRes;
  uniform vec2  uImg;
  uniform vec2  uMouse;
  uniform float uHover;
  uniform float uVel;
  uniform float uTime;
  uniform float uZoom;
  uniform float uStrength;
  uniform vec2  uFocus;
  varying vec2 vUv;

  float rand(vec2 co) { return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453); }

  vec2 coverUv(vec2 uv) {
    vec2 s = uRes / uImg;
    float scale = max(s.x, s.y);
    vec2 size = uImg * scale;
    // recorte centrado en el punto focal (uv con y hacia arriba)
    vec2 focus = vec2(uFocus.x, 1.0 - uFocus.y);
    vec2 offset = (uRes - size) * focus;
    vec2 cuv = (uv * uRes - offset) / size;
    return (cuv - focus) / uZoom + focus;
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uRes.x / uRes.y;
    vec2 d = uv - uMouse;
    d.x *= aspect;
    float dist = length(d);

    // onda líquida alrededor del cursor
    float ripple = sin(dist * 28.0 - uTime * 3.2) * exp(-dist * 6.0);
    float lens = smoothstep(0.35, 0.0, dist);
    vec2 dir = dist > 0.0001 ? normalize(d) : vec2(0.0);
    vec2 disp = dir * (ripple * 0.012 + lens * 0.035) * uHover * uStrength;
    disp.x /= aspect;

    vec2 base = coverUv(uv - disp);

    // separación RGB según velocidad del mouse
    float shift = (0.002 + uVel * 0.025) * uHover * uStrength;
    vec3 col;
    col.r = texture2D(uTex, base + vec2(shift, 0.0)).r;
    col.g = texture2D(uTex, base).g;
    col.b = texture2D(uTex, base - vec2(shift, 0.0)).b;

    // sombras teñidas al verde de marca (#0f1f14)
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col, col * vec3(0.78, 0.95, 0.82), (1.0 - lum) * 0.35);

    // viñeta
    vec2 v = uv - 0.5;
    col *= 1.0 - dot(v, v) * 0.55;

    // grano
    float g = rand(uv * uRes + fract(uTime) * 100.0) - 0.5;
    col += g * 0.06;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export default function WebGLImage({
  src,
  mobileSrc,
  alt,
  priority = false,
  sizes = "100vw",
  className = "",
  strength = 1,
  zoom = 1.08,
  focus,
}: Props) {
  const fx = focus?.x ?? 0.5;
  const fy = focus?.y ?? 0.5;
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const [glReady, setGlReady] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current;
    const host = canvasHostRef.current;
    if (!wrap || !host) return;

    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return;

    let disposed = false;
    let cleanup: (() => void) | undefined;

    const start = async () => {
      const THREE = await import("three");
      if (disposed) return;

      const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      renderer.domElement.style.display = "block";

      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

      const uniforms = {
        uTex: { value: null as unknown as InstanceType<typeof THREE.Texture> },
        uRes: { value: new THREE.Vector2(1, 1) },
        uImg: { value: new THREE.Vector2(1, 1) },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uHover: { value: 0 },
        uVel: { value: 0 },
        uTime: { value: 0 },
        uZoom: { value: zoom },
        uStrength: { value: strength },
        uFocus: { value: new THREE.Vector2(fx, fy) },
      };

      const material = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
      scene.add(mesh);

      // La textura usa la versión optimizada de next/image si existe.
      const loader = new THREE.TextureLoader();
      const narrow = window.matchMedia("(max-width: 767px)").matches;
      const texture = await loader.loadAsync(narrow && mobileSrc ? mobileSrc : src).catch(() => null);
      if (!texture || disposed) {
        renderer.dispose();
        return;
      }
      // Sin conversión de color: el shader trabaja y devuelve los mismos valores
      // de la foto. Marcarla como sRGB la pasaba a lineal y se veía casi negra.
      texture.colorSpace = THREE.NoColorSpace;
      texture.minFilter = THREE.LinearFilter;
      texture.generateMipmaps = false;
      uniforms.uTex.value = texture;
      const img = texture.image as { width: number; height: number };
      uniforms.uImg.value.set(img.width, img.height);

      host.appendChild(renderer.domElement);

      const resize = () => {
        const { width, height } = wrap.getBoundingClientRect();
        renderer.setSize(width, height, false);
        uniforms.uRes.value.set(width, height);
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(wrap);

      // mouse
      const target = { x: 0.5, y: 0.5, hover: 0 };
      const last = { x: 0.5, y: 0.5 };
      const onMove = (e: PointerEvent) => {
        const r = wrap.getBoundingClientRect();
        target.x = (e.clientX - r.left) / r.width;
        target.y = 1 - (e.clientY - r.top) / r.height;
        target.hover = 1;
      };
      const onLeave = () => { target.hover = 0; };
      wrap.addEventListener("pointermove", onMove);
      wrap.addEventListener("pointerleave", onLeave);

      // solo renderiza cuando está visible
      let visible = true;
      const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
      io.observe(wrap);

      const t0 = performance.now();
      let raf = 0;
      const tick = () => {
        raf = requestAnimationFrame(tick);
        if (!visible) return;
        const t = (performance.now() - t0) / 1000;
        const m = uniforms.uMouse.value;
        m.x += (target.x - m.x) * 0.08;
        m.y += (target.y - m.y) * 0.08;
        const vel = Math.min(1, Math.hypot(m.x - last.x, m.y - last.y) * 40);
        last.x = m.x; last.y = m.y;
        uniforms.uVel.value += (vel - uniforms.uVel.value) * 0.1;
        uniforms.uHover.value += (target.hover - uniforms.uHover.value) * 0.05;
        uniforms.uTime.value = t;
        // zoom lento de entrada: de `zoom` a 1 en ~2,5 s
        uniforms.uZoom.value += (1 - uniforms.uZoom.value) * 0.012;
        renderer.render(scene, camera);
      };
      tick();
      setGlReady(true);

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        wrap.removeEventListener("pointermove", onMove);
        wrap.removeEventListener("pointerleave", onLeave);
        texture.dispose();
        material.dispose();
        mesh.geometry.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    };

    // Carga diferida: arranca cuando la foto está por entrar en pantalla.
    const lazy = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          lazy.disconnect();
          start();
        }
      },
      { rootMargin: "200px" }
    );
    lazy.observe(wrap);

    return () => {
      disposed = true;
      lazy.disconnect();
      cleanup?.();
    };
  }, [src, mobileSrc, strength, zoom, fx, fy]);

  const imgClass = `object-cover transition-opacity duration-700 ${glReady ? "opacity-0" : "opacity-100 kenburns"}`;

  return (
    <div ref={wrapRef} className={`relative overflow-hidden ${className}`}>
      {mobileSrc ? (
        <picture>
          <source media="(max-width: 767px)" srcSet={getImageProps({ src: mobileSrc, alt, fill: true, sizes }).props.srcSet} />
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <img
            {...getImageProps({ src, alt, fill: true, sizes, loading: "eager", fetchPriority: "high" }).props}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectPosition: `${fx * 100}% ${fy * 100}%` }}
            className={imgClass}
          />
        </picture>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          preload={priority}
          sizes={sizes}
          style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
          className={imgClass}
        />
      )}
      <div
        ref={canvasHostRef}
        aria-hidden
        className={`absolute inset-0 transition-opacity duration-700 ${glReady ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}
