// Prepara a BMW M3 para o site: gira (frente em +x, chão em y = 0, metros), troca os
// materiais pelos nomes usados em src/components/damage/carModels.ts, tira o interior
// (o vidro é escuro), reduz a malha e exporta GLB com Draco. Emblemas, lataria e vidros não são reduzidos.
//
// Precisa de (fora do package.json, só para este preparo):
//   npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer draco3dgltf sharp
// Uso: node scripts/prepara-bmw.mjs <entrada.glb> <saida.glb> [completo|leve]
//   completo: computador (public/models/m3.glb)
//   leve: celular (public/models/m3-leve.glb), a lataria é reduzida levando em conta o reflexo
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, draco, flatten, join, prune, simplifyPrimitive, textureCompress, transformMesh, weld } from "@gltf-transform/functions";
import { MeshoptSimplifier } from "meshoptimizer";
import draco3d from "draco3dgltf";
import sharp from "sharp";

const [src, out, modo = "completo"] = process.argv.slice(2);
const LITE = modo === "leve";
const error = LITE ? 0.0004 : 0.0001;
const SCALE = 0.064;

// "Own ..." mantém o material original (cores e imagem dos emblemas)
const MAP = {
  "Material.001": "Car Paint",
  "Material.021": "Carbon Fibre",
  "Material.026": "Black Glass",
  "Material.018": "Glass for SquareH",
  "Material.022": "Glass Tail",
  "Material.024": "Tail lights_Emission",
  "Material.023": "HeadLights_Grey",
  "Material.027": "Headlights_Emission",
  model_26__0: "Red metal",
  "Material.004": "Black metal",
  "Material.012": "Black metal",
  "Material.014": "Black metal",
  "Material.008": "Black metal",
  "Material.003": "Rims .001",
  "Material.002": "Brake Disk",
  "Material.009": "Red metal",
  "Material.005": "Tire",
  "Material.006": "Black Matte",
  "Material.015": "Black Matte",
  "Material.017": "HeadLights_Grey",
  "Material.020": "Glossy Headlights",
  "Material.016": "Plate",
  "Material.007": "Own roundel",
  "Material.010": "Own white",
  "Material.019": "Own blue",
  "Material.011": "Own M",
};

// vidros e lentes vêm com normais facetadas, que impedem a redução: são recalculadas
const SMOOTH = new Set(["Black Glass", "Glass for SquareH", "Glass Tail"]);

// superfícies onde qualquer redução aparece no reflexo
const KEEP = new Set(["Car Paint", "Carbon Fibre", "Plate", "Black Glass"]);

function smoothNormals(doc, p) {
  const P = p.getAttribute("POSITION").getArray();
  const I = p.getIndices().getArray();
  const N = new Float32Array(P.length);
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3];
    const u = [0, 1, 2].map((k) => P[b + k] - P[a + k]);
    const v = [0, 1, 2].map((k) => P[c + k] - P[a + k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const o of [a, b, c]) for (let k = 0; k < 3; k++) N[o + k] += n[k];
  }
  for (let i = 0; i < N.length; i += 3) {
    const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1;
    for (let k = 0; k < 3; k++) N[i + k] /= l;
  }
  p.setAttribute("NORMAL", doc.createAccessor().setType("VEC3").setArray(N).setBuffer(doc.getRoot().listBuffers()[0]));
}

/** Reduz até `ratio` sem deformar as normais (é nelas que o reflexo aparece). */
function simplifyShiny(doc, p, ratio) {
  const P = p.getAttribute("POSITION").getArray();
  const N = p.getAttribute("NORMAL").getArray();
  const I = new Uint32Array(p.getIndices().getArray());
  const target = Math.floor((I.length * ratio) / 3) * 3;
  const [idx] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, N, 3, [1, 1, 1], null, target, 0.01, ["LockBorder"]);
  // compacta: só os vértices usados
  const map = new Map();
  const pos = [];
  const nor = [];
  const out = idx.map((v) => {
    if (!map.has(v)) {
      map.set(v, map.size);
      pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]);
      nor.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]);
    }
    return map.get(v);
  });
  const buffer = doc.getRoot().listBuffers()[0];
  const acc = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  p.setAttribute("POSITION", acc("VEC3", new Float32Array(pos)));
  p.setAttribute("NORMAL", acc("VEC3", new Float32Array(nor)));
  p.setIndices(acc("SCALAR", out));
}

await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "draco3d.encoder": await draco3d.createEncoderModule(), "draco3d.decoder": await draco3d.createDecoderModule() });
const doc = await io.read(src);
const root = doc.getRoot();
const scene = root.listScenes()[0];
for (const n of scene.listChildren()) {
  const g = doc.createNode("giro").setScale([SCALE, SCALE, SCALE]).setRotation([0, Math.SQRT1_2, 0, Math.SQRT1_2]);
  scene.removeChild(n);
  scene.addChild(g.addChild(n));
}
for (const mesh of root.listMeshes())
  for (const p of mesh.listPrimitives()) {
    const name = MAP[p.getMaterial()?.getName()];
    if (!name) p.dispose();
    else if (name !== "Own roundel") for (const s of p.listSemantics()) if (s !== "POSITION" && (s !== "NORMAL" || SMOOTH.has(name))) p.setAttribute(s, null);
  }
for (const m of root.listMaterials()) if (MAP[m.getName()]) m.setName(MAP[m.getName()]);
// o arquivo repete cada vértice por face com diferenças de arredondamento; arredondar deixa o weld juntar
for (const mesh of root.listMeshes())
  for (const p of mesh.listPrimitives())
    for (const [sem, q] of [["POSITION", 2000], ["NORMAL", 400]]) {
      const a = p.getAttribute(sem);
      if (!a) continue;
      a.setArray(Float32Array.from(a.getArray(), (v) => Math.round(v * q) / q));
    }
await doc.transform(prune(), dedup(), flatten(), join({ keepNamed: false }), weld(), prune());
for (const n of root.listNodes()) {
  if (!n.getMesh()) continue;
  transformMesh(n.getMesh(), n.getMatrix());
  n.setMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
}
let total = 0;
for (const mesh of root.listMeshes())
  for (const p of mesh.listPrimitives()) {
    const name = p.getMaterial().getName();
    const before = p.getIndices().getCount() / 3;
    if (!name.startsWith("Own") && !KEEP.has(name)) simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: 0, error });
    if (SMOOTH.has(name)) smoothNormals(doc, p);
    if (LITE && (name === "Car Paint" || name === "Black Glass")) simplifyShiny(doc, p, name === "Car Paint" ? 0.3 : 0.2);
    const after = p.getIndices().getCount() / 3;
    total += after;
    console.log(name.padEnd(24), before, "->", after);
  }
console.log("triângulos:", total);
await doc.transform(prune(), textureCompress({ encoder: sharp, targetFormat: "webp", resize: [256, 256] }), draco({ quantizePosition: 14, quantizeNormal: 12 }));
await io.write(out, doc);
