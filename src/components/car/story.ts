/**
 * Roteiro da câmera e dos danos: um plano para a abertura e um por serviço,
 * na mesma ordem de \`services\` em src/config/site.ts.
 */
import * as THREE from "three";
import type { ServiceId } from "@/config/site";
import type { Mark, Paint } from "./paintMaterial";
import { MAX_MARKS } from "./paintMaterial";

export type Shot = {
  eye: [number, number, number];
  at: [number, number, number];
  /** nos serviços: largura, em metros, que precisa caber no espaço livre da tela */
  wide: number;
  /** giro das luzes refletidas */
  light: number;
};

export const HERO: { wide: Shot; tall: Shot } = {
  wide: { eye: [5.1, 1.75, 7.2], at: [0, 0.62, 0], wide: 0, light: 0.62 },
  tall: { eye: [8.3, 1.75, 5.6], at: [0, 0.62, 0], wide: 0, light: 0.98 },
};

export const SHOTS: Record<ServiceId, Shot> = {
  funilaria: { eye: [4.9, 1.35, 3.5], at: [1.3, 0.66, 0.45], wide: 3.1, light: 0 },
  martelinho: { eye: [1.7, 1.3, 4.3], at: [0.3, 0.68, 0.9], wide: 2.3, light: 0.12 },
  estetica: { eye: [5, 2.1, 2.6], at: [1.35, 0.7, 0.1], wide: 2.7, light: 0.25 },
};

const MARKS: Record<ServiceId, Mark[]> = {
  funilaria: [
    { type: 2, at: [1.95, 0.72, 0.85] },
    { type: 2, at: [1.4, 0.86, 0.93] },
    { type: 2, at: [0.5, 0.72, 0.93] },
    { type: 1, at: [0.4, 0.68, 0.93] },
    { type: 2, at: [2.15, 0.5, 0.75] },
    { type: 4, at: [2.2, 0.48, 0.7] },
    { type: 1, at: [1.45, 0.82, 0.93] },
    { type: 1, at: [1.8, 0.85, 0.5] },
  ],
  martelinho: [
    { type: 1, at: [0.45, 0.7, 0.93] },
    { type: 1, at: [0.08, 0.5, 0.93] },
  ],
  estetica: [
    { type: 3, at: [1.3, 0.95, 0.35] },
    { type: 3, at: [1.75, 0.9, 0.1] },
    { type: 3, at: [1.2, 0.97, -0.2] },
    { type: 3, at: [1.75, 0.88, -0.4] },
    { type: 3, at: [2.1, 0.8, 0.3] },
    { type: 3, at: [1.6, 0.9, 0.55] },
    { type: 3, at: [1.4, 0.8, 0.9] },
    { type: 3, at: [0.6, 0.75, 0.9] },
    { type: 2, at: [1.5, 0.94, 0.3] },
    { type: 2, at: [1.9, 0.87, -0.1] },
  ],
};

const { smoothstep, lerp } = THREE.MathUtils;

/**
 * Aplica o momento da história na pintura.
 * \`enter\`: quanto a câmera já chegou na peça; \`t\`: andamento do reparo. Ambos de 0 a 1.
 */
export function applyRepair(u: Paint["uniforms"], id: ServiceId | null, enter: number, t: number) {
  const marks = id ? MARKS[id] : [];
  const shown = smoothstep(enter, 0.35, 0.9);
  u.uN.value = shown > 0 && t < 1 ? Math.min(MAX_MARKS, marks.length) : 0;
  u.uPrimer.value = 0;
  u.uWipe.value = -9;
  u.uWipeGlow.value = 0;
  marks.forEach((m, i) => {
    u.uMark.value[i].set(...m.at, m.type);
    u.uK.value[i] = shown;
  });
  if (id === "martelinho") {
    // um amassado de cada vez
    u.uK.value[0] = shown * (1 - smoothstep(t, 0.08, 0.5));
    u.uK.value[1] = shown * (1 - smoothstep(t, 0.45, 0.88));
  } else if (id === "funilaria") {
    // desamassa, aplica o primer e a tinta nova passa de trás para a frente
    marks.forEach((m, i) => (u.uK.value[i] = shown * (1 - smoothstep(t, 0.05, 0.4))));
    u.uPrimer.value = smoothstep(t, 0.22, 0.45);
    sweep(u, smoothstep(t, 0.5, 0.95), -0.2, 2.6);
  } else if (id === "estetica") {
    sweep(u, smoothstep(t, 0.1, 0.92), 0, 2.6);
  }
}

/** O reparo avança da porta (x menor) até a frente do carro. */
function sweep(u: Paint["uniforms"], p: number, from: number, to: number) {
  u.uWipe.value = p <= 0 ? -9 : lerp(from, to, p);
  u.uWipeGlow.value = p > 0 && p < 1 ? Math.min(1, p * 8, (1 - p) * 8) : 0;
}
