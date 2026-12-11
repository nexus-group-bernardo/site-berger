/**
 * Carro procedural, gerado em código (sem modelo 3D de terceiros, logo sem
 * licença a pagar ou atribuir). A carroceria é uma superfície paramétrica:
 * para cada posição x ao longo do comprimento, uma seção transversal é montada
 * a partir do perfil lateral do tipo de carroceria. Cada face recebe:
 *   aPart: índice da peça (1..13) para clique e dano, 0 = sem peça
 *   aMat:  0 pintura, 1 vidro, 2 plástico preto / assoalho
 */
import * as THREE from "three";
import { BodyType, PartId, partIndex } from "./damageData";

export type Spec = {
  L: number;
  W: number;
  sill: number;
  belt: number;
  wheelR: number;
  wheels: [number, number];
  top: [number, number][]; // perfil do teto/capô, da frente (x+) para trás
  hoodEnd: number;
  roofStart: number;
  roofEnd: number;
  rearGlassEnd: number; // fim do vidro traseiro
  frontDoor: number; // início da porta dianteira
  bPillar: number;
  rearDoorEnd: number;
  bumperF: number;
  bumperR: number;
  cabBack?: number; // picape: fim da cabine
};

export const SPECS: Record<BodyType, Spec> = {
  hatch: {
    L: 3.95, W: 0.86, sill: 0.3, belt: 0.92, wheelR: 0.31, wheels: [1.28, -1.25],
    top: [[1.975, 0.5], [1.86, 0.72], [1.25, 0.86], [0.78, 0.91], [0.05, 1.42], [-1.12, 1.4], [-1.78, 1.1], [-1.975, 0.6]],
    hoodEnd: 0.78, roofStart: 0.05, roofEnd: -1.12, rearGlassEnd: -1.62,
    frontDoor: 0.72, bPillar: -0.3, rearDoorEnd: -1.08, bumperF: 1.7, bumperR: -1.74,
  },
  sedan: {
    L: 4.5, W: 0.88, sill: 0.3, belt: 0.93, wheelR: 0.32, wheels: [1.42, -1.32],
    top: [[2.25, 0.5], [2.12, 0.72], [1.45, 0.86], [0.9, 0.93], [0.12, 1.4], [-0.85, 1.39], [-1.55, 1.0], [-2.07, 0.96], [-2.25, 0.6]],
    hoodEnd: 0.9, roofStart: 0.12, roofEnd: -0.85, rearGlassEnd: -1.52,
    frontDoor: 0.82, bPillar: -0.22, rearDoorEnd: -1.05, bumperF: 1.98, bumperR: -1.98,
  },
  suv: {
    L: 4.45, W: 0.92, sill: 0.42, belt: 1.08, wheelR: 0.36, wheels: [1.38, -1.3],
    top: [[2.225, 0.64], [2.1, 0.9], [1.5, 1.03], [1.0, 1.09], [0.32, 1.68], [-1.82, 1.66], [-2.1, 1.38], [-2.225, 0.78]],
    hoodEnd: 1.0, roofStart: 0.32, roofEnd: -1.82, rearGlassEnd: -2.06,
    frontDoor: 0.92, bPillar: -0.15, rearDoorEnd: -1.05, bumperF: 1.95, bumperR: -2.0,
  },
  picape: {
    L: 5.2, W: 0.93, sill: 0.46, belt: 1.1, wheelR: 0.38, wheels: [1.72, -1.6],
    top: [[2.6, 0.7], [2.46, 0.96], [1.8, 1.08], [1.3, 1.12], [0.62, 1.72], [-0.52, 1.72], [-0.6, 1.18], [-0.66, 1.13], [-2.52, 1.12], [-2.6, 0.84]],
    hoodEnd: 1.3, roofStart: 0.62, roofEnd: -0.52, rearGlassEnd: -0.6, cabBack: -0.64,
    frontDoor: 1.22, bPillar: 0.22, rearDoorEnd: -0.5, bumperF: 2.32, bumperR: -2.36,
  },
};

const smooth = (t: number) => t * t * (3 - 2 * t);

export function topAt(spec: Spec, x: number) {
  const k = spec.top;
  if (x >= k[0][0]) return k[0][1];
  for (let i = 0; i < k.length - 1; i++) {
    const [x0, y0] = k[i],
      [x1, y1] = k[i + 1];
    if (x <= x0 && x >= x1) return y0 + (y1 - y0) * smooth((x0 - x) / (x0 - x1));
  }
  return k[k.length - 1][1];
}

function bottomAt(spec: Spec, x: number) {
  let yb = spec.sill;
  const ar = spec.wheelR + 0.075;
  for (const xw of spec.wheels) {
    const dx = x - xw;
    if (Math.abs(dx) < ar) yb = Math.max(yb, spec.wheelR + Math.sqrt(ar * ar - dx * dx) * 0.96);
  }
  return yb;
}

// subdivisões de cada trecho da seção (metade de um lado)
// A-B fundo | B-C | C-D | D-E | E-F ombro | F-G coluna/vidro | G-H | H-I teto
const SEG = [3, 2, 4, 4, 2, 5, 2, 4];
const SEG_START = SEG.reduce<number[]>((acc, n, i) => (acc.push(i ? acc[i - 1] + SEG[i - 1] : 0), acc), []);
const NV = SEG.reduce((a, b) => a + b, 0) + 1; // pontos por lado

function sectionAt(spec: Spec, x: number) {
  const half = spec.L / 2;
  const ytop0 = topAt(spec, x);
  const yb = Math.min(bottomAt(spec, x), ytop0 - 0.12);
  const belt = Math.min(spec.belt, ytop0);
  const h = ytop0 - belt;
  const g = Math.min(1, Math.max(0, (h - 0.02) / 0.13));
  const W = spec.W;
  const tumble = 0.3;

  const A: [number, number] = [0, yb];
  const B: [number, number] = [W * 0.86, yb];
  const C: [number, number] = [W * 0.97, yb + 0.07];
  const D: [number, number] = [W, yb + 0.38 * (belt - yb)];
  const E: [number, number] = [W * 0.985, belt - 0.035];
  const F: [number, number] = [W * 0.95, belt];
  // com estufa (vidros) x sem estufa (capô/porta-malas)
  const Gg: [number, number] = [W * 0.95 - tumble * h, ytop0 - 0.05];
  const Hg: [number, number] = [W * 0.95 - tumble * h - 0.1, ytop0 + 0.005];
  const Gn: [number, number] = [W * 0.86, ytop0 + 0.012];
  const Hn: [number, number] = [W * 0.62, ytop0 + 0.022];
  const G: [number, number] = [Gn[0] + (Gg[0] - Gn[0]) * g, Gn[1] + (Gg[1] - Gn[1]) * g];
  const H: [number, number] = [Hn[0] + (Hg[0] - Hn[0]) * g, Hn[1] + (Hg[1] - Hn[1]) * g];
  const I: [number, number] = [0, ytop0 + 0.03 - 0.008 * g];
  const pts = [A, B, C, D, E, F, G, H, I];

  // arredondamento das pontas (frente e traseira)
  const re = 0.24;
  const ax = Math.abs(x);
  let sw = 1,
    sh = 1;
  if (ax > half - re) {
    const t = Math.min(1, (ax - (half - re)) / re);
    const s = Math.sqrt(Math.max(0, 1 - t * t));
    sw = 0.08 + 0.92 * s;
    sh = 0.55 + 0.45 * s;
  }
  const yc = (yb + ytop0) / 2;

  const out: [number, number][] = [];
  for (let sIdx = 0; sIdx < SEG.length; sIdx++) {
    const [z0, y0] = pts[sIdx],
      [z1, y1] = pts[sIdx + 1];
    const n = SEG[sIdx];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push([z0 + (z1 - z0) * t, y0 + (y1 - y0) * t]);
    }
  }
  out.push(I);
  return { pts: out.map(([z, y]) => [z * sw, yc + (y - yc) * sh] as [number, number]), h, ytop: ytop0, yb };
}

export type CarBuild = {
  geometry: THREE.BufferGeometry;
  spec: Spec;
  parts: Map<PartId, { center: THREE.Vector3; normal: THREE.Vector3 }>;
  wheels: THREE.Vector3[];
  seams: number[];
  lights: { front: THREE.Vector3[]; rear: THREE.Vector3[]; halfW: number; rearHalfW: number };
  /** Modelo importado: rodas, vidros, faróis etc. (no procedural, fica vazio) */
  extras?: THREE.Object3D;
};

const PART_LIST: PartId[] = [
  "parachoque_diant", "capo", "paralama_de", "paralama_dd", "porta_de", "porta_dd",
  "porta_te", "porta_td", "lateral_te", "lateral_td", "teto", "traseira", "parachoque_tras",
];

/** Centro (projetado na superfície) e normal média de cada peça, a partir do atributo aPart. */
export function computeParts(geometry: THREE.BufferGeometry) {
  const aPart = (geometry.getAttribute("aPart") as THREE.BufferAttribute).array;
  const pos = geometry.getAttribute("position") as THREE.BufferAttribute;
  const nor = geometry.getAttribute("normal") as THREE.BufferAttribute;
  const acc = new Map<number, { c: THREE.Vector3; n: THREE.Vector3; count: number }>();
  for (let v = 0; v < pos.count; v++) {
    const p = aPart[v];
    if (!p) continue;
    const e = acc.get(p) ?? { c: new THREE.Vector3(), n: new THREE.Vector3(), count: 0 };
    e.c.x += pos.getX(v);
    e.c.y += pos.getY(v);
    e.c.z += pos.getZ(v);
    e.n.x += nor.getX(v);
    e.n.y += nor.getY(v);
    e.n.z += nor.getZ(v);
    e.count++;
    acc.set(p, e);
  }
  const parts = new Map<PartId, { center: THREE.Vector3; normal: THREE.Vector3 }>();
  const tmp = new THREE.Vector3();
  for (const id of PART_LIST) {
    const idx = partIndex(id);
    const e = acc.get(idx);
    if (!e) continue;
    const center = e.c.divideScalar(e.count);
    const normal = e.n.normalize();
    // projeta o centro para a superfície: o vértice da peça mais à frente na direção da normal
    let best = -Infinity;
    const out = new THREE.Vector3();
    for (let v = 0; v < pos.count; v++) {
      if (aPart[v] !== idx) continue;
      tmp.set(pos.getX(v), pos.getY(v), pos.getZ(v));
      const score = tmp.clone().sub(center).dot(normal) - tmp.distanceTo(center) * 0.9;
      if (score > best) {
        best = score;
        out.copy(tmp);
      }
    }
    parts.set(id, { center: out, normal });
  }
  return parts;
}

export function buildCar(body: BodyType): CarBuild {
  const spec = SPECS[body];
  const half = spec.L / 2;
  const NX = 120;
  const xs: number[] = [];
  for (let i = 0; i <= NX; i++) {
    const t = i / NX;
    xs.push(half - spec.L * (0.5 - 0.5 * Math.cos(Math.PI * t))); // mais denso nas pontas
  }

  // grade: para cada x, lado direito (z+) do fundo ao teto e depois esquerdo (z-) do teto ao fundo
  const ring = NV * 2 - 1;
  const positions = new Float32Array((NX + 1) * ring * 3);
  const sections = xs.map((x) => sectionAt(spec, x));
  xs.forEach((x, i) => {
    const sec = sections[i];
    for (let j = 0; j < ring; j++) {
      const k = j < NV ? j : ring - 1 - j; // espelho
      const sign = j < NV ? 1 : -1;
      const [z, y] = sec.pts[k];
      const o = (i * ring + j) * 3;
      positions[o] = x;
      positions[o + 1] = y;
      positions[o + 2] = z * sign;
    }
  });

  const index: number[] = [];
  const faceInfo: { part: number; mat: number }[] = [];
  const zone = (x: number, side: "e" | "d"): PartId => {
    if (x > spec.bumperF) return "parachoque_diant";
    if (x > spec.frontDoor) return side === "e" ? "paralama_de" : "paralama_dd";
    if (x > spec.bPillar) return side === "e" ? "porta_de" : "porta_dd";
    if (x > spec.rearDoorEnd) return side === "e" ? "porta_te" : "porta_td";
    if (x > spec.bumperR) return side === "e" ? "lateral_te" : "lateral_td";
    return "parachoque_tras";
  };
  const topZone = (x: number): { part: PartId | null; mat: number } => {
    if (x > spec.bumperF) return { part: "parachoque_diant", mat: 0 };
    if (x > spec.hoodEnd) return { part: "capo", mat: 0 };
    if (x > spec.roofStart) return { part: null, mat: 1 }; // para-brisa
    if (x > spec.roofEnd) return { part: "teto", mat: 0 };
    if (x > spec.rearGlassEnd) return { part: null, mat: 1 }; // vidro traseiro
    if (x > spec.bumperR) return { part: "traseira", mat: 0 };
    return { part: "parachoque_tras", mat: 0 };
  };

  for (let i = 0; i < NX; i++) {
    const xc = (xs[i] + xs[i + 1]) / 2;
    const h = (sections[i].h + sections[i + 1].h) / 2;
    for (let j = 0; j < ring - 1; j++) {
      const k = j < NV - 1 ? j : ring - 2 - j; // índice do trecho no lado
      const side: "e" | "d" = j < NV - 1 ? "d" : "e";
      let seg = 0;
      for (let s = SEG.length - 1; s >= 0; s--)
        if (k >= SEG_START[s]) {
          seg = s;
          break;
        }

      let part: PartId | null = null;
      let mat = 0;
      if (seg === 0) mat = 2; // assoalho
      else if (seg <= 4) {
        part = zone(xc, side);
        // soleira e saia em plástico preto
        if (seg === 1) mat = 2;
      } else if (seg <= 6) {
        // estufa: coluna ou vidro lateral. Sem estufa: borda do capô/porta-malas
        if (h > 0.12) {
          const glassRange = xc < spec.hoodEnd - 0.06 && xc > spec.rearGlassEnd + 0.12;
          const pillarB = Math.abs(xc - spec.bPillar) < 0.05;
          const lowerEdge = seg === 5 && k - SEG_START[5] === 0;
          const cabin = spec.cabBack === undefined || xc > spec.cabBack;
          if (glassRange && !pillarB && !lowerEdge && cabin) mat = 1;
          else part = "teto";
        } else if (xc > spec.bumperF) part = "parachoque_diant";
        else if (xc < spec.bumperR) part = "parachoque_tras";
        else part = xc > 0 ? "capo" : "traseira";
      } else {
        const tz = topZone(xc);
        part = tz.part;
        mat = tz.mat;
        if (spec.cabBack !== undefined && xc < spec.cabBack && xc > spec.bumperR) {
          part = "traseira";
          mat = 0;
        }
      }

      const a = i * ring + j,
        b = (i + 1) * ring + j,
        c = (i + 1) * ring + j + 1,
        d = i * ring + j + 1;
      index.push(a, d, b, b, d, c);
      const info = { part: part ? partIndex(part) : 0, mat };
      faceInfo.push(info, info);
    }
  }

  const indexed = new THREE.BufferGeometry();
  indexed.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  indexed.setIndex(index);
  indexed.computeVertexNormals();
  // a costura do espelho na linha central já compartilha vértices: normais suaves
  const geometry = indexed.toNonIndexed();
  const triCount = geometry.attributes.position.count / 3;
  const aPart = new Float32Array(triCount * 3);
  const aMat = new Float32Array(triCount * 3);
  for (let t = 0; t < triCount; t++) {
    const f = faceInfo[t];
    for (let v = 0; v < 3; v++) {
      aPart[t * 3 + v] = f.part;
      aMat[t * 3 + v] = f.mat;
    }
  }
  geometry.setAttribute("aPart", new THREE.BufferAttribute(aPart, 1));
  geometry.setAttribute("aMat", new THREE.BufferAttribute(aMat, 1));
  geometry.computeBoundingSphere();
  indexed.dispose();

  const parts = computeParts(geometry);

  const wz = spec.W - 0.13;
  const wheels = spec.wheels.flatMap((x) => [new THREE.Vector3(x, spec.wheelR, wz), new THREE.Vector3(x, spec.wheelR, -wz)]);

  const fx = half - 0.07;
  const fsec = sectionAt(spec, fx);
  const fy = topAt(spec, fx) - 0.1;
  const rx = -half + 0.07;
  const rsec = sectionAt(spec, rx);
  const ry = topAt(spec, rx) - 0.12;
  const halfW = Math.max(...fsec.pts.map((p) => p[0]));
  const rearHalfW = Math.max(...rsec.pts.map((p) => p[0]));

  return {
    geometry,
    spec,
    parts,
    wheels,
    seams: [spec.frontDoor, spec.bPillar, spec.rearDoorEnd, spec.bumperF, spec.bumperR, spec.cabBack ?? 99],
    lights: {
      front: [new THREE.Vector3(fx, fy, halfW * 0.62), new THREE.Vector3(fx, fy, -halfW * 0.62)],
      rear: [new THREE.Vector3(rx, ry, rearHalfW * 0.66), new THREE.Vector3(rx, ry, -rearHalfW * 0.66)],
      halfW,
      rearHalfW,
    },
  };
}
