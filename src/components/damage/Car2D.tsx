"use client";

import { useState } from "react";
import { BodyType, Damage, PartId, damageInfo, partName } from "./damageData";

/**
 * Carro planificado, como a ficha de vistoria: teto visto de cima no centro,
 * laterais abertas para fora. SVG puro, leve, navegável por teclado.
 */

type Shape = { id: PartId; d: string; lx: number; ly: number; label: string };

function layout(body: BodyType): { shapes: Shape[]; glass: string[]; h: number } {
  // comprimento da traseira muda com a carroceria
  const rearLen = { hatch: 50, sedan: 86, suv: 46, picape: 150 }[body];
  const roofLen = { hatch: 110, sedan: 92, suv: 140, picape: 80 }[body];
  const cx0 = 140,
    cx1 = 260;
  let y = 24;
  const fb = { y0: y, y1: y + 30 };
  y = fb.y1 + 4;
  const hood = { y0: y, y1: y + 104 };
  y = hood.y1 + 4;
  const ws = { y0: y, y1: y + 40 };
  y = ws.y1 + 2;
  const roof = { y0: y, y1: y + roofLen };
  y = roof.y1 + 2;
  const rg = { y0: y, y1: y + (body === "picape" ? 14 : 30) };
  y = rg.y1 + 4;
  const rear = { y0: y, y1: y + rearLen };
  y = rear.y1 + 4;
  const rb = { y0: y, y1: y + 30 };
  const total = rb.y1 + 24;

  // laterais, alinhadas ao comprimento do carro
  const sFender = { y0: hood.y0 + 8, y1: ws.y0 + 10 };
  const doorSpan = rear.y0 - 6 - (sFender.y1 + 4);
  const twoDoorsEnd = sFender.y1 + 4 + doorSpan * (body === "picape" ? 0.86 : 0.78);
  const sDoorF = { y0: sFender.y1 + 4, y1: sFender.y1 + 4 + (twoDoorsEnd - sFender.y1 - 4) / 2 };
  const sDoorR = { y0: sDoorF.y1 + 4, y1: twoDoorsEnd };
  const sQuarter = { y0: sDoorR.y1 + 4, y1: rb.y0 - 6 };

  const r = (x0: number, y0: number, x1: number, y1: number, rr = 6) =>
    `M${x0 + rr} ${y0}H${x1 - rr}Q${x1} ${y0} ${x1} ${y0 + rr}V${y1 - rr}Q${x1} ${y1} ${x1 - rr} ${y1}H${x0 + rr}Q${x0} ${y1} ${x0} ${y1 - rr}V${y0 + rr}Q${x0} ${y0} ${x0 + rr} ${y0}Z`;

  const side = (dir: -1 | 1, ids: [PartId, PartId, PartId, PartId]): Shape[] => {
    // dir -1: lado esquerdo (à esquerda do desenho); 1: direito
    const inner = dir < 0 ? cx0 - 14 : cx1 + 14;
    const outer = dir < 0 ? 44 : 356;
    const x0 = Math.min(inner, outer),
      x1 = Math.max(inner, outer);
    const mk = (id: PartId, a: { y0: number; y1: number }, label: string): Shape => ({
      id,
      d: r(x0, a.y0, x1, a.y1, 8),
      lx: (x0 + x1) / 2,
      ly: (a.y0 + a.y1) / 2,
      label,
    });
    return [
      mk(ids[0], sFender, "Para-lama"),
      mk(ids[1], sDoorF, "Porta diant."),
      mk(ids[2], sDoorR, "Porta tras."),
      mk(ids[3], sQuarter, body === "picape" ? "Lateral caçamba" : "Lateral tras."),
    ];
  };

  const shapes: Shape[] = [
    { id: "parachoque_diant", d: `M${cx0 - 6} ${fb.y1}V${fb.y0 + 14}Q${cx0 - 6} ${fb.y0} ${cx0 + 20} ${fb.y0}H${cx1 - 20}Q${cx1 + 6} ${fb.y0} ${cx1 + 6} ${fb.y0 + 14}V${fb.y1}Z`, lx: 200, ly: (fb.y0 + fb.y1) / 2 + 2, label: "Para-choque" },
    { id: "capo", d: r(cx0, hood.y0, cx1, hood.y1, 10), lx: 200, ly: (hood.y0 + hood.y1) / 2, label: "Capô" },
    { id: "teto", d: r(cx0 + 8, roof.y0, cx1 - 8, roof.y1, 10), lx: 200, ly: (roof.y0 + roof.y1) / 2, label: "Teto" },
    { id: "traseira", d: r(cx0, rear.y0, cx1, rear.y1, 10), lx: 200, ly: (rear.y0 + rear.y1) / 2, label: body === "picape" ? "Caçamba" : body === "sedan" ? "Porta-malas" : "Tampa" },
    { id: "parachoque_tras", d: `M${cx0 - 6} ${rb.y0}V${rb.y1 - 14}Q${cx0 - 6} ${rb.y1} ${cx0 + 20} ${rb.y1}H${cx1 - 20}Q${cx1 + 6} ${rb.y1} ${cx1 + 6} ${rb.y1 - 14}V${rb.y0}Z`, lx: 200, ly: (rb.y0 + rb.y1) / 2, label: "Para-choque" },
    ...side(-1, ["paralama_de", "porta_de", "porta_te", "lateral_te"]),
    ...side(1, ["paralama_dd", "porta_dd", "porta_td", "lateral_td"]),
  ];
  const glass = [
    `M${cx0 + 4} ${ws.y1}L${cx0 + 14} ${ws.y0}H${cx1 - 14}L${cx1 - 4} ${ws.y1}Z`,
    `M${cx0 + 12} ${rg.y0}H${cx1 - 12}L${cx1 - 6} ${rg.y1}H${cx0 + 6}Z`,
  ];
  return { shapes, glass, h: total };
}

export default function Car2D({ body, damages, focus, onPart }: {
  body: BodyType;
  damages: Damage[];
  focus: PartId | null;
  onPart: (p: PartId) => void;
}) {
  const { shapes, glass, h } = layout(body);
  const [hover, setHover] = useState<PartId | null>(null);
  const byPart = new Map<PartId, Damage[]>();
  damages.forEach((d) => byPart.set(d.part, [...(byPart.get(d.part) ?? []), d]));

  return (
    <svg viewBox={`0 0 400 ${h}`} className="mx-auto h-full max-h-[640px] w-full" role="group" aria-label="Carro planificado. Escolha as peças com dano.">
      <defs>
        <pattern id="grid2d" width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M16 0H0V16" fill="none" stroke="rgba(255,255,255,0.04)" />
        </pattern>
      </defs>
      <rect width="400" height={h} fill="url(#grid2d)" />
      <text x="200" y="14" textAnchor="middle" className="fill-steel font-mono text-[9px] tracking-[0.2em]">
        ▲ FRENTE
      </text>
      <text x="84" y="14" textAnchor="middle" className="fill-steel font-mono text-[9px] tracking-[0.2em]">
        ESQUERDA
      </text>
      <text x="316" y="14" textAnchor="middle" className="fill-steel font-mono text-[9px] tracking-[0.2em]">
        DIREITA
      </text>
      {glass.map((d, i) => (
        <path key={i} d={d} fill="#1b2230" stroke="#2c3442" />
      ))}
      {shapes.map((s) => {
        const list = byPart.get(s.id) ?? [];
        const active = list.length > 0;
        const isHover = hover === s.id;
        const isFocus = focus === s.id;
        return (
          <g
            key={s.id}
            role="button"
            tabIndex={0}
            aria-label={`${partName(s.id, body)}${active ? `, ${list.length} dano(s) marcado(s)` : ""}`}
            aria-pressed={active}
            onClick={() => onPart(s.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onPart(s.id);
              }
            }}
            onPointerEnter={() => setHover(s.id)}
            onPointerLeave={() => setHover(null)}
            className="cursor-pointer outline-none [&:focus-visible>path]:stroke-signal [&:focus-visible>path]:[stroke-width:2.5]"
          >
            <path
              d={s.d}
              fill={active ? "rgba(244,208,28,0.14)" : isHover ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.025)"}
              stroke={active || isFocus ? "#f4d01c" : isHover ? "#8a919c" : "#3a3f47"}
              strokeWidth={active || isFocus ? 1.6 : 1}
              style={{ transition: "fill .15s, stroke .15s" }}
            />
            <text x={s.lx} y={s.ly - (active ? 8 : 0)} textAnchor="middle" dominantBaseline="middle" className="pointer-events-none fill-chalk/70 text-[9.5px]">
              {s.label}
            </text>
            {active && (
              <g className="pointer-events-none">
                {list.slice(0, 4).map((d, i) => {
                  const info = damageInfo(d.type);
                  const x = s.lx - ((Math.min(list.length, 4) - 1) * 22) / 2 + i * 22;
                  return (
                    <g key={d.id} transform={`translate(${x} ${s.ly + 9})`}>
                      <rect x="-10" y="-7" width="20" height="14" rx="2" fill={info.color} />
                      <text textAnchor="middle" dominantBaseline="central" className="fill-ink font-mono text-[8px] font-bold">
                        {info.short}
                      </text>
                    </g>
                  );
                })}
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}
