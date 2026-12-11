/**
 * Ilustrações técnicas dos capítulos. Ficam no lugar das fotos enquanto as
 * fotos reais não chegam (ver PENDENCIAS.md). Não imitam foto: são desenho
 * de oficina, para não parecer "trabalho feito" que não é da Berger.
 */
import type { ServiceId } from "@/config/site";

export default function ServiceArt({ id }: { id: ServiceId }) {
  switch (id) {
    case "martelinho":
      return <Dent />;
    case "arranhoes":
      return <Layers />;
    case "espelhamento":
      return <Reflection />;
    case "lavagem":
      return <Beads />;
    case "higienizacao":
      return <Stitch />;
  }
}

function Frame({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <figure className="relative h-full w-full overflow-hidden bg-ink-2">
      <svg viewBox="0 0 600 450" className="h-full w-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label}>
        {children}
      </svg>
    </figure>
  );
}

/** Curvas de nível de um amassado, com as barras de luz entortando sobre ele */
function Dent() {
  const rings = Array.from({ length: 9 }, (_, i) => i);
  return (
    <Frame label="Desenho técnico: curvas de nível de um amassado e o reflexo das luzes entortando sobre ele">
      <rect width="600" height="450" fill="#0d0f12" />
      {[90, 170, 250, 330].map((y, k) => (
        <path
          key={y}
          d={`M0 ${y} C 180 ${y}, 220 ${y + (k === 1 || k === 2 ? 46 : 18)}, 300 ${y + (k === 1 || k === 2 ? 52 : 20)} S 420 ${y}, 600 ${y}`}
          fill="none"
          stroke="#fff"
          strokeOpacity={0.75 - k * 0.12}
          strokeWidth={k === 0 ? 4 : 2.5}
        />
      ))}
      <g transform="translate(300 225)">
        {rings.map((i) => (
          <ellipse key={i} rx={30 + i * 22} ry={20 + i * 15} fill="none" stroke="#f4d01c" strokeOpacity={0.9 - i * 0.09} strokeWidth="1" strokeDasharray={i % 2 ? "3 5" : undefined} transform={`rotate(${-8 + i * 1.5})`} />
        ))}
        <circle r="3" fill="#f4d01c" />
        <path d="M0 0 L -130 -120" stroke="#f4d01c" strokeWidth="1" />
        <text x="-136" y="-126" textAnchor="end" className="fill-[#f4d01c] font-mono text-[13px]">
          ponto mais fundo
        </text>
      </g>
      <text x="24" y="430" className="fill-[#8a919c] font-mono text-[12px] tracking-[0.2em]">
        LEITURA POR REFLEXO · LUZ RASANTE
      </text>
    </Frame>
  );
}

/** Corte da pintura: até onde cada risco chega */
function Layers() {
  const layers = [
    { y: 120, h: 34, c: "#2a3340", n: "Verniz" },
    { y: 154, h: 46, c: "#8f0f12", n: "Cor" },
    { y: 200, h: 40, c: "#5d6066", n: "Primer" },
    { y: 240, h: 90, c: "#2b2e33", n: "Chapa" },
  ];
  return (
    <Frame label="Corte das camadas da pintura mostrando três riscos de profundidades diferentes">
      <rect width="600" height="450" fill="#0d0f12" />
      {layers.map((l) => (
        <g key={l.n}>
          <rect x="40" y={l.y} width="420" height={l.h} fill={l.c} />
          <text x="476" y={l.y + l.h / 2 + 4} className="fill-[#e9ebee] font-mono text-[13px]">
            {l.n}
          </text>
        </g>
      ))}
      {/* riscos em V */}
      {[
        { x: 120, d: 26, t: "sai no polimento" },
        { x: 250, d: 70, t: "reparo localizado" },
        { x: 380, d: 112, t: "reparo + pintura" },
      ].map((s) => (
        <g key={s.x}>
          <path d={`M${s.x - 14} 120 L${s.x} ${120 + s.d} L${s.x + 14} 120Z`} fill="#0d0f12" />
          <path d={`M${s.x} ${120 + s.d} V 360`} stroke="#f4d01c" strokeDasharray="2 4" />
          <text x={s.x} y="380" textAnchor="middle" className="fill-[#f4d01c] font-mono text-[12px]">
            {s.t}
          </text>
        </g>
      ))}
      <text x="24" y="430" className="fill-[#8a919c] font-mono text-[12px] tracking-[0.2em]">
        CORTE DA PINTURA · FORA DE ESCALA
      </text>
    </Frame>
  );
}

/** Metade com reflexo borrado, metade nítida */
function Reflection() {
  return (
    <Frame label="Reflexo de barras de luz: borrado antes do polimento, nítido depois">
      <defs>
        <filter id="blur-r">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <clipPath id="left-half">
          <rect width="300" height="450" />
        </clipPath>
        <clipPath id="right-half">
          <rect x="300" width="300" height="450" />
        </clipPath>
      </defs>
      <rect width="600" height="450" fill="#0b0c0e" />
      <g clipPath="url(#left-half)" filter="url(#blur-r)" opacity="0.7">
        {[110, 200, 300].map((y, i) => (
          <rect key={y} x="-20" y={y} width="640" height={14 - i * 3} fill="#fff" />
        ))}
      </g>
      <g clipPath="url(#right-half)">
        {[110, 200, 300].map((y, i) => (
          <rect key={y} x="-20" y={y} width="640" height={14 - i * 3} fill="#fff" />
        ))}
      </g>
      <line x1="300" y1="30" x2="300" y2="420" stroke="#f4d01c" strokeWidth="2" />
      <text x="150" y="410" textAnchor="middle" className="fill-[#8a919c] font-mono text-[13px] tracking-[0.2em]">
        ANTES
      </text>
      <text x="450" y="410" textAnchor="middle" className="fill-[#f4d01c] font-mono text-[13px] tracking-[0.2em]">
        DEPOIS
      </text>
    </Frame>
  );
}

/** Gotas na pintura */
const DROPS = (() => {
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: 70 }, () => ({ x: rnd() * 600, y: rnd() * 450, r: 4 + rnd() * rnd() * 22 }));
})();

function Beads() {
  const drops = DROPS;
  return (
    <Frame label="Gotas de água sobre a pintura">
      <defs>
        <radialGradient id="drop" cx="35%" cy="30%" r="70%">
          <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="0.25" stopColor="#9aa4b0" stopOpacity="0.25" />
          <stop offset="1" stopColor="#000" stopOpacity="0.6" />
        </radialGradient>
      </defs>
      <rect width="600" height="450" fill="#101318" />
      {drops.map((d, i) => (
        <g key={i}>
          <circle cx={d.x} cy={d.y} r={d.r} fill="url(#drop)" />
          <circle cx={d.x - d.r * 0.3} cy={d.y - d.r * 0.35} r={Math.max(1, d.r * 0.18)} fill="#fff" />
        </g>
      ))}
    </Frame>
  );
}

/** Costura de banco em losango */
function Stitch() {
  const cells = [];
  for (let y = -60; y < 520; y += 60)
    for (let x = -60; x < 660; x += 60)
      cells.push(<path key={`${x}-${y}`} d={`M${x} ${y + 30} L${x + 30} ${y} L${x + 60} ${y + 30} L${x + 30} ${y + 60}Z`} fill="none" stroke="#f4d01c" strokeOpacity="0.6" strokeDasharray="5 5" />);
  return (
    <Frame label="Costura em losango de um banco">
      <defs>
        <radialGradient id="seat" cx="50%" cy="40%" r="70%">
          <stop offset="0" stopColor="#24272c" />
          <stop offset="1" stopColor="#0d0f12" />
        </radialGradient>
      </defs>
      <rect width="600" height="450" fill="url(#seat)" />
      {cells}
    </Frame>
  );
}
