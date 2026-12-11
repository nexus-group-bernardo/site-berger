"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/useMedia";

// de baixo (peça) para cima (verniz)
const LAYERS = [
  { id: "peca", name: "Peça", fill: "#2a2d32", stroke: "#4a4f57", damage: "Amassado, trinca ou encaixe solto", fix: "Martelinho de ouro na chapa. Em plástico, avaliação na oficina." },
  { id: "primer", name: "Primer", fill: "#6c7077", stroke: "#8d9199", damage: "Risco que chegou até aqui, primer à mostra", fix: "Reparo localizado com pintura." },
  { id: "cor", name: "Cor", fill: "#c9a800", stroke: "#f4d01c", damage: "Risco que passou do verniz e marcou a cor", fix: "Reparo de arranhão na área." },
  { id: "verniz", name: "Verniz", fill: "rgba(170,200,230,0.18)", stroke: "rgba(220,235,255,0.7)", damage: "Riscos finos, marcas de lavagem, pintura sem brilho", fix: "Espelhamento: polimento técnico." },
];

const BUMPER =
  "M30 70 Q 30 30 80 26 L 520 26 Q 570 30 570 70 L 566 132 Q 562 170 520 174 L 80 174 Q 38 170 34 132 Z";
const HOLES = ["M160 92 h 280 a 14 14 0 0 1 0 28 h -280 a 14 14 0 0 1 0 -28 Z", "M70 140 h 60 v 14 h -60 Z", "M470 140 h 60 v 14 h -60 Z"];

export default function Exploded() {
  const ref = useRef<HTMLElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(3);
  const animated = !useReducedMotion();

  useEffect(() => {
    if (!animated) return;
    let kill = () => {};
    (async () => {
      const { gsap } = await import("gsap");
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");
      gsap.registerPlugin(ScrollTrigger);
      const st = ScrollTrigger.create({
        trigger: ref.current,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          const p = self.progress;
          // 0–35%: separa; 35–100%: percorre as camadas do verniz até a peça
          const open = Math.min(1, p / 0.35);
          boxRef.current?.style.setProperty("--open", open.toFixed(4));
          const walk = Math.max(0, (p - 0.35) / 0.65);
          const idx = 3 - Math.min(3, Math.floor(walk * 4));
          setActive((a) => (a === idx ? a : idx));
        },
      });
      kill = () => st.kill();
    })();
    return () => kill();
  }, [animated]);

  return (
    <section ref={ref} id="camadas" aria-labelledby="camadas-title" className="relative border-t border-line" style={{ height: animated ? "320vh" : undefined }}>
      <div ref={boxRef} className={`${animated ? "sticky top-0 h-[100svh]" : ""} overflow-hidden`} style={{ "--open": animated ? 0 : 1 } as React.CSSProperties}>
        <div className="mx-auto grid h-full max-w-[1400px] content-center items-center gap-4 px-5 pb-6 pt-20 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:py-20">
          <div className="lg:col-span-5 lg:order-2">
            <p className="label text-signal">Vista explodida</p>
            <h2 id="camadas-title" className="display mt-3 text-[clamp(1.7rem,4.6vw,4rem)]">
              Até onde o dano chegou?
            </h2>
            <p className="mt-3 max-w-md text-sm text-chalk/75 sm:text-base">
              A pintura de um carro é feita de camadas. A camada em que o dano parou é que decide o reparo, e o preço.
            </p>
            <ol className="mt-5 divide-y divide-line border-y border-line lg:mt-8">
              {[...LAYERS].reverse().map((l) => {
                const i = LAYERS.indexOf(l);
                const on = active === i;
                return (
                  <li key={l.id} className={`grid grid-cols-[5.5rem_1fr] gap-3 py-2 transition-colors duration-300 lg:py-3 ${on ? "text-chalk" : "text-steel"}`} aria-current={on ? "true" : undefined}>
                    <span className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider">
                      <span className="h-2.5 w-2.5 border" style={{ background: l.fill, borderColor: l.stroke }} />
                      {l.name}
                    </span>
                    <span className={on ? "" : "hidden lg:block"}>
                      <span className="block text-sm">{l.damage}</span>
                      <span className={`mt-0.5 block text-sm ${on ? "text-signal" : ""}`}>→ {l.fix}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="relative order-first mt-2 h-[30vh] [--gap:40px] lg:order-1 lg:mt-0 lg:[--gap:78px] lg:col-span-7 lg:h-[70vh]" aria-hidden>
            <div className="absolute inset-0 grid place-items-center [perspective:1400px]">
              <div className="relative w-[min(78vw,620px)] [transform-style:preserve-3d] [transform:rotateX(60deg)_rotateZ(-26deg)]">
                {LAYERS.map((l, i) => (
                  <div
                    key={l.id}
                    className="absolute inset-x-0 top-0 [transform-style:preserve-3d]"
                    style={{
                      transform: `translateZ(calc(var(--open, 0) * var(--gap) * ${i} + ${i * 3}px))`,
                      transition: "filter .3s",
                      filter: active === i ? "drop-shadow(0 0 18px rgba(244,208,28,0.45))" : "none",
                    }}
                  >
                    <svg viewBox="0 0 600 200" className="w-full">
                      <path d={BUMPER} fill={l.fill} stroke={active === i ? "#f4d01c" : l.stroke} strokeWidth={active === i ? 3 : 1.5} />
                      {HOLES.map((h, k) => (
                        <path key={k} d={h} fill="#07080a" stroke={l.stroke} strokeWidth="1" />
                      ))}
                      {l.id === "verniz" && <path d="M60 40 L 540 40" stroke="#fff" strokeOpacity="0.6" strokeWidth="2" />}
                    </svg>
                  </div>
                ))}
                <div className="invisible">
                  <svg viewBox="0 0 600 200" className="w-full" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
