"use client";

import dynamic from "next/dynamic";
import { getImageProps } from "next/image";
import { Component, useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import Services from "@/components/sections/Services";
import WhatsIcon from "@/components/ui/WhatsIcon";
import { services, site, whatsappLink, type ServiceId } from "@/config/site";
import { useMedia } from "@/lib/useMedia";
import type { Control } from "@/components/car/CarStage";
import { DRACO_PATH, MODEL_FULL, MODEL_LITE } from "@/components/car/paths";
import Chapters from "./Chapters";
import { use3D } from "./use3D";

const CarStage = dynamic(() => import("@/components/car/CarStage"), { ssr: false });

const ORDER: readonly ServiceId[] = services.map((s) => s.id);

const MOTION = "(prefers-reduced-motion: no-preference)";
const PRELOAD: [string, string][] = [
  [MODEL_FULL, `(pointer: fine) and ${MOTION}`],
  [MODEL_LITE, `(pointer: coarse) and ${MOTION}`],
  [`${DRACO_PATH}draco_wasm_wrapper.js`, MOTION],
  [`${DRACO_PATH}draco_decoder.wasm`, MOTION],
];

const PAINTS = [
  { name: "Amarelo", hex: "#f2c500" },
  { name: "Vermelho", hex: "#b01212" },
  { name: "Azul", hex: "#0f3d8a" },
  { name: "Prata", hex: "#9aa0a8" },
  { name: "Preto", hex: "#14161b" },
];

/** Se o modelo ou o 3D falhar, a página segue com as imagens. */
class Guard extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Cada aparelho baixa só a imagem do seu formato de tela. */
function Poster() {
  const common = { alt: "", sizes: "100vw", loading: "eager", fetchPriority: "high" } as const;
  const wide = getImageProps({ ...common, src: "/hero/m3-v9.webp", width: 1920, height: 1080 }).props;
  const tall = getImageProps({ ...common, src: "/hero/m3-celular-v9.webp", width: 860, height: 1720 }).props;
  return (
    <picture>
      <source media="(orientation: portrait)" srcSet={tall.srcSet} sizes="100vw" />
      <img {...wide} alt="" className="absolute inset-0 h-full w-full object-cover" />
    </picture>
  );
}

export default function Showcase() {
  const capable = use3D();
  const coarse = useMedia("(pointer: coarse)");
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(true);
  const [paint, setPaint] = useState(PAINTS[0].hex);
  const is3D = capable && !failed;

  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLElement>(null);
  const chapters = useRef(new Map<ServiceId, HTMLElement>());
  const control = useRef<Control>({ drag: 0, velocity: 0, held: false, pointer: 0 });
  const last = useRef({ x: 0, time: 0 });

  const onReady = useCallback(() => setReady(true), []);
  const onFail = useCallback(() => setFailed(true), []);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting));
    io.observe(track.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!is3D) return;
    const move = (e: globalThis.PointerEvent) => {
      if (e.pointerType === "mouse") control.current.pointer = e.clientX / window.innerWidth - 0.5;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [is3D]);

  // o texto que sai some parado no lugar e o próximo surge depois: as letras nunca cruzam o carro
  useEffect(() => {
    if (!is3D) return;
    const heroEl = hero.current;
    const clamp = (n: number) => Math.min(1, Math.max(0, n));
    const fade = () => {
      const vh = window.innerHeight;
      const blocks = [heroEl, ...ORDER.map((id) => chapters.current.get(id)?.querySelector<HTMLElement>("[data-text]"))];
      const arrive = ORDER.map((id) => 1 - (chapters.current.get(id)?.getBoundingClientRect().top ?? vh) / vh);
      blocks.forEach((el, i) => {
        if (!el) return;
        const enter = i === 0 ? 1 : clamp((arrive[i - 1] - 0.78) / 0.2);
        const leave = i < ORDER.length ? clamp((arrive[i] - 0.03) / 0.27) : 0;
        const o = enter * (1 - leave);
        el.style.opacity = o.toFixed(3);
        el.style.pointerEvents = o < 0.5 ? "none" : "";
      });
    };
    fade();
    window.addEventListener("scroll", fade, { passive: true });
    window.addEventListener("resize", fade);
    return () => {
      window.removeEventListener("scroll", fade);
      window.removeEventListener("resize", fade);
      if (heroEl) Object.assign(heroEl.style, { opacity: "", pointerEvents: "" });
    };
  }, [is3D]);

  // arrastar na abertura gira o carro; na vertical a página continua rolando
  const down = (e: PointerEvent) => {
    if (!is3D || e.button !== 0 || (e.target as Element).closest("a, button")) return;
    if (e.pointerType === "mouse") e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    Object.assign(control.current, { held: true, velocity: 0 });
    last.current = { x: e.clientX, time: e.timeStamp };
  };
  const move = (e: PointerEvent) => {
    const k = control.current;
    if (!k.held) return;
    const step = (-(e.clientX - last.current.x) / window.innerWidth) * (e.pointerType === "mouse" ? 4 : 3);
    const dt = Math.max(1, e.timeStamp - last.current.time) / 1000;
    k.drag += step;
    k.velocity = Math.max(-5, Math.min(5, k.velocity * 0.6 + (step / dt) * 0.4));
    last.current = { x: e.clientX, time: e.timeStamp };
  };
  const up = (e: PointerEvent) => {
    const k = control.current;
    k.held = false;
    if (e.timeStamp - last.current.time > 90) k.velocity = 0;
  };

  return (
    <>
      {/* modelo e decodificador começam a baixar junto com a página, cada aparelho só o seu */}
      {PRELOAD.map(([href, media]) => (
        <link key={href} rel="preload" as="fetch" crossOrigin="anonymous" href={href} media={media} />
      ))}
      <div ref={track} className="relative bg-ink">
        <div ref={stage} className="sticky top-0 h-lvh overflow-hidden" aria-hidden>
          <Poster />
          {is3D && (
            <div className={`absolute inset-0 transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`}>
              <Guard onFail={onFail}>
                <CarStage paint={paint} active={active} lite={coarse} control={control} hero={hero} chapters={chapters} order={ORDER} stage={stage} onReady={onReady} onFail={onFail} />
              </Guard>
            </div>
          )}
          <div className="hero-shade absolute inset-0" />
          <div className="story-shade absolute inset-0" />
        </div>

        <div className="relative -mt-[100lvh]">
          <div className={is3D ? "h-[200svh]" : ""}>
          <section
            ref={hero}
            id="topo"
            aria-labelledby="hero-title"
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            className={`flex min-h-svh flex-col ${is3D ? "sticky top-0 touch-pan-y select-none cursor-grab active:cursor-grabbing" : ""}`}
          >
            <div className="wrap flex flex-1 flex-col justify-between pb-8 pt-24 sm:pb-10 sm:pt-[clamp(6rem,13svh,8rem)]">
              <div data-intro className="hero-in side:[@media(max-height:480px)]:max-w-[44vw]">
                <h1 id="hero-title" className="title text-[clamp(2.4rem,min(6vw,9.5svh),5.5rem)]">
                  Seu carro novo <br />
                  <span className="text-signal">de novo.</span>
                </h1>
                <p className="mt-4 max-w-[34ch] text-lg text-chalk/80 sm:max-w-none sm:text-xl">
                  Funilaria, martelinho de ouro e estética automotiva no {site.address.district}, em {site.address.city}.
                </p>
              </div>

              <div data-controls className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                <div className="order-2 flex flex-wrap gap-3 sm:order-1">
                  <a href={whatsappLink("Olá, Berger! Vim pelo site e quero um orçamento.")} target="_blank" rel="noopener" className="btn btn-signal">
                    <WhatsIcon /> Pedir orçamento
                  </a>
                  <a href="#servicos" className="btn btn-glass">
                    Ver serviços
                  </a>
                </div>
                <fieldset className={`order-1 transition-opacity duration-500 sm:order-2 ${ready && is3D ? "opacity-100" : "invisible opacity-0"}`}>
                  <legend className="mb-2 text-sm text-chalk/80 sm:text-right">Arraste para girar e troque a cor</legend>
                  <div className="-ml-1.5 flex sm:-mr-1.5 sm:ml-0 sm:justify-end">
                    {PAINTS.map((p) => (
                      <button key={p.hex} type="button" onClick={() => setPaint(p.hex)} aria-pressed={paint === p.hex} aria-label={p.name} title={p.name} className="group grid h-11 w-11 place-items-center rounded-full">
                        <span
                          className={`h-8 w-8 rounded-full ring-offset-2 ring-offset-ink transition ${paint === p.hex ? "ring-2 ring-chalk" : "ring-1 ring-white/30 group-hover:ring-white/70"}`}
                          style={{ background: p.hex }}
                        />
                      </button>
                    ))}
                  </div>
                </fieldset>
              </div>
            </div>
          </section>
          </div>
          {is3D && <Chapters refs={chapters} />}
        </div>
      </div>
      {!is3D && <Services />}
    </>
  );
}
