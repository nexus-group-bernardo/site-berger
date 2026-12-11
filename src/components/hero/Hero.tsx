"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import WhatsIcon from "@/components/ui/WhatsIcon";
import { site, whatsappLink } from "@/config/site";

const HeroCar = dynamic(() => import("./HeroCar"), { ssr: false });

const PAINTS = [
  { name: "Amarelo", hex: "#f2c500" },
  { name: "Vermelho", hex: "#b01212" },
  { name: "Azul", hex: "#0f3d8a" },
  { name: "Prata", hex: "#9aa0a8" },
  { name: "Preto", hex: "#14161b" },
];

/** Sem WebGL, com economia de dados ou movimento reduzido, fica só a imagem. */
function canRun3D() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return false;
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(true);
  const [paint, setPaint] = useState(PAINTS[0].hex);
  const onReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    // o texto e a imagem já estão na tela; o 3D entra depois
    const t = setTimeout(() => setEnabled(canRun3D()), 200);
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting));
    io.observe(ref.current!);
    return () => {
      clearTimeout(t);
      io.disconnect();
    };
  }, []);

  return (
    <section ref={ref} id="topo" aria-labelledby="hero-title" className="relative isolate flex min-h-[max(100svh,600px)] flex-col overflow-hidden bg-ink">
      <div className="absolute inset-0 -z-10" aria-hidden>
        <Image src="/hero/m3.webp" alt="" fill preload sizes="100vw" className="hidden object-cover md:block" />
        <Image src="/hero/m3-celular.webp" alt="" fill preload sizes="100vw" className="object-cover md:hidden" />
        {enabled && (
          <div className={`absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}>
            <HeroCar paint={paint} active={active} onReady={onReady} />
          </div>
        )}
      </div>

      <div className="wrap flex flex-1 flex-col justify-between pb-8 pt-24 sm:pb-10 sm:pt-[clamp(6rem,13svh,8rem)]">
        <div className="hero-in">
          <h1 id="hero-title" className="title text-[clamp(2.4rem,min(6vw,9.5svh),5.5rem)]">
            O que a gente puder, <br />
            <span className="text-signal">a gente repara!</span>
          </h1>
          <p className="mt-4 max-w-[34ch] sm:max-w-none text-lg text-chalk/80 sm:text-xl">
            Funilaria, martelinho de ouro e estética automotiva no {site.address.district}, em {site.address.city}.
          </p>
        </div>

        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="order-2 flex flex-wrap gap-3 sm:order-1">
            <a href={whatsappLink("Olá, Berger! Vim pelo site e quero um orçamento.")} target="_blank" rel="noopener" className="btn btn-signal">
              <WhatsIcon /> Pedir orçamento
            </a>
            <a href="#servicos" className="btn btn-glass">
              Ver serviços
            </a>
          </div>
          <fieldset className={`order-1 transition-opacity duration-500 sm:order-2 ${ready ? "opacity-100" : "invisible opacity-0"}`}>
            <legend className="mb-2 text-sm text-chalk/80 sm:text-right">Troque a cor do carro</legend>
            <div className="-ml-1.5 flex sm:-mr-1.5 sm:ml-0">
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
  );
}
