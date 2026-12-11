/**
 * Enquadramento: posiciona o carro no espaço que o texto deixa livre, medido
 * na página. Assim o carro nunca fica atrás das letras, em nenhuma tela.
 */
import * as THREE from "three";
import type { Shot } from "./story";

export const FOV = 26;
/** Mesma condição do CSS (variante `side`): texto ao lado do carro em vez de embaixo. */
export const SIDE = "(min-width: 40rem) and (orientation: landscape)";
const HEADER = 80;
const MAX_DIST = 25;

export type Box = { left: number; top: number; right: number; bottom: number };
export type Pose = { az: number; el: number; dist: number; at: THREE.Vector3; light: number; ox: number; oy: number };

// contorno do carro, em metros
const OUTLINE = [
  [2.42, 0.3, 0.6], [2.42, 0.3, -0.6], [2.2, 0.1, 0.92], [2.2, 0.1, -0.92], [2.2, 0.75, 0.85], [2.2, 0.75, -0.85],
  [1.45, 0, 0.95], [1.45, 0, -0.95], [-1.4, 0, 0.95], [-1.4, 0, -0.95], [-2.35, 0.3, 0.8], [-2.35, 0.3, -0.8], [-2.3, 1.05, 0.7], [-2.3, 1.05, -0.7],
  [0.5, 1.15, 1.02], [0.5, 1.15, -1.02], [0.2, 1.43, 0.5], [0.2, 1.43, -0.5], [-0.9, 1.43, 0.5], [-0.9, 1.43, -0.5],
].map((p) => new THREE.Vector3(...(p as [number, number, number])));

const cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
const tmp = new THREE.Vector3();

/** Limites do carro na tela, em pixels a partir do centro (y para baixo). */
function outline(dist: number, el: number, az: number, at: THREE.Vector3, w: number, h: number): Box {
  cam.aspect = w / h;
  cam.position.setFromSphericalCoords(dist, el, az).add(at);
  cam.lookAt(at);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();
  const b = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  for (const p of OUTLINE) {
    tmp.copy(p).project(cam);
    const x = (tmp.x * w) / 2;
    const y = (-tmp.y * h) / 2;
    b.left = Math.min(b.left, x);
    b.right = Math.max(b.right, x);
    b.top = Math.min(b.top, y);
    b.bottom = Math.max(b.bottom, y);
  }
  return b;
}

function base(shot: Shot) {
  const at = new THREE.Vector3(...shot.at);
  const s = new THREE.Spherical().setFromVector3(new THREE.Vector3(...shot.eye).sub(at));
  return { at, az: s.theta, el: s.phi, radius: s.radius, light: shot.light };
}

/** Carro inteiro dentro da área livre. */
export function contain(shot: Shot, free: Box, w: number, h: number): Pose {
  const { at, az, el, light } = base(shot);
  const fw = Math.max(80, free.right - free.left);
  const fh = Math.max(60, free.bottom - free.top);
  let dist = 6;
  let b = outline(dist, el, az, at, w, h);
  while (dist < MAX_DIST && (b.right - b.left > fw || b.bottom - b.top > fh)) {
    dist *= 1.02;
    b = outline(dist, el, az, at, w, h);
  }
  return {
    az, el, dist, at, light,
    ox: -((free.left + free.right) / 2 - (b.left + b.right) / 2 - w / 2) / w,
    oy: -((free.top + free.bottom) / 2 - (b.top + b.bottom) / 2 - h / 2) / h,
  };
}

/** Aproxima da peça. `text` é a caixa do texto; `side` diz se ele fica ao lado ou embaixo. */
export function focus(shot: Shot, text: Box, side: boolean, w: number, h: number): Pose {
  const { at, az, el, radius, light } = base(shot);
  const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const free = side ? w - text.right : w;
  let dist = Math.min(MAX_DIST, Math.max(radius, (shot.wide * h) / (2 * tan * free)));
  if (side) {
    return { az, el, dist, at, light, ox: -((text.right + w) / 2 - w / 2) / w, oy: -HEADER / 4 / h };
  }
  // as rodas terminam logo acima do texto; se a peça subir demais, afasta
  const floor = text.top - 14;
  let y = floor - outline(dist, el, az, at, w, h).bottom;
  while (dist < MAX_DIST && y < HEADER + (floor - HEADER) * 0.42) {
    dist *= 1.02;
    y = floor - outline(dist, el, az, at, w, h).bottom;
  }
  return { az, el, dist, at, light, ox: 0, oy: -(y - h / 2) / h };
}

/** Caixa de um elemento dentro de um ancestral posicionado; ignora rolagem e animações. */
export function boxIn(el: HTMLElement, root: HTMLElement): Box {
  let left = 0;
  let top = 0;
  for (let n: HTMLElement | null = el; n && n !== root; n = n.offsetParent as HTMLElement | null) {
    left += n.offsetLeft;
    top += n.offsetTop;
  }
  return { left, top, right: left + el.offsetWidth, bottom: top + el.offsetHeight };
}
