"use client";
/* eslint-disable react-hooks/immutability -- R3F: objetos do three.js (material, cores, uniforms, luzes) são mutados por quadro em useFrame, que é o padrão da biblioteca. */

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { CarBuild } from "./carGeometry";
import { Damage, DamageType, MAX_DAMAGES, PART_IDS, PartId, partIndex } from "./damageData";

const TYPE_ID: Record<DamageType, number> = { amassado: 1, arranhao: 2, sem_brilho: 3, trinca: 4 };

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

export function Car({ build, damages, paint, hoverPart, selPart, onPart, onHover }: {
  build: CarBuild;
  damages: Damage[];
  paint: string;
  hoverPart: PartId | null;
  selPart: PartId | null;
  onPart: (part: PartId, point: [number, number, number]) => void;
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
    </group>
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
