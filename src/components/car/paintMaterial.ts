/**
 * Pintura do carro com dano e reparo controlados por uniforms (sem textura).
 * Os amassados são calculados por pixel, então o reflexo fica liso também na
 * versão leve do modelo.
 */
import * as THREE from "three";

export const MAX_MARKS = 10;

/** Tipo de marca na lataria: 1 amassado, 2 arranhão, 3 pintura sem brilho, 4 trinca. */
export type Mark = { type: 1 | 2 | 3 | 4; at: [number, number, number] };

export function createPaint(color: string) {
  const uniforms = {
    uMark: { value: Array.from({ length: MAX_MARKS }, () => new THREE.Vector4()) },
    uK: { value: new Array<number>(MAX_MARKS).fill(0) },
    uN: { value: 0 },
    /** primer cinza em volta das marcas (0 a 1) */
    uPrimer: { value: 0 },
    /** da traseira até este x o reparo já passou */
    uWipe: { value: -9 },
    uWipeGlow: { value: 0 },
    /** troca de cor: a cor nova avança da frente para a traseira */
    uFrom: { value: new THREE.Color(color) },
    uTo: { value: new THREE.Color(color) },
    uTint: { value: 1 },
  };
  const material = new THREE.MeshPhysicalMaterial({ color: "#ffffff", metalness: 0.5, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.02 });
  const marks = `uniform vec4 uMark[${MAX_MARKS}];
uniform float uK[${MAX_MARKS}];
uniform int uN;
varying vec3 vLocal;
varying vec3 vObjN;
// profundidade e inclinação somadas dos amassados no ponto p
vec4 dents(vec3 p) {
  vec4 sum = vec4(0.0);
  for (int i = 0; i < ${MAX_MARKS}; i++) {
    if (i >= uN) break;
    if (uMark[i].w > 1.5) continue;
    vec3 d = p - uMark[i].xyz;
    float g = -0.075 * uK[i] * exp(-dot(d, d) / 0.028);
    sum += vec4(g * (-2.0 * d / 0.028), g);
  }
  return sum;
}`;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${marks}`)
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
vLocal = position;
vObjN = normal;
transformed += normal * dents(position).w;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
${marks}
uniform mat3 normalMatrix;
uniform float uPrimer;
uniform float uWipe;
uniform float uWipeGlow;
uniform vec3 uFrom;
uniform vec3 uTo;
uniform float uTint;
float h31(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float n3(vec3 p) {
  vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fxRough = 0.0;
float fxCoat = 1.0;
float fxMetal = 1.0;
vec3 fxGlow = vec3(0.0);`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
{
  float front = mix(2.7, -2.7, uTint);
  diffuseColor.rgb = mix(uFrom, uTo, smoothstep(front - 0.05, front + 0.05, vLocal.x));
  fxGlow += uTo * 1.5 * exp(-pow((vLocal.x - front) / 0.09, 2.0)) * step(uTint, 0.999);

  float todo = smoothstep(uWipe - 0.02, uWipe + 0.02, vLocal.x);
  float primer = 0.0;
  for (int i = 0; i < ${MAX_MARKS}; i++) {
    if (i >= uN) break;
    vec4 d = uMark[i];
    float k = uK[i] * todo;
    vec3 dv = vLocal - d.xyz;
    float dist = length(dv);
    primer = max(primer, smoothstep(0.36, 0.3, dist + 0.07 * n3(vLocal * 9.0)));
    if (k < 0.001) continue;
    if (d.w > 1.5 && d.w < 2.5) {
      vec3 dir = normalize(vec3(1.0, 0.28, 0.12));
      float along = dot(dv, dir);
      float across = dot(dv, normalize(cross(dir, vec3(0.0, 0.3, 1.0))));
      float env = exp(-(along * along / 0.03 + across * across / 0.0035));
      float lines = smoothstep(0.82, 1.0, sin(across * 420.0 + n3(vLocal * 30.0) * 4.0));
      lines *= step(0.35, n3(vec3(along * 18.0, across * 90.0, float(i))));
      float s = lines * env * k;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.78, 0.76), clamp(s * 1.3, 0.0, 1.0));
      fxCoat = min(fxCoat, 1.0 - s);
      fxRough = max(fxRough, s * 0.6);
    } else if (d.w > 2.5 && d.w < 3.5) {
      float m = smoothstep(0.34, 0.12, dist) * (0.65 + 0.35 * n3(vLocal * 16.0)) * k;
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))), 0.35) * 0.65 + vec3(0.07), m);
      fxRough = max(fxRough, m * 0.6);
      fxCoat = min(fxCoat, 1.0 - m * 0.95);
    } else if (d.w > 3.5) {
      float rad = smoothstep(0.22, 0.02, dist);
      float vein = 1.0 - smoothstep(0.0, 0.03, abs(n3(vLocal * 12.0) - 0.5));
      float vein2 = 1.0 - smoothstep(0.0, 0.025, abs(n3(vLocal * 26.0 + 4.0) - 0.5));
      float c = max(vein, vein2 * 0.7) * rad * k;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.01), c);
      fxCoat = min(fxCoat, 1.0 - c);
    }
  }
  primer *= uPrimer * todo;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3), primer);
  fxRough = max(fxRough, primer * 0.6);
  fxCoat = min(fxCoat, 1.0 - primer);
  fxMetal = 1.0 - primer;
  fxGlow += vec3(1.0, 0.95, 0.8) * 1.6 * uWipeGlow * exp(-pow((vLocal.x - uWipe) / 0.022, 2.0));
}`,
      )
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + fxRough, 0.0, 1.0);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor *= fxMetal;")
      .replace(
        "#include <normal_fragment_begin>",
        `#include <normal_fragment_begin>
if (uN > 0) {
  vec3 g = dents(vLocal).xyz;
  if (dot(g, g) > 1e-8) {
    vec3 on = normalize(vObjN);
    normal = normalize(normalMatrix * normalize(on - (g - dot(g, on) * on) * 1.4));
    nonPerturbedNormal = normal;
  }
}`,
      )
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.clearcoat *= fxCoat;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += fxGlow;");
  };
  return { material, uniforms };
}
export type Paint = ReturnType<typeof createPaint>;
