"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const never = () => () => {};

/** Comparador de arrastar. O controle é um <input type="range">: funciona no toque e no teclado. */
export default function BeforeAfter({ before, after, name }: { before: string; after: string; name: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const [pos, setPos] = useState(50);
  // só depois de abrir no navegador: quem vai ver o 3D não baixa estas imagens
  const client = useSyncExternalStore(never, () => true, () => false);

  // ao aparecer, a linha passa sozinha uma vez para mostrar que dá para arrastar
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const step = (now: number) => {
          if (touched.current) return;
          const t = Math.min(1, Math.max(0, (now - t0) / 1500));
          const ease = 1 - Math.pow(1 - t, 4);
          setPos(96 - 46 * ease);
          if (t < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.35 },
    );
    io.observe(ref.current!);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} className="relative aspect-[4/3] w-full select-none overflow-hidden rounded-2xl bg-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-ink">
      {client && <Image src={after} alt={`Simulação: ${name}, depois do serviço`} fill sizes="(min-width: 1024px) 60vw, 100vw" className="object-cover" />}
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        {client && <Image src={before} alt={`Simulação: ${name}, antes do serviço`} fill sizes="(min-width: 1024px) 60vw, 100vw" className="object-cover" />}
      </div>
      <span className={`tag left-4 bg-ink/75 text-chalk transition-opacity ${pos < 18 ? "opacity-0" : ""}`}>Antes</span>
      <span className={`tag right-4 bg-signal text-ink transition-opacity ${pos > 82 ? "opacity-0" : ""}`}>Depois</span>
      <div className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-signal" style={{ left: `${pos}%` }} aria-hidden>
        <span className="absolute left-1/2 top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-signal text-ink">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m8 7-5 5 5 5M16 7l5 5-5 5" />
          </svg>
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(pos)}
        onPointerDown={() => (touched.current = true)}
        onChange={(e) => {
          touched.current = true;
          setPos(Number(e.target.value));
        }}
        aria-label={`Comparar antes e depois: ${name}`}
        aria-valuetext={`${Math.round(pos)}% da imagem mostrando o antes`}
        className="compare absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}
