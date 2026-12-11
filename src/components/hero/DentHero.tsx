"use client";

import { useEffect, useRef, useState } from "react";
import { DentEngine } from "./dentEngine";
import { site, whatsappLink } from "@/config/site";

export default function DentHero() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<DentEngine | null>(null);
  const [total, setTotal] = useState(0);
  const [left, setLeft] = useState(0);
  const [noGL, setNoGL] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let cleanup = () => {};
    // o título já está pintado pelo servidor; o WebGL entra quando o navegador folga
    const boot = () => {
      if (cancelled) return;
      const c = canvasRef.current;
      if (!c) return;
      let eng: DentEngine;
      try {
        eng = new DentEngine(c);
      } catch {
        setNoGL(true);
        return;
      }
      engineRef.current = eng;
      eng.onFix = (n) => setLeft(n);
      const mobile = () => window.innerWidth < 768;
      const ro = new ResizeObserver(([e]) => {
        eng.resize(e.contentRect.width, e.contentRect.height, window.devicePixelRatio || 1);
        eng.layout(mobile());
        setTotal(eng.dents.length);
        setLeft(eng.remaining());
        eng.wake();
      });
      ro.observe(c);
      const io = new IntersectionObserver(([e]) => (e.isIntersecting ? eng.play() : eng.pause()));
      io.observe(c);
      cleanup = () => {
        ro.disconnect();
        io.disconnect();
        eng.pause();
      };
    };
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(boot, { timeout: 1500 });
    else setTimeout(boot, 300);
    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  const uv = (e: React.PointerEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: 1 - (e.clientY - r.top) / r.height };
  };
  const onMove = (e: React.PointerEvent) => {
    const eng = engineRef.current;
    if (!eng) return;
    const p = uv(e);
    eng.pointer.x = p.x;
    eng.pointer.y = p.y;
    eng.pointer.hover = e.pointerType === "mouse" ? 1 : 0;
    eng.tilt.tx = (p.x - 0.5) * 0.5;
    eng.tilt.ty = (p.y - 0.5) * 0.3;
    if (e.buttons && e.pointerType === "mouse") eng.hit(p.x, p.y);
    eng.wake();
  };
  const onDown = (e: React.PointerEvent) => {
    const p = uv(e);
    engineRef.current?.hit(p.x, p.y);
    engineRef.current?.wake();
  };

  const fixed = total - left;
  const done = total > 0 && left === 0;

  return (
    <section id="topo" aria-labelledby="hero-title" className="relative isolate flex min-h-[100svh] flex-col overflow-hidden">
      {noGL ? (
        <div className="absolute inset-0 -z-10 bg-ink" aria-hidden>
          <div className="lightbar absolute inset-x-0 top-[28%] opacity-60" />
          <div className="lightbar absolute inset-x-0 top-[48%] opacity-40" />
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 -z-10 h-full w-full"
          style={{ touchAction: "pan-y" }}
          onPointerMove={onMove}
          onPointerDown={onDown}
          onPointerLeave={() => {
            const eng = engineRef.current;
            if (!eng) return;
            eng.pointer.hover = 0;
            eng.wake();
          }}
          aria-hidden
        />
      )}

      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-ink/80 to-transparent" aria-hidden />
      <div className="pointer-events-none mx-auto flex w-full max-w-[1400px] flex-1 flex-col justify-end px-5 pb-10 pt-28 sm:px-8 sm:pb-14">
        <p className="label mb-5 text-signal">Estética automotiva · Sarandi, Zona Norte de Porto Alegre</p>
        <h1 id="hero-title" className="display max-w-[14ch] text-[clamp(2.9rem,9.5vw,8.5rem)]">
          O que a gente puder, <span className="text-signal">a gente repara.</span>
        </h1>
        <div className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="pointer-events-auto flex flex-wrap gap-3">
            <a href="#onde-doi" className="btn-signal">
              Mostre onde dói
            </a>
            <a href={whatsappLink("Olá, Berger! Vim pelo site.")} target="_blank" rel="noopener" className="btn-ghost !py-[0.85rem]">
              WhatsApp {site.whatsapp.display}
            </a>
          </div>
          {!noGL && total > 0 && (
            <div className="pointer-events-auto max-w-xs sm:text-right" aria-live="polite">
              {done ? (
                <>
                  <p className="text-sm text-chalk">Lataria no lugar, pintura intacta. Isso é martelinho de ouro.</p>
                  <button
                    type="button"
                    onClick={() => {
                      engineRef.current?.reset();
                      engineRef.current?.wake();
                    }}
                    className="label mt-2 text-steel underline-offset-4 hover:text-signal hover:underline"
                  >
                    Amassar de novo
                  </button>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-1.5 sm:justify-end" aria-hidden>
                    {Array.from({ length: total }).map((_, i) => (
                      <span key={i} className={`h-1.5 w-5 ${i < fixed ? "bg-signal" : "bg-white/20"}`} />
                    ))}
                  </div>
                  <p className="label mt-2 text-chalk/70">
                    {fixed === 0 ? "Toque nos amassados da porta" : `${left} amassado${left > 1 ? "s" : ""} para desamassar`}
                  </p>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
