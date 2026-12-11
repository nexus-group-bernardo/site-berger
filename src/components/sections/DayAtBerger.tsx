"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/useMedia";

const STAGES = [
  {
    id: "chegada",
    title: "Chegada",
    head: "Você chega e mostra o que incomoda.",
    body: "O carro entra, a gente dá a volta nele com você e escuta a história do dano: onde foi, quando foi, o que mais preocupa.",
  },
  {
    id: "avaliacao",
    title: "Avaliação",
    head: "A luz rasante entrega tudo.",
    body: "Com a luz passando de lado pela lataria, cada amassado e cada risco aparece. A gente marca, mede e explica o que dá para fazer em cada um.",
  },
  {
    id: "reparo",
    title: "Reparo",
    head: "Cada dano no seu método.",
    body: "Amassado trabalhado por dentro da chapa. Risco tratado na profundidade em que parou. Sem pressa onde precisa de paciência.",
  },
  {
    id: "polimento",
    title: "Polimento",
    head: "O reflexo volta a ser reto.",
    body: "Politriz e compostos, em etapas, até as luzes refletirem na pintura sem tremer.",
  },
  {
    id: "entrega",
    title: "Entrega",
    head: "Pronto para voltar para a rua.",
    body: "Você confere o resultado com a gente antes de levar o carro.",
  },
];

// Temperatura de luz por etapa: manhã fria, luz de trabalho, fim de tarde
const LIGHT = [
  { sky: [28, 42, 58], beam: [150, 190, 230], floor: [10, 14, 20] },
  { sky: [36, 38, 42], beam: [255, 255, 255], floor: [14, 15, 17] },
  { sky: [30, 31, 34], beam: [240, 240, 235], floor: [13, 13, 14] },
  { sky: [44, 34, 22], beam: [255, 214, 160], floor: [18, 14, 10] },
  { sky: [26, 18, 8], beam: [244, 208, 28], floor: [16, 12, 5] },
];

const mix = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

export default function DayAtBerger() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState(0);
  const animated = !useReducedMotion();

  useEffect(() => {
    if (!animated) return;
    let cleanup = () => {};
    (async () => {
      const { gsap } = await import("gsap");
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");
      gsap.registerPlugin(ScrollTrigger);
      const el = sectionRef.current!;
      const st = ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          const p = self.progress;
          const n = STAGES.length;
          const f = Math.min(n - 1e-4, p * n);
          const i = Math.floor(f);
          const local = f - i;
          const box = stageRef.current;
          if (box) {
            box.style.setProperty("--p", p.toFixed(4));
            for (let k = 0; k < n; k++) box.style.setProperty(`--s${k}`, Math.min(1, Math.max(0, f - k)).toFixed(4));
            const a = LIGHT[i],
              b = LIGHT[Math.min(n - 1, i + 1)];
            const t = local < 0.7 ? 0 : (local - 0.7) / 0.3;
            box.style.setProperty("--sky", `rgb(${mix(a.sky, b.sky, t).join(",")})`);
            box.style.setProperty("--beam", `rgb(${mix(a.beam, b.beam, t).join(",")})`);
            box.style.setProperty("--floor", `rgb(${mix(a.floor, b.floor, t).join(",")})`);
          }
          setStage((s) => (s === i ? s : i));
        },
      });
      cleanup = () => st.kill();
    })();
    return () => cleanup();
  }, [animated]);

  if (!animated) {
    return (
      <section id="dia" aria-labelledby="dia-title" className="border-t border-line">
        <div className="mx-auto max-w-[1400px] px-5 py-24 sm:px-8">
          <p className="label text-signal">Um dia do seu carro na Berger</p>
          <h2 id="dia-title" className="display mt-4 text-[clamp(2.2rem,5vw,4.5rem)]">
            Da chegada à entrega.
          </h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-5">
            {STAGES.map((s, i) => (
              <li key={s.id} className="border-t border-line pt-4">
                <span className="font-mono text-xs text-signal">0{i + 1}</span>
                <h3 className="mt-2 text-xl font-semibold">{s.head}</h3>
                <p className="mt-2 text-sm text-chalk/70">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    );
  }

  return (
    <section id="dia" ref={sectionRef} aria-labelledby="dia-title" className="relative border-t border-line" style={{ height: `${STAGES.length * 90 + 40}vh` }}>
      <div
        ref={stageRef}
        className="sticky top-0 h-[100svh] overflow-hidden"
        style={{ "--sky": "rgb(28,42,58)", "--beam": "rgb(150,190,230)", "--floor": "rgb(10,14,20)", background: "linear-gradient(to bottom, var(--sky), var(--floor) 62%)" } as React.CSSProperties}
      >
        {/* feixe de luz entrando pelo portão */}
        <div
          aria-hidden
          className="absolute -top-1/4 h-[150%] w-[38%] opacity-[0.16] blur-2xl"
          style={{ left: "calc(8% + var(--p, 0) * 46%)", background: "linear-gradient(to bottom, var(--beam), transparent 75%)", transform: "skewX(-22deg)" }}
        />
        {/* barras de luz do teto que acendem na avaliação */}
        <div aria-hidden className="absolute inset-x-[6%] top-[72px] flex flex-col gap-[2.5vh] sm:top-[84px]" style={{ opacity: "calc(min(var(--s1, 0), 1) * (1 - var(--s4, 0) * 0.6))" }}>
          <div className="lightbar" />
          <div className="lightbar w-[82%] self-center opacity-70" />
        </div>
        {/* piso */}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-[38%]" style={{ background: "linear-gradient(to bottom, rgba(255,255,255,0.04), transparent 30%)" }} />
        <div aria-hidden className="absolute inset-x-0 bottom-[38%] h-px bg-white/10" />

        {/* carro */}
        <div className="absolute inset-x-0 bottom-[30%] flex justify-center sm:bottom-[26%]">
          <div
            className="relative w-[min(92vw,960px)]"
            style={{ transform: "translateX(calc((1 - var(--s0, 0)) * -70vw + var(--s4, 0) * 6vw))" }}
          >
            <CarSide />
            {/* linha de varredura da avaliação */}
            <div
              aria-hidden
              className="absolute inset-y-[-6%] w-[3px] bg-signal shadow-[0_0_24px_6px_rgba(244,208,28,0.5)]"
              style={{ left: "calc(var(--s1, 0) * 100%)", opacity: "calc(var(--s1, 0) * (1 - var(--s1, 0)) * 4)" }}
            />
            {/* marcações de dano: aparecem na avaliação, somem no reparo */}
            {[
              { l: "34%", t: "50%" },
              { l: "71%", t: "44%" },
            ].map((m, i) => (
              <span
                key={i}
                aria-hidden
                className="absolute h-[9%] w-[5.5%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-tape"
                style={{ left: m.l, top: m.t, opacity: `calc(clamp(0, (var(--s1, 0) - ${0.35 + i * 0.25}) * 4, 1) * (1 - var(--s2, 0)))`, transform: `translate(-50%,-50%) scale(calc(1 - var(--s2, 0) * 0.6))` }}
              />
            ))}
          </div>
        </div>

        {/* texto */}
        <div className="relative mx-auto flex h-full max-w-[1400px] flex-col px-5 pt-36 sm:px-8 sm:pt-40">
          <p className="label text-signal">Um dia do seu carro na Berger</p>
          <h2 id="dia-title" className="sr-only">
            Um dia do seu carro na Berger: da chegada à entrega
          </h2>
          <div className="relative mt-4 min-h-[9.5rem] max-w-xl sm:min-h-[11rem]">
            {STAGES.map((s, i) => (
              <div
                key={s.id}
                aria-hidden={stage !== i}
                className="absolute inset-0 transition-[opacity,transform] duration-500"
                style={{ opacity: stage === i ? 1 : 0, transform: `translateY(${stage === i ? 0 : stage > i ? -12 : 12}px)` }}
              >
                <h3 className="display text-[clamp(1.9rem,4.4vw,3.6rem)]">{s.head}</h3>
                <p className="mt-3 max-w-md text-chalk/80">{s.body}</p>
              </div>
            ))}
          </div>
          {/* trilho das etapas */}
          <ol className="mt-auto mb-8 grid grid-cols-5 gap-2 sm:mb-10" aria-label="Etapas">
            {STAGES.map((s, i) => (
              <li key={s.id} aria-current={stage === i ? "step" : undefined}>
                <div className="h-[3px] overflow-hidden bg-white/15">
                  <div className="h-full origin-left bg-signal" style={{ transform: `scaleX(var(--s${i}, 0))` }} />
                </div>
                <span className={`label mt-2 block truncate ${stage === i ? "text-chalk" : "text-steel"}`}>
                  <span className="text-signal">0{i + 1}</span> <span className="hidden sm:inline">{s.title}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/** Silhueta lateral genérica (desenho próprio, sem marca/modelo real) */
export function CarSide({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 960 330" className={`w-full ${className}`} aria-hidden>
      <defs>
        <linearGradient id="body-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b2f35" />
          <stop offset="0.45" stopColor="#15181c" />
          <stop offset="0.55" stopColor="#0b0c0e" />
          <stop offset="1" stopColor="#111316" />
        </linearGradient>
        <linearGradient id="shine-g" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.6" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id="car-mask">
          <path d={BODY} fill="#fff" />
        </mask>
      </defs>
      <ellipse cx="480" cy="300" rx="430" ry="16" fill="#000" opacity="0.6" />
      <path d={BODY} fill="url(#body-g)" stroke="#3a3f47" strokeWidth="1.5" />
      {/* brilho do polimento correndo a lataria (controlado por --s3) */}
      <g mask="url(#car-mask)">
        <rect
          x="-260"
          y="0"
          width="200"
          height="330"
          fill="url(#shine-g)"
          style={{ transform: "translateX(calc(var(--s3, 0) * 1400px))", opacity: "calc(var(--s3, 0) * (1 - var(--s4, 0)))" }}
        />
      </g>
      {/* vidros */}
      <path d="M318 112 L 372 62 Q 386 52 410 51 L 520 50 L 520 112 Z" fill="#0c1118" stroke="#2a313b" />
      <path d="M534 112 L 534 50 L 600 51 Q 628 53 650 70 L 700 112 Z" fill="#0c1118" stroke="#2a313b" />
      {/* reflexo da linha de luz na lateral */}
      <path d="M95 160 C 300 150, 650 150, 880 168" stroke="#fff" strokeOpacity="0.5" strokeWidth="2" fill="none" />
      {/* frestas */}
      <path d="M318 116 V 250 M527 112 V 250 M716 120 V 236" stroke="#000" strokeWidth="2" opacity="0.8" />
      <path d="M440 168 h 34 M650 168 h 34" stroke="#555b63" strokeWidth="4" strokeLinecap="round" />
      {/* faróis */}
      <path d="M862 150 L 905 158 L 900 172 L 860 168 Z" fill="#e9eef7" />
      <path d="M58 140 L 84 138 L 86 158 L 58 160 Z" fill="#c21b1b" />
      {[230, 760].map((x) => (
        <g key={x}>
          <circle cx={x} cy="252" r="58" fill="#0a0a0b" />
          <circle cx={x} cy="252" r="36" fill="#1b1d21" stroke="#8a919c" strokeWidth="2" />
          {Array.from({ length: 5 }).map((_, i) => (
            <line key={i} x1={x} y1={252} x2={x + Math.cos((i / 5) * Math.PI * 2) * 34} y2={252 + Math.sin((i / 5) * Math.PI * 2) * 34} stroke="#8a919c" strokeWidth="5" />
          ))}
          <circle cx={x} cy="252" r="7" fill="#f4d01c" />
        </g>
      ))}
    </svg>
  );
}

const BODY =
  "M60 250 L 52 170 Q 50 140 80 132 L 300 112 Q 340 64 380 52 Q 400 44 430 44 L 600 44 Q 640 46 668 66 L 722 112 L 880 140 Q 912 148 916 180 L 918 232 Q 918 250 900 250 L 830 250 A 70 70 0 0 0 690 250 L 300 250 A 70 70 0 0 0 160 250 Z";
