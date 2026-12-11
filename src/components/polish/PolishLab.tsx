"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PolishEngine, GW, GH } from "./polishEngine";
import { PolishAudio } from "./polishAudio";
import { whatsappLink } from "@/config/site";

const PAINTS = [
  { id: "preto", name: "Preto", rgb: [0.06, 0.06, 0.07], metal: 0.5, css: "#111215" },
  { id: "prata", name: "Prata", rgb: [0.62, 0.64, 0.67], metal: 1, css: "#a7abb1" },
  { id: "branco", name: "Branco", rgb: [0.9, 0.9, 0.88], metal: 0.2, css: "#ecebe6" },
  { id: "vermelho", name: "Vermelho", rgb: [0.62, 0.05, 0.05], metal: 0.6, css: "#9d0d0d" },
  { id: "azul", name: "Azul", rgb: [0.06, 0.16, 0.42], metal: 0.8, css: "#12306c" },
  { id: "amarelo", name: "Amarelo", rgb: [0.95, 0.78, 0.06], metal: 0.3, css: "#f4d01c" },
] as const;

type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; hue: number };

export default function PolishLab() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);
  const padRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<PolishEngine | null>(null);
  const audioRef = useRef<PolishAudio | null>(null);
  const state = useRef({ down: false, hover: false, x: 0.5, y: 0.5, px: 0, py: 0, speed: 0, angle: 0, id: -1 });
  const particles = useRef<Particle[]>([]);
  const reduced = useRef(false);
  const soundRef = useRef(false);
  const visible = useRef(false);

  const [pct, setPct] = useState(0);
  const [done, setDone] = useState(false);
  const [paint, setPaint] = useState<(typeof PAINTS)[number]["id"]>("preto");
  const [sound, setSound] = useState(false);
  const [locked, setLocked] = useState(false);
  const [noGL, setNoGL] = useState(false);
  const [coarse, setCoarse] = useState(false);

  const onFallbackDone = useCallback(() => setDone(true), []);

  const burst = useCallback(() => {
    const fx = fxRef.current;
    if (!fx || reduced.current) return;
    for (let i = 0; i < 160; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 120 + Math.random() * 520;
      particles.current.push({
        x: fx.width / 2,
        y: fx.height / 2,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0,
        max: 0.9 + Math.random() * 0.9,
        size: 1 + Math.random() * 2.5,
        hue: Math.random() < 0.6 ? 50 : 0,
      });
    }
  }, []);

  // motor
  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- só se sabe no navegador
    setCoarse(window.matchMedia("(pointer: coarse)").matches);
    const wrap = wrapRef.current!;
    let engine: PolishEngine | null = null;
    let teardown = () => {};

    const start = () => {
      const canvas = glRef.current;
      if (!canvas) return;
      try {
        engine = new PolishEngine(canvas, {
          onProgress: (p) => setPct(p),
          onComplete: () => {
            setDone(true);
            burst();
            if (soundRef.current) audioRef.current?.chime();
          },
        });
      } catch (err) {
        console.warn("[polimento] sem WebGL, usando versão 2D:", err);
        setNoGL(true);
        return;
      }
      const eng = engine;
      engineRef.current = eng;
      const p0 = PAINTS[0];
      eng.setPaint([...p0.rgb], p0.metal);

      const ro = new ResizeObserver(([e]) => {
        const { width, height } = e.contentRect;
        eng.resize(width, height, window.devicePixelRatio || 1);
        eng.padR = width < 640 ? 0.12 : 0.085;
        const fx = fxRef.current!;
        fx.width = Math.round(width * Math.min(2, window.devicePixelRatio || 1));
        fx.height = Math.round(height * Math.min(2, window.devicePixelRatio || 1));
      });
      ro.observe(wrap);

      // reflexo reage à rolagem (no celular é o "movimento" mais natural)
      const onScroll = () => {
        if (state.current.hover) return;
        const r = wrap.getBoundingClientRect();
        const t = (r.top + r.height / 2) / window.innerHeight - 0.5;
        eng.setTilt(0, -t * 1.2);
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
      eng.play();
      teardown = () => {
        ro.disconnect();
        window.removeEventListener("scroll", onScroll);
        eng.destroy();
        engineRef.current = null;
      };
    };

    // WebGL só nasce quando o painel chega perto da tela; fora dela, pausa
    const io = new IntersectionObserver(
      ([e]) => {
        visible.current = e.isIntersecting;
        if (e.isIntersecting && !engine) start();
        if (engine) {
          if (e.isIntersecting) engine.play();
          else engine.pause();
        }
      },
      { rootMargin: "200px" },
    );
    io.observe(wrap);
    return () => {
      io.disconnect();
      teardown();
    };
  }, [burst]);

  // loop de efeitos: politriz girando, partículas, polimento parado no lugar
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible.current) {
        raf = requestAnimationFrame(loop);
        return;
      }
      const s = state.current;
      const fx = fxRef.current;
      const engine = engineRef.current;
      const pad = padRef.current;
      const wrap = wrapRef.current;

      s.speed *= Math.pow(0.02, dt);
      const spin = s.down ? 32 : s.hover ? 4 : 0; // voltas por segundo (visual)
      if (!reduced.current) s.angle += spin * dt * 360 * 0.12;

      if (pad && wrap) {
        const w = wrap.clientWidth,
          h = wrap.clientHeight;
        const show = s.down || s.hover;
        pad.style.opacity = show ? "1" : "0";
        pad.style.transform = `translate3d(${s.x * w}px, ${(1 - s.y) * h}px, 0) translate(-50%,-50%) scale(${s.down ? 0.94 : 1})`;
        const disc = pad.firstElementChild as HTMLElement | null;
        if (disc) disc.style.transform = `rotate(${s.angle}deg)`;
        if (engine) pad.style.width = pad.style.height = `${engine.padR * 2 * h * 1.08}px`;
      }

      if (s.down && engine) engine.polishAt(s.x, s.y, dt * 0.35);

      if (fx) {
        const ctx = fx.getContext("2d")!;
        ctx.clearRect(0, 0, fx.width, fx.height);
        if (s.down && engine && !reduced.current && s.speed > 0.05) {
          const n = Math.min(4, 1 + Math.floor(s.speed * 3));
          const R = engine.padR * fx.height;
          for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2;
            const cx = s.x * fx.width + Math.cos(a) * R,
              cy = (1 - s.y) * fx.height + Math.sin(a) * R;
            const tv = 180 + Math.random() * 260;
            particles.current.push({
              x: cx,
              y: cy,
              vx: -Math.sin(a) * tv + Math.cos(a) * 60,
              vy: Math.cos(a) * tv + Math.sin(a) * 60,
              life: 0,
              max: 0.35 + Math.random() * 0.5,
              size: 0.8 + Math.random() * 1.8,
              hue: -1,
            });
          }
        }
        const ps = particles.current;
        for (let i = ps.length - 1; i >= 0; i--) {
          const p = ps[i];
          p.life += dt;
          if (p.life > p.max) {
            ps.splice(i, 1);
            continue;
          }
          p.vx *= Math.pow(0.15, dt);
          p.vy *= Math.pow(0.15, dt);
          p.vy += 40 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          const a = 1 - p.life / p.max;
          ctx.fillStyle = p.hue < 0 ? `rgba(245,236,220,${a * 0.85})` : p.hue === 0 ? `rgba(255,255,255,${a})` : `rgba(244,208,28,${a})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (fx.width / (wrap?.clientWidth || fx.width)), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (soundRef.current && audioRef.current) audioRef.current.set(s.down ? Math.min(1, 0.55 + s.speed * 0.5) : 0);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => () => audioRef.current?.destroy(), []);

  const toUV = (e: React.PointerEvent) => {
    const r = wrapRef.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: 1 - (e.clientY - r.top) / r.height };
  };

  const onDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const s = state.current;
    const { x, y } = toUV(e);
    Object.assign(s, { down: true, x, y, px: x, py: y, id: e.pointerId });
    if (e.pointerType !== "touch" || locked) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    engineRef.current?.setPointer(x, y, true);
  };

  const onMove = (e: React.PointerEvent) => {
    const s = state.current;
    const { x, y } = toUV(e);
    if (e.pointerType === "mouse") {
      s.hover = true;
      engineRef.current?.setTilt((x - 0.5) * 0.9, (y - 0.5) * 0.9);
    }
    if (s.down && e.pointerId === s.id) {
      const aspect = (wrapRef.current?.clientWidth ?? 1) / (wrapRef.current?.clientHeight ?? 1);
      const dist = Math.hypot((x - s.px) * aspect, y - s.py);
      s.speed = Math.min(2, s.speed + dist * 25);
      // interpola o caminho para não deixar "buracos" em arrastes rápidos
      const steps = Math.max(1, Math.ceil(dist / 0.02));
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        engineRef.current?.polishAt(s.px + (x - s.px) * t, s.py + (y - s.py) * t, Math.min(0.2, dist * 1.4) / steps + 0.012);
      }
      s.px = x;
      s.py = y;
    }
    s.x = x;
    s.y = y;
    engineRef.current?.setPointer(x, y, s.down);
  };

  const onUp = (e: React.PointerEvent) => {
    const s = state.current;
    if (e.pointerId !== s.id) return;
    s.down = false;
    s.id = -1;
    if (e.pointerType !== "mouse") s.hover = false;
    engineRef.current?.setPointer(s.x, s.y, false);
  };

  const choosePaint = (id: (typeof PAINTS)[number]["id"]) => {
    const p = PAINTS.find((q) => q.id === id)!;
    setPaint(id);
    engineRef.current?.setPaint([...p.rgb], p.metal);
  };

  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    soundRef.current = next;
    if (next) {
      audioRef.current ??= new PolishAudio();
      audioRef.current.set(0);
    } else audioRef.current?.stop();
  };

  const rescratch = () => {
    engineRef.current?.rescratch();
    setDone(false);
    setPct(0);
  };

  // teclado: setas movem a politriz, Espaço/Enter liga
  const onKey = (e: React.KeyboardEvent) => {
    const s = state.current;
    const step = 0.06;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    if (moves[e.key]) {
      e.preventDefault();
      const [dx, dy] = moves[e.key];
      const nx = Math.min(1, Math.max(0, s.x + dx)),
        ny = Math.min(1, Math.max(0, s.y + dy));
      engineRef.current?.polishAt(nx, ny, 0.35);
      s.speed = 1;
      Object.assign(s, { x: nx, y: ny, hover: true });
      engineRef.current?.setPointer(nx, ny, false);
    }
  };

  const ring = 2 * Math.PI * 22;

  return (
    <div className="relative">
      {/* painel */}
      <div
        ref={wrapRef}
        role="application"
        aria-label="Painel de pintura riscada. Arraste para polir. Pelo teclado, use as setas."
        aria-describedby="polish-help"
        tabIndex={0}
        onKeyDown={onKey}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") state.current.hover = false;
        }}
        className="relative aspect-[4/5] w-full cursor-none select-none overflow-hidden rounded-[2px] bg-ink-3 sm:aspect-[16/9]"
        style={{ touchAction: locked ? "none" : "pan-y" }}
      >
        {noGL ? <PolishFallback onProgress={setPct} onDone={onFallbackDone} /> : <canvas ref={glRef} className="absolute inset-0 h-full w-full" aria-hidden />}
        <canvas ref={fxRef} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />

        {/* politriz vista de cima */}
        <div ref={padRef} className="pointer-events-none absolute left-0 top-0 opacity-0 transition-opacity duration-150" aria-hidden>
          <div className="h-full w-full">
            <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-[0_8px_18px_rgba(0,0,0,0.6)]">
              <defs>
                <radialGradient id="foam" cx="50%" cy="45%" r="55%">
                  <stop offset="0%" stopColor="#ffe56a" />
                  <stop offset="70%" stopColor="#f4d01c" />
                  <stop offset="100%" stopColor="#b89a00" />
                </radialGradient>
              </defs>
              <circle cx="50" cy="50" r="49" fill="url(#foam)" />
              {Array.from({ length: 16 }).map((_, i) => (
                <circle key={i} cx={50 + Math.cos((i / 16) * Math.PI * 2) * 34} cy={50 + Math.sin((i / 16) * Math.PI * 2) * 34} r="3.2" fill="#c6a700" />
              ))}
              <circle cx="50" cy="50" r="22" fill="#15171b" />
              <circle cx="50" cy="50" r="22" fill="none" stroke="#2c3036" strokeWidth="2" />
              <path d="M50 30 L53 50 L50 70 L47 50Z" fill="#2c3036" />
              <circle cx="50" cy="50" r="4" fill="#f4d01c" />
            </svg>
          </div>
        </div>

        {/* HUD de inspeção */}
        <div className="pointer-events-none absolute inset-0">
          <Corner className="left-3 top-3" />
          <Corner className="right-3 top-3 rotate-90" />
          <Corner className="bottom-3 right-3 rotate-180" />
          <Corner className="bottom-3 left-3 -rotate-90" />
          <div className="absolute left-5 top-5 flex items-center gap-3">
            <svg width="52" height="52" viewBox="0 0 52 52" aria-hidden>
              <circle cx="26" cy="26" r="22" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="3" />
              <circle
                cx="26"
                cy="26"
                r="22"
                fill="none"
                stroke="#f4d01c"
                strokeWidth="3"
                strokeDasharray={ring}
                strokeDashoffset={ring * (1 - pct / 100)}
                transform="rotate(-90 26 26)"
                style={{ transition: "stroke-dashoffset .2s linear" }}
              />
            </svg>
            <div>
              <div className="label text-steel">Brilho recuperado</div>
              <div className="font-mono text-3xl leading-none tabular-nums text-chalk" aria-live="polite" aria-atomic>
                {pct}
                <span className="text-lg text-steel">%</span>
              </div>
            </div>
          </div>
          {!done && pct === 0 && (
            <p className="label absolute bottom-6 left-1/2 w-max max-w-[80%] -translate-x-1/2 text-center text-chalk/80">
              {coarse ? "Passe o dedo de lado para polir" : "Clique e arraste para polir"}
            </p>
          )}
        </div>

        {done && (
          <div className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-3 bg-gradient-to-t from-black/85 to-transparent p-5 pt-16 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="label text-signal">Inspeção aprovada</div>
              <p className="display text-3xl sm:text-5xl">Virou espelho.</p>
            </div>
            <a
              href={whatsappLink("Olá, Berger! Testei o polimento no site e quero orçar o espelhamento do meu carro.")}
              target="_blank"
              rel="noopener"
              className="pointer-events-auto inline-flex items-center gap-2 bg-signal px-5 py-3 font-semibold text-ink"
            >
              Quero o meu assim
            </a>
          </div>
        )}
      </div>

      <p id="polish-help" className="sr-only">
        Simulação de polimento. Arraste sobre a pintura para remover os riscos. Os riscos mais fundos precisam de mais passadas. Pelo teclado, foque no painel e
        use as setas.
      </p>

      {/* controles */}
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-4">
        <fieldset className="flex items-center gap-2">
          <legend className="label mb-2 w-full text-steel">Cor da pintura</legend>
          {PAINTS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => choosePaint(p.id)}
              aria-pressed={paint === p.id}
              aria-label={p.name}
              title={p.name}
              className={`h-8 w-8 rounded-full border transition ${paint === p.id ? "border-signal ring-2 ring-signal ring-offset-2 ring-offset-ink" : "border-white/20"}`}
              style={{ background: `radial-gradient(circle at 35% 30%, #fff8 0, transparent 35%), ${p.css}` }}
            />
          ))}
        </fieldset>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <button type="button" onClick={() => engineRef.current?.polishAll()} className="btn-ghost" disabled={done || noGL}>
            Polir tudo
          </button>
          <button type="button" onClick={rescratch} className="btn-ghost" disabled={noGL}>
            Riscar de novo
          </button>
          <button type="button" onClick={toggleSound} className="btn-ghost" aria-pressed={sound}>
            Som {sound ? "ligado" : "desligado"}
          </button>
          {coarse && (
            <button type="button" onClick={() => setLocked((v) => !v)} className="btn-ghost" aria-pressed={locked}>
              {locked ? "Liberar rolagem" : "Travar tela p/ polir"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Corner({ className = "" }: { className?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" className={`absolute ${className}`} aria-hidden>
      <path d="M1 17V1h16" fill="none" stroke="rgba(244,208,28,0.8)" strokeWidth="1.5" />
    </svg>
  );
}

/** Sem WebGL: canvas 2D com névoa e riscos que somem onde se passa o dedo. */
function PolishFallback({ onProgress, onDone }: { onProgress: (n: number) => void; onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const r = c.getBoundingClientRect();
    c.width = r.width;
    c.height = r.height;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "rgba(150,150,150,0.55)";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = "rgba(255,255,255,0.6)";
    for (let i = 0; i < 250; i++) {
      const x = Math.random() * c.width,
        y = Math.random() * c.height,
        a = Math.random() * Math.PI;
      ctx.lineWidth = Math.random() * 1.2 + 0.3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * 80, y + Math.sin(a) * 80);
      ctx.stroke();
    }
    const grid = new Uint8Array(GW * GH);
    let count = 0,
      finished = false;
    const rub = (e: PointerEvent) => {
      if (!e.buttons && e.pointerType === "mouse") return;
      const b = c.getBoundingClientRect();
      const x = e.clientX - b.left,
        y = e.clientY - b.top;
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(x, y, 34, 0, Math.PI * 2);
      ctx.fill();
      const gi = Math.floor((x / b.width) * GW),
        gj = Math.floor((y / b.height) * GH);
      for (let j = gj - 4; j <= gj + 4; j++)
        for (let i = gi - 6; i <= gi + 6; i++)
          if (i >= 0 && j >= 0 && i < GW && j < GH && !grid[j * GW + i]) {
            grid[j * GW + i] = 1;
            count++;
          }
      const p = Math.floor((count / grid.length) * 100);
      if (p >= 97 && !finished) {
        finished = true;
        ctx.clearRect(0, 0, c.width, c.height);
        onProgress(100);
        onDone();
      } else if (!finished) onProgress(p);
    };
    c.addEventListener("pointermove", rub);
    c.addEventListener("pointerdown", rub);
    return () => {
      c.removeEventListener("pointermove", rub);
      c.removeEventListener("pointerdown", rub);
    };
  }, [onProgress, onDone]);
  return (
    <div
      className="absolute inset-0"
      style={{ background: "linear-gradient(180deg,#1a1c20 0 30%,#fff 30.5% 31.2%,#16181b 32% 62%,#ddd 62.4% 62.8%,#0d0e10 63%)" }}
    >
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
