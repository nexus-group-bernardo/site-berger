"use client";
/* eslint-disable react-hooks/immutability -- R3F: objetos do three.js (material, cores, uniforms, luzes) são mutados por quadro em useFrame, que é o padrão da biblioteca. */

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { CameraControls, CameraControlsImpl, ContactShadows, Environment, Lightformer, useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { buildCar, type CarBuild } from "./carGeometry";
import { CAR_MODELS, DRACO_PATH, buildFromModel } from "./carModels";
import { BodyType, Damage, DamageType, MAX_DAMAGES, PART_IDS, PartId, damageInfo, partIndex } from "./damageData";

export type Ambient = "cabine" | "patio" | "noite";

const AMBIENTS: Record<Ambient, { bg: string; env: number; key: string; keyI: number; rim: string; rimI: number; ring: string; floor: string }> = {
  cabine: { bg: "#0b0c0e", env: 1.25, key: "#ffffff", keyI: 1.1, rim: "#f4d01c", rimI: 0.0, ring: "#f4d01c", floor: "#0c0d0f" },
  patio: { bg: "#2b2e33", env: 1.6, key: "#ffe6c4", keyI: 2.2, rim: "#9fc4ff", rimI: 0.4, ring: "#fff3c4", floor: "#2a2d31" },
  noite: { bg: "#05070d", env: 0.6, key: "#9ab4ff", keyI: 0.7, rim: "#f4d01c", rimI: 2.2, ring: "#f4d01c", floor: "#0a0c12" },
};

const TYPE_ID: Record<DamageType, number> = { amassado: 1, arranhao: 2, sem_brilho: 3, trinca: 4 };

export type Car3DProps = {
  body: BodyType;
  damages: Damage[];
  paint: string;
  ambient: Ambient;
  focus: PartId | null;
  focusNonce: number;
  activeType: DamageType;
  rotateNonce: { dir: number; n: number };
  zoomNonce: { dir: number; n: number };
  onPart: (part: PartId, point: [number, number, number]) => void;
  onHover: (part: PartId | null) => void;
};

function useCarMaterial() {
  return useMemo(() => {
    const uniforms = {
      uDmg: { value: Array.from({ length: MAX_DAMAGES }, () => new THREE.Vector4()) },
      uDmgN: { value: 0 },
      uHover: { value: 0 },
      uSel: { value: 0 },
      uTime: { value: 0 },
      uSeams: { value: [0, 0, 0, 0, 0, 0] },
      uHalfW: { value: 0.9 },
      uSill: { value: 0.3 },
      uBelt: { value: 0.9 },
    };
    const mat = new THREE.MeshPhysicalMaterial({
      color: "#111215",
      metalness: 0.5,
      roughness: 0.24,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
    });
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
attribute float aPart;
attribute float aMat;
varying float vPart;
varying float vMat;
varying vec3 vLocal;
uniform vec4 uDmg[${MAX_DAMAGES}];
uniform int uDmgN;`,
        )
        .replace(
          "#include <beginnormal_vertex>",
          `#include <beginnormal_vertex>
vec3 dentOffset = vec3(0.0);
for (int i = 0; i < ${MAX_DAMAGES}; i++) {
  if (i >= uDmgN) break;
  vec4 d = uDmg[i];
  if (d.w > 0.5 && d.w < 1.5 && aMat < 0.5) {
    vec3 dv = position - d.xyz;
    float r2 = 0.028;
    float g = -0.075 * exp(-dot(dv, dv) / r2);
    dentOffset += objectNormal * g;
    vec3 grad = g * (-2.0 * dv / r2);
    objectNormal = normalize(objectNormal - (grad - dot(grad, objectNormal) * objectNormal) * 1.4);
  }
}`,
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
transformed += dentOffset;
vLocal = position;
vPart = aPart;
vMat = aMat;`,
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
varying float vPart;
varying float vMat;
varying vec3 vLocal;
uniform vec4 uDmg[${MAX_DAMAGES}];
uniform int uDmgN;
uniform float uHover;
uniform float uSel;
uniform float uTime;
uniform float uSeams[6];
uniform float uHalfW;
uniform float uSill;
uniform float uBelt;
float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float n3(vec3 p){
  vec3 i = floor(p); vec3 f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z);
}
float dmgRough = 0.0;
float dmgCoat = 1.0;`,
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
if (vMat > 1.5) { diffuseColor.rgb = vec3(0.025); dmgCoat = 0.0; dmgRough = 0.5; }
else if (vMat > 0.5) { diffuseColor.rgb = vec3(0.012, 0.016, 0.022); dmgRough = -1.0; }
else {
  // frestas entre peças
  float seam = 0.0;
  bool sideZone = abs(vLocal.z) > uHalfW * 0.6 && vLocal.y > uSill + 0.05 && vLocal.y < uBelt + 0.01;
  for (int i = 0; i < 6; i++) {
    float d = abs(vLocal.x - uSeams[i]);
    seam = max(seam, 1.0 - smoothstep(0.003, 0.009, d));
  }
  if (sideZone) diffuseColor.rgb *= 1.0 - seam * 0.85;
  for (int i = 0; i < ${MAX_DAMAGES}; i++) {
    if (i >= uDmgN) break;
    vec4 d = uDmg[i];
    vec3 dv = vLocal - d.xyz;
    float dist = length(dv);
    if (d.w > 1.5 && d.w < 2.5) {
      // arranhão: feixe de riscos claros até o primer
      vec3 dir = normalize(vec3(1.0, 0.28, 0.12));
      float along = dot(dv, dir);
      float across = dot(dv, normalize(cross(dir, vec3(0.0, 0.3, 1.0))));
      float env = exp(-(along*along/0.03 + across*across/0.0035));
      float lines = smoothstep(0.82, 1.0, sin(across * 420.0 + n3(vLocal*30.0) * 4.0));
      lines *= step(0.35, n3(vec3(along * 18.0, across * 90.0, float(i))));
      float s = lines * env;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.78, 0.76), clamp(s * 1.3, 0.0, 1.0));
      dmgCoat = min(dmgCoat, 1.0 - s);
      dmgRough = max(dmgRough, s * 0.6);
    } else if (d.w > 2.5 && d.w < 3.5) {
      // pintura sem brilho: mancha opaca e oxidada
      float m = smoothstep(0.34, 0.12, dist) * (0.65 + 0.35 * n3(vLocal * 16.0));
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.75 + vec3(0.09), m);
      dmgRough = max(dmgRough, m * 0.6);
      dmgCoat = min(dmgCoat, 1.0 - m * 0.95);
    } else if (d.w > 3.5) {
      // trinca: veios escuros saindo do ponto
      float rad = smoothstep(0.22, 0.02, dist);
      float vein = 1.0 - smoothstep(0.0, 0.03, abs(n3(vLocal * 12.0) - 0.5));
      float vein2 = 1.0 - smoothstep(0.0, 0.025, abs(n3(vLocal * 26.0 + 4.0) - 0.5));
      float c = max(vein, vein2 * 0.7) * rad;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.01), c);
      dmgCoat = min(dmgCoat, 1.0 - c);
    }
  }
}`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
if (dmgRough < 0.0) roughnessFactor = 0.04; else roughnessFactor = clamp(roughnessFactor + dmgRough, 0.0, 1.0);`,
        )
        .replace(
          "#include <metalnessmap_fragment>",
          `#include <metalnessmap_fragment>
if (vMat > 0.5) metalnessFactor = 0.0;`,
        )
        .replace(
          "#include <lights_physical_fragment>",
          `#include <lights_physical_fragment>
material.clearcoat *= dmgCoat;`,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
if (vPart > 0.5) {
  float hov = 1.0 - step(0.5, abs(vPart - uHover));
  float sel = 1.0 - step(0.5, abs(vPart - uSel));
  totalEmissiveRadiance += vec3(0.95, 0.78, 0.08) * (hov * 0.10 + sel * (0.07 + 0.05 * sin(uTime * 4.0)));
}`,
        );
    };
    return { mat, uniforms };
  }, []);
}

function Car({ build, damages, paint, hoverPart, selPart, onPart, onHover }: {
  build: CarBuild;
  damages: Damage[];
  paint: string;
  hoverPart: PartId | null;
  selPart: PartId | null;
  onPart: Car3DProps["onPart"];
  onHover: (p: PartId | null) => void;
}) {
  const { mat, uniforms } = useCarMaterial();
  const meshRef = useRef<THREE.Mesh>(null);
  const target = useMemo(() => new THREE.Color(paint), [paint]);
  const groupRef = useRef<THREE.Group>(null);
  const appear = useRef(0);

  useEffect(() => {
    appear.current = 0;
    const s = build.spec;
    uniforms.uSeams.value = build.seams;
    uniforms.uHalfW.value = s.W;
    uniforms.uSill.value = s.sill;
    uniforms.uBelt.value = s.belt;
  }, [build, uniforms]);

  useEffect(() => {
    const list = uniforms.uDmg.value;
    damages.slice(0, MAX_DAMAGES).forEach((d, i) => {
      const p = d.point ?? build.parts.get(d.part)?.center.toArray() ?? [0, 0, 0];
      list[i].set(p[0], p[1], p[2], TYPE_ID[d.type]);
    });
    uniforms.uDmgN.value = Math.min(MAX_DAMAGES, damages.length);
  }, [damages, build, uniforms]);

  useEffect(() => {
    uniforms.uHover.value = hoverPart ? partIndex(hoverPart) : 0;
    uniforms.uSel.value = selPart ? partIndex(selPart) : 0;
  }, [hoverPart, selPart, uniforms]);

  useFrame((state, dt) => {
    uniforms.uTime.value = state.clock.elapsedTime;
    mat.color.lerp(target, Math.min(1, dt * 5));
    if (groupRef.current && appear.current < 1) {
      appear.current = Math.min(1, appear.current + dt * 2.5);
      const e = 1 - Math.pow(1 - appear.current, 3);
      groupRef.current.scale.set(1, 0.92 + 0.08 * e, 1);
    }
  });

  const partOf = (e: ThreeEvent<PointerEvent | MouseEvent>): PartId | null => {
    const mesh = e.object as THREE.Mesh;
    const attr = mesh.geometry.getAttribute("aPart") as THREE.BufferAttribute;
    if (!e.face) return null;
    const v = Math.round(attr.getX(e.face.a));
    if (v <= 0) return null;
    const part = PART_IDS[v - 1];
    // o lado vem do ponto clicado, não do vértice: peças internas que cruzam o carro
    // (e aparecem pelas frestas) têm vértices dos dois lados
    const z = mesh.worldToLocal(e.point.clone()).z;
    const side = part.at(-1);
    if (!/_[dt][ed]$/.test(part)) return part;
    // face lateral virada para dentro do carro = painel interno visto por uma janela sem vidro
    if (Math.abs(e.face.normal.z) > 0.3 && Math.sign(e.face.normal.z) !== Math.sign(z)) return null;
    if (z > 0.05 && side === "e") return (part.slice(0, -1) + "d") as PartId;
    if (z < -0.05 && side === "d") return (part.slice(0, -1) + "e") as PartId;
    return part;
  };

  const s = build.spec;
  return (
    <group ref={groupRef}>
      <mesh
        ref={meshRef}
        geometry={build.geometry}
        material={mat}
        castShadow
        onPointerMove={(e) => {
          e.stopPropagation();
          onHover(partOf(e));
        }}
        onPointerOut={() => onHover(null)}
        onClick={(e) => {
          e.stopPropagation();
          const p = partOf(e);
          if (!p || !meshRef.current) return;
          const local = meshRef.current.worldToLocal(e.point.clone());
          onPart(p, [local.x, local.y, local.z]);
        }}
      />
      {build.extras && (
        // rodas, vidros, faróis: absorvem o clique (sem isso o raio atravessa o vidro e marca a porta do outro lado)
        <primitive
          object={build.extras}
          onClick={(e: ThreeEvent<MouseEvent>) => e.stopPropagation()}
          onPointerMove={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            onHover(null);
          }}
        />
      )}
      {build.wheels.map((w, i) => (
        <Wheel key={i} position={w} r={s.wheelR} side={w.z > 0 ? 1 : -1} />
      ))}
      {build.lights.front.map((p, i) => (
        <mesh key={`f${i}`} position={p} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[build.lights.halfW * 0.5, 0.06]} />
          <meshBasicMaterial color="#f2f6ff" toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {build.lights.rear.map((p, i) => (
        <mesh key={`r${i}`} position={p} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[build.lights.rearHalfW * 0.55, 0.07]} />
          <meshBasicMaterial color="#ff2b2b" toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {damages.slice(0, MAX_DAMAGES).map((d) => (
        <Marker key={d.id} damage={d} build={build} />
      ))}
    </group>
  );
}

/** Anel de fita no ponto do dano, como a marcação feita na avaliação. */
function Marker({ damage, build }: { damage: Damage; build: CarBuild }) {
  const ref = useRef<THREE.Mesh>(null);
  const t = useRef(0);
  const { pos, quat } = useMemo(() => {
    const part = build.parts.get(damage.part);
    const p = damage.point ? new THREE.Vector3(...damage.point) : part?.center.clone() ?? new THREE.Vector3();
    // normal aproximada: do eixo central do carro para fora, puxada pela normal da peça
    const n = part?.normal.clone() ?? new THREE.Vector3(0, 1, 0);
    const radial = new THREE.Vector3(p.x * 0.15, p.y - 0.7, p.z).normalize();
    n.lerp(radial, 0.5).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    return { pos: p.add(n.clone().multiplyScalar(0.012)), quat: q };
  }, [damage, build]);
  useFrame((_, dt) => {
    if (!ref.current || t.current >= 1) return;
    t.current = Math.min(1, t.current + dt * 3);
    const e = 1 - Math.pow(1 - t.current, 3);
    ref.current.scale.setScalar(0.4 + 0.6 * e);
  });
  return (
    <mesh ref={ref} position={pos} quaternion={quat}>
      <ringGeometry args={[0.1, 0.118, 40]} />
      <meshBasicMaterial color={damageInfo(damage.type).color} toneMapped={false} side={THREE.DoubleSide} transparent opacity={0.95} />
    </mesh>
  );
}

function Wheel({ position, r, side }: { position: THREE.Vector3; r: number; side: number }) {
  return (
    <group position={position} rotation={[Math.PI / 2, 0, 0]}>
      <mesh castShadow>
        <cylinderGeometry args={[r, r, 0.24, 40]} />
        <meshStandardMaterial color="#0c0c0d" roughness={0.85} />
      </mesh>
      <mesh position={[0, side * -0.122, 0]}>
        <cylinderGeometry args={[r * 0.66, r * 0.66, 0.01, 40]} />
        <meshStandardMaterial color="#9aa0a8" metalness={1} roughness={0.25} />
      </mesh>
      {Array.from({ length: 5 }).map((_, i) => (
        <mesh key={i} position={[0, side * -0.13, 0]} rotation={[0, (i / 5) * Math.PI * 2, 0]}>
          <boxGeometry args={[r * 1.2, 0.012, 0.045]} />
          <meshStandardMaterial color="#c9ced4" metalness={1} roughness={0.2} />
        </mesh>
      ))}
      <mesh position={[0, side * -0.136, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.01, 20]} />
        <meshStandardMaterial color="#f4d01c" metalness={0.4} roughness={0.4} />
      </mesh>
    </group>
  );
}

function AmbientRig({ ambient }: { ambient: Ambient }) {
  const { scene } = useThree();
  const key = useRef<THREE.DirectionalLight>(null);
  const rim = useRef<THREE.PointLight>(null);
  const ring = useRef<THREE.MeshBasicMaterial>(null);
  const floor = useRef<THREE.MeshStandardMaterial>(null);
  const bg = useMemo(() => new THREE.Color(AMBIENTS.cabine.bg), []);
  useEffect(() => {
    scene.background = bg;
    // o chão some no fundo: sem borda de disco nem linha de horizonte
    scene.fog = new THREE.Fog(bg, 9, 20);
    scene.fog.color = bg;
    return () => {
      scene.fog = null;
    };
  }, [scene, bg]);
  useFrame((_, dt) => {
    const a = AMBIENTS[ambient];
    const k = Math.min(1, dt * 3);
    bg.lerp(new THREE.Color(a.bg), k);
    scene.environmentIntensity += (a.env - scene.environmentIntensity) * k;
    if (key.current) {
      key.current.color.lerp(new THREE.Color(a.key), k);
      key.current.intensity += (a.keyI - key.current.intensity) * k;
    }
    if (rim.current) {
      rim.current.color.lerp(new THREE.Color(a.rim), k);
      rim.current.intensity += (a.rimI - rim.current.intensity) * k;
    }
    ring.current?.color.lerp(new THREE.Color(a.ring), k);
    floor.current?.color.lerp(new THREE.Color(a.floor), k);
  });
  return (
    <>
      <hemisphereLight args={["#ffffff", "#202226", 0.15]} />
      <directionalLight ref={key} position={[3, 6, 2]} intensity={1.2} />
      <pointLight ref={rim} position={[-3.5, 1.2, -2.5]} intensity={0} distance={10} />
      {/* demarcação da cabine no piso */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]}>
        <ringGeometry args={[3.6, 3.625, 160]} />
        <meshBasicMaterial ref={ring} color="#f4d01c" toneMapped={false} transparent opacity={0.55} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]}>
        <circleGeometry args={[40, 64]} />
        <meshStandardMaterial ref={floor} color="#0c0d0f" roughness={0.85} metalness={0} />
      </mesh>
    </>
  );
}

const FOV = 30;
/** Câmera da vista geral: ângulo fixo, distância mínima para os 8 cantos da caixa caberem com folga. */
function frameCar(build: CarBuild, aspect: number) {
  const g = build.geometry;
  if (!g.boundingBox) g.computeBoundingBox();
  const box = g.boundingBox!;
  const az = THREE.MathUtils.degToRad(36);
  const el = THREE.MathUtils.degToRad(aspect < 1 ? 13 : 11);
  const dir = new THREE.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
  const target = new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y * 0.4, 0);
  const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize().negate();
  const up = new THREE.Vector3().crossVectors(dir, right).negate().normalize();
  const tv = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const th = tv * aspect;
  // folga: no topo fica o letreiro "Marcando", embaixo os botões
  const mH = aspect < 1 ? 0.97 : 0.9;
  const mV = 0.8;
  let d = 0;
  const p = new THREE.Vector3();
  for (const x of [box.min.x, box.max.x])
    for (const y of [box.min.y, box.max.y])
      for (const z of [box.min.z, box.max.z]) {
        p.set(x, y, z).sub(target);
        const along = p.dot(dir);
        d = Math.max(d, Math.abs(p.dot(right)) / (th * mH) + along, Math.abs(p.dot(up)) / (tv * mV) + along);
      }
  return { eye: target.clone().add(dir.multiplyScalar(d)), target };
}

function Rig({ build, focus, focusNonce, rotateNonce, zoomNonce }: {
  build: CarBuild;
  focus: PartId | null;
  focusNonce: number;
  rotateNonce: { dir: number; n: number };
  zoomNonce: { dir: number; n: number };
}) {
  const ref = useRef<CameraControls>(null);
  const aspect = useThree((st) => st.size.width / Math.max(1, st.size.height));
  const coarse = useMemo(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches, []);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    // não sequestrar a rolagem: roda do mouse não dá zoom; no toque, 1 dedo rola a página
    const A = CameraControlsImpl.ACTION;
    c.mouseButtons.wheel = A.NONE;
    c.mouseButtons.right = A.NONE;
    c.mouseButtons.middle = A.NONE;
    c.touches.one = coarse ? A.NONE : A.TOUCH_ROTATE;
    c.touches.two = A.TOUCH_DOLLY_ROTATE;
    c.touches.three = A.NONE;
  }, [coarse]);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const L = build.spec.L;
    if (!focus) {
      // três-quartos de frente, câmera baixa; distância calculada para a caixa do carro caber no quadro
      const { eye, target } = frameCar(build, aspect);
      void c.setLookAt(eye.x, eye.y, eye.z, target.x, target.y, target.z, true);
      return;
    }
    const p = build.parts.get(focus);
    if (!p) return;
    const n = p.normal.clone();
    // peça horizontal (capô, teto): olha de lado/frente, não de cima, para o reflexo mostrar o dano
    const out = new THREE.Vector3(p.center.x, 0, p.center.z * 1.6);
    if (Math.hypot(n.x, n.z) < 0.5 && out.lengthSq() > 1e-4) n.add(out.normalize().multiplyScalar(0.9));
    n.y = THREE.MathUtils.clamp(n.y, 0.25, 0.75);
    n.normalize();
    const eye = p.center.clone().add(n.multiplyScalar(3.1 * (L / 4.45) * (aspect < 1 ? 1.35 : 1)));
    eye.y = Math.max(0.5, eye.y + 0.35);
    void c.setLookAt(eye.x, eye.y, eye.z, p.center.x, p.center.y, p.center.z, true);
  }, [focus, focusNonce, build, aspect]);

  useEffect(() => {
    if (rotateNonce.n) void ref.current?.rotate(rotateNonce.dir * (Math.PI / 4), 0, true);
  }, [rotateNonce]);
  useEffect(() => {
    if (zoomNonce.n) void ref.current?.dolly(zoomNonce.dir * 1.0, true);
  }, [zoomNonce]);

  return (
    <CameraControls
      ref={ref}
      makeDefault
      minDistance={2.2}
      maxDistance={16}
      minPolarAngle={0.25}
      maxPolarAngle={1.45}
      smoothTime={0.35}
      truckSpeed={0}
    />
  );
}

type SceneProps = Car3DProps & { build: CarBuild; hover: PartId | null; setHover: (p: PartId | null) => void };

function Scene({ build, hover, setHover, ...props }: SceneProps) {
  return (
    <>
      <group position={[0, 0, 0]}>
        <Car build={build} damages={props.damages} paint={props.paint} hoverPart={hover} selPart={props.focus} onPart={props.onPart} onHover={setHover} />
      </group>
      <ContactShadows position={[0, 0.002, 0]} opacity={0.85} scale={12} blur={2.2} far={2.5} resolution={1024} frames={1} color="#000000" />
      <Rig build={build} focus={props.focus} focusNonce={props.focusNonce} rotateNonce={props.rotateNonce} zoomNonce={props.zoomNonce} />
    </>
  );
}

/** Carroceria com modelo importado: suspende enquanto o GLB carrega (o procedural fica no lugar). */
function ModelScene(props: SceneProps) {
  const def = CAR_MODELS[props.body]!;
  const gltf = useGLTF(def.url, DRACO_PATH);
  const build = useMemo(() => buildFromModel(props.body, gltf.scene), [props.body, gltf.scene]);
  return <Scene {...props} build={build} />;
}

export default function Car3D(props: Car3DProps) {
  const proc = useMemo(() => buildCar(props.body), [props.body]);
  const [hover, setHover] = useState<PartId | null>(null);
  useEffect(() => () => proc.geometry.dispose(), [proc]);
  useEffect(() => {
    // baixa os modelos assim que o 3D abre, para a troca de carroceria ser imediata
    for (const m of Object.values(CAR_MODELS)) if (m) useGLTF.preload(m.url, DRACO_PATH);
  }, []);

  const setH = (p: PartId | null) => {
    setHover(p);
    props.onHover(p);
  };
  const scene = { ...props, hover, setHover: setH };

  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ fov: FOV, position: [5, 2, 5.5], near: 0.1, far: 60 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      style={{ touchAction: "pan-y", cursor: hover ? "crosshair" : "grab" }}
      aria-hidden
    >
      <AmbientRig ambient={props.ambient} />
      <Environment resolution={512} frames={1}>
        {/* softbox grande em cima e barras de LED da cabine de inspeção */}
        <Lightformer form="rect" intensity={1.2} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[7, 10, 1]} />
        {[-2.6, -0.9, 0.9, 2.6].map((x) => (
          <Lightformer key={x} form="rect" intensity={5} position={[x, 5, 0]} rotation-x={Math.PI / 2} scale={[0.22, 9, 1]} />
        ))}
        {/* faixas nas paredes: desenham as linhas de luz na lateral e nos vidros */}
        <Lightformer form="rect" intensity={2.6} position={[0, 1.4, 7]} scale={[14, 0.35, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[0, 2.6, 7]} scale={[14, 0.15, 1]} />
        <Lightformer form="rect" intensity={2.6} position={[0, 1.4, -7]} rotation-y={Math.PI} scale={[14, 0.35, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[0, 2.6, -7]} rotation-y={Math.PI} scale={[14, 0.15, 1]} />
        <Lightformer form="rect" intensity={2} position={[-7, 1.8, 0]} rotation-y={Math.PI / 2} scale={[10, 0.3, 1]} />
        <Lightformer form="rect" intensity={2} position={[7, 1.8, 0]} rotation-y={-Math.PI / 2} scale={[10, 0.3, 1]} />
        {/* luz de piso, rebate nas saias */}
        <Lightformer form="rect" intensity={0.5} position={[0, -1, 0]} rotation-x={-Math.PI / 2} scale={[10, 10, 1]} />
      </Environment>
      {CAR_MODELS[props.body] ? (
        <Suspense key={props.body} fallback={<Scene {...scene} build={proc} />}>
          <ModelScene {...scene} build={proc} />
        </Suspense>
      ) : (
        <Scene key={props.body} {...scene} build={proc} />
      )}
    </Canvas>
  );
}
