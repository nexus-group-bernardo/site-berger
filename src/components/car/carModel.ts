/**
 * BMW M3 importada (GLB com Draco, feita por scripts/prepara-bmw.mjs).
 * x = frente, y = cima, z = lado direito; chão em y = 0; metros.
 * A malha "Car Paint" é a lataria e recebe o shader de paintMaterial.ts;
 * "Own ..." mantém o material do arquivo (emblemas). Licença: PENDENCIAS.md.
 */
import * as THREE from "three";

export const DRACO_PATH = "/draco/";
export const MODEL_FULL = "/models/m3.glb";
export const MODEL_LITE = "/models/m3-leve.glb";

let mats: Record<string, THREE.Material> | null = null;
function materials() {
  if (mats) return mats;
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  const phy = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(o);
  const lamp = (c: string, i: number) => new THREE.MeshStandardMaterial({ color: "#000", emissive: c, emissiveIntensity: i, toneMapped: false });
  const glass = phy({ color: "#0c1117", metalness: 0.2, roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 1.6, side: THREE.DoubleSide });
  const lens = phy({ color: "#ffffff", metalness: 0, roughness: 0.02, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide });
  mats = {
    "Black metal": std({ color: "#0b0c0e", metalness: 0.55, roughness: 0.32 }),
    "Black Matte": std({ color: "#0c0d0f", metalness: 0.1, roughness: 0.75 }),
    "Carbon Fibre": phy({ color: "#141619", metalness: 0.35, roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.1 }),
    "Black Glass": glass,
    "Glass for SquareH": lens,
    "Glass Tail": phy({ color: "#5a0a0c", metalness: 0, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
    "Glossy Headlights": std({ color: "#d4d8dd", metalness: 1, roughness: 0.12 }),
    HeadLights_Grey: std({ color: "#33363b", metalness: 0.6, roughness: 0.3 }),
    Headlights_Emission: lamp("#f2f6ff", 1.6),
    "Tail lights_Emission": lamp("#ff2424", 1.4),
    "Red metal": std({ color: "#b5121a", metalness: 0.3, roughness: 0.35 }),
    "Rims .001": std({ color: "#a6abb2", metalness: 1, roughness: 0.22 }),
    Plate: std({ color: "#d6d8db", metalness: 0, roughness: 0.55 }),
    Tire: std({ color: "#0f0f10", metalness: 0, roughness: 0.92 }),
    "Brake Disk": std({ color: "#5d6066", metalness: 1, roughness: 0.45 }),
  };
  return mats;
}

export type CarParts = { paint: THREE.BufferGeometry[]; rest: THREE.Group };

const cache = new WeakMap<THREE.Object3D, CarParts>();

export function splitModel(scene: THREE.Object3D): CarParts {
  const hit = cache.get(scene);
  if (hit) return hit;
  scene.updateMatrixWorld(true);
  const M = materials();
  const parts: CarParts = { paint: [], rest: new THREE.Group() };
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const name = (m.material as THREE.Material).name;
    const geo = m.geometry.clone().applyMatrix4(m.matrixWorld);
    if (name === "Car Paint") parts.paint.push(geo);
    else parts.rest.add(new THREE.Mesh(geo, name.startsWith("Own ") ? m.material : (M[name] ?? M["Black metal"])));
  });
  cache.set(scene, parts);
  return parts;
}
