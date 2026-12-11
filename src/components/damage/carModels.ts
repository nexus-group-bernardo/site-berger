/**
 * Modelos 3D importados (GLB com Draco) para tipos de carroceria que têm um.
 * Os demais continuam com o carro procedural de carGeometry.ts.
 *
 * Convenção dos arquivos (feita no Blender antes de exportar):
 *   x = frente, y = cima, z = lado direito; chão em y = 0; emblemas removidos.
 * A pintura é a malha com material "Car Paint"; ela recebe aPart/aMat e o
 * shader de dano. O resto vira "extras" com materiais definidos aqui.
 * Origem e licença de cada arquivo: PENDENCIAS.md. Preparo: scripts/blender/.
 */
import * as THREE from "three";
import { SPECS, computeParts, type CarBuild } from "./carGeometry";
import { BodyType, PartId, partIndex } from "./damageData";

type ModelDef = {
  url: string;
  L: number;
  W: number;
  /** peça da lataria a partir da posição do vértice (x frente, y cima, z direita) */
  classify: (x: number, y: number, z: number) => PartId;
};

export const CAR_MODELS: Partial<Record<BodyType, ModelDef>> = {
  suv: {
    url: "/models/suv.glb",
    L: 5.0,
    W: 1.11,
    // limites medidos nas peças separadas da malha (capô, portas, para-lamas...)
    classify(x, y, z) {
      const side = z < 0 ? "e" : "d";
      const az = Math.abs(z);
      if (x > 1.85 && y < 0.82) return "parachoque_diant";
      if (x < -1.81 && y < 0.67) return "parachoque_tras";
      if (x < -2.05 || (x < -1.81 && y < 1.02)) return "traseira";
      if (x > 1.0 && y > 0.91 && az < 0.8) return "capo";
      if (x > 0.9 && az > 0.68 && y < 1.2) return side === "e" ? "paralama_de" : "paralama_dd";
      if (x > -0.17 && az > 0.76 && y < 1.21) return side === "e" ? "porta_de" : "porta_dd";
      if (x > -1.33 && az > 0.76 && y < 1.24) return side === "e" ? "porta_te" : "porta_td";
      if (x <= -1.33 && az > 0.74 && y < 1.15) return side === "e" ? "lateral_te" : "lateral_td";
      return "teto";
    },
  },
};

// coupé de 2 portas: atrás da porta já é a lateral traseira (não há porta traseira)
CAR_MODELS.sedan = {
  url: "/models/sedan.glb",
  L: 4.71,
  W: 1.03,
  classify(x, y, z) {
    const side = z < 0 ? "e" : "d";
    const az = Math.abs(z);
    if (x > 1.95 && y < 0.66) return "parachoque_diant";
    if (x < -1.62 && y < 0.78) return "parachoque_tras";
    if (x < -1.7 && y < 1.08) return "traseira";
    if (x > 0.76 && y > 0.64 && az < 0.84) return "capo";
    if (x > 0.86 && az > 0.6) return side === "e" ? "paralama_de" : "paralama_dd";
    if (x > -0.48 && az > 0.7 && y < 0.98) return side === "e" ? "porta_de" : "porta_dd";
    if (x <= -0.48 && az > 0.6 && y < 0.98) return side === "e" ? "lateral_te" : "lateral_td";
    return "teto";
  },
};

// cabine estendida com meia-porta traseira; a lateral da caçamba é a "lateral traseira"
CAR_MODELS.picape = {
  url: "/models/picape.glb",
  L: 5.32,
  W: 1.07,
  classify(x, y, z) {
    const side = z < 0 ? "e" : "d";
    const az = Math.abs(z);
    if (x > 2.05 && y < 0.95) return "parachoque_diant";
    if (x < -2.3 && y < 0.72 && az < 0.84) return "parachoque_tras";
    if (x < -2.42) return "traseira";
    if (x > 1.25 && y > 0.97 && az < 0.8) return "capo";
    if (x > 1.12 && az > 0.6) return side === "e" ? "paralama_de" : "paralama_dd";
    if (x > 0.05 && az > 0.58 && y < 1.72) return side === "e" ? "porta_de" : "porta_dd";
    if (x > -0.5 && az > 0.58 && y < 1.72) return side === "e" ? "porta_te" : "porta_td";
    if (x <= -0.5 && az > 0.6) return side === "e" ? "lateral_te" : "lateral_td";
    return "teto";
  },
};

export const DRACO_PATH = "/draco/";

let mats: Record<string, THREE.Material> | null = null;
function materials() {
  if (mats) return mats;
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  const phy = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(o);
  const lamp = (c: string, i: number) => new THREE.MeshStandardMaterial({ color: "#000", emissive: c, emissiveIntensity: i, toneMapped: false });
  // vidros com as duas faces: alguns modelos têm a normal invertida, e aí o clique atravessaria o vidro
  const glass = phy({ color: "#0c1117", metalness: 0.2, roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 1.6, side: THREE.DoubleSide });
  const lens = phy({ color: "#ffffff", metalness: 0, roughness: 0.02, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide });
  mats = {
    "Black metal": std({ color: "#0b0c0e", metalness: 0.55, roughness: 0.32 }),
    "Black Matte": std({ color: "#0c0d0f", metalness: 0.1, roughness: 0.75 }),
    "Carbon Fibre": phy({ color: "#141619", metalness: 0.35, roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.1 }),
    "Matte Grey": std({ color: "#1b1d20", metalness: 0.1, roughness: 0.65 }),
    "Black Glass": glass,
    Glass: glass,
    "Glass Darker": glass,
    "Glass for SquareH": lens,
    "Glass Tail": phy({ color: "#5a0a0c", metalness: 0, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
    "Glossy Headlights": std({ color: "#d4d8dd", metalness: 1, roughness: 0.12 }),
    "Glossy Mirror": std({ color: "#e6e9ec", metalness: 1, roughness: 0.03 }),
    HeadLights_Grey: std({ color: "#33363b", metalness: 0.6, roughness: 0.3 }),
    Headlights_Emission: lamp("#f2f6ff", 1.6),
    Square_Headlights_Emissiom: lamp("#f2f6ff", 1.6),
    "Tail lights_Emission": lamp("#ff2424", 1.4),
    "Tail lights_Emission 1": lamp("#ff2424", 1.4),
    "Tail lights_Emission 2": lamp("#ff2424", 1.1),
    "Red metal": std({ color: "#b5121a", metalness: 0.3, roughness: 0.35 }),
    "Rims .001": std({ color: "#a6abb2", metalness: 1, roughness: 0.22 }),
    Turn_Emission: lamp("#ffa21a", 1.2),
    Plate: std({ color: "#d6d8db", metalness: 0, roughness: 0.55 }),
    Tire: std({ color: "#0f0f10", metalness: 0, roughness: 0.92 }),
    "Brake Disk": std({ color: "#5d6066", metalness: 1, roughness: 0.45 }),
  };
  return mats;
}

const cache = new WeakMap<THREE.Object3D, CarBuild>();

/** Monta o CarBuild a partir da cena do GLB (uma vez por cena carregada). */
export function buildFromModel(body: BodyType, scene: THREE.Object3D): CarBuild {
  const hit = cache.get(scene);
  if (hit) return hit;
  const def = CAR_MODELS[body]!;
  scene.updateMatrixWorld(true);
  const extras = new THREE.Group();
  const paintGeos: THREE.BufferGeometry[] = [];
  const M = materials();
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const name = (m.material as THREE.Material).name;
    const geo = m.geometry.clone().applyMatrix4(m.matrixWorld);
    if (name === "Car Paint") {
      paintGeos.push(geo);
      return;
    }
    const mesh = new THREE.Mesh(geo, M[name] ?? M["Black metal"]);
    extras.add(mesh);
  });

  const geometry = paintGeos.length === 1 ? paintGeos[0] : mergeSimple(paintGeos);
  if (!geometry.getAttribute("normal")) geometry.computeVertexNormals();
  const pos = geometry.getAttribute("position") as THREE.BufferAttribute;
  const aPart = new Float32Array(pos.count);
  for (let v = 0; v < pos.count; v++) aPart[v] = partIndex(def.classify(pos.getX(v), pos.getY(v), pos.getZ(v)));
  geometry.setAttribute("aPart", new THREE.BufferAttribute(aPart, 1));
  geometry.setAttribute("aMat", new THREE.BufferAttribute(new Float32Array(pos.count), 1));
  geometry.computeBoundingSphere();

  const build: CarBuild = {
    geometry,
    spec: { ...SPECS[body], L: def.L, W: def.W },
    parts: computeParts(geometry),
    wheels: [],
    seams: [99, 99, 99, 99, 99, 99], // o modelo já tem as frestas de verdade
    lights: { front: [], rear: [], halfW: 0, rearHalfW: 0 },
    extras,
  };
  cache.set(scene, build);
  return build;
}

function mergeSimple(geos: THREE.BufferGeometry[]) {
  const parts = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  const total = parts.reduce((n, g) => n + g.getAttribute("position").count, 0);
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  let o = 0;
  for (const g of parts) {
    pos.set(g.getAttribute("position").array as Float32Array, o * 3);
    nor.set(g.getAttribute("normal").array as Float32Array, o * 3);
    o += g.getAttribute("position").count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  return out;
}
