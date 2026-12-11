"use client";
/* eslint-disable react-hooks/immutability -- R3F: câmera, luzes e uniforms do three.js são mutados por quadro em useFrame. */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, useGLTF } from "@react-three/drei";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import type { ServiceId } from "@/config/site";
import { DRACO_PATH, MODEL_FULL, MODEL_LITE, splitModel } from "./carModel";
import { FOV, SIDE, boxIn, contain, focus, type Pose } from "./framing";
import { createPaint } from "./paintMaterial";
import { HERO, SHOTS, applyRepair } from "./story";
import { STUDIO_BG, StudioLights, StudioRoom } from "./Studio";

const { damp, clamp, lerp, smootherstep } = THREE.MathUtils;

/** Giro pedido pelo usuário (arrastar com o dedo ou o mouse) e posição do mouse. */
export type Control = { drag: number; velocity: number; held: boolean; pointer: number };

type Props = {
  paint: string;
  active: boolean;
  lite: boolean;
  control: RefObject<Control>;
  hero: RefObject<HTMLElement | null>;
  /** elementos dos capítulos na página, na ordem; a rolagem deles conduz a câmera */
  chapters: RefObject<Map<ServiceId, HTMLElement>>;
  order: readonly ServiceId[];
  /** recebe --story (0 na abertura, 1 nos serviços) */
  stage: RefObject<HTMLElement | null>;
  onReady: () => void;
  onFail: () => void;
};

/** Mede o texto da página e calcula um enquadramento para a abertura e um para cada serviço. */
function measure(hero: HTMLElement, chapters: Map<ServiceId, HTMLElement>, order: readonly ServiceId[], w: number, h: number) {
  const side = window.matchMedia(SIDE).matches;
  const part = (root: HTMLElement, name: string) => boxIn(root.querySelector<HTMLElement>(`[data-${name}]`)!, root);
  const intro = part(hero, "intro");
  const controls = part(hero, "controls");
  const low = side && h <= 480; // celular deitado: texto à esquerda, carro à direita
  const free = low
    ? { left: w * 0.47, right: w * 0.97, top: 84, bottom: controls.top - 4 }
    : side
      ? { left: w * 0.14, right: w * 0.94, top: intro.bottom + 12, bottom: controls.bottom - (controls.bottom - controls.top) * 0.35 }
      : { left: w * 0.04, right: w * 0.96, top: intro.bottom + 12, bottom: controls.top - 10 };
  const poses: Pose[] = [contain(side ? HERO.wide : HERO.tall, free, w, h)];
  const cuts = [h];
  for (const id of order) {
    const text = part(chapters.get(id)!.querySelector<HTMLElement>("[data-pin]")!, "text");
    poses.push(focus(SHOTS[id], text, side, w, h));
    cuts.push(side ? text.right : text.top);
  }
  if (side) cuts[0] = cuts[1];
  return { poses, cuts };
}

type SceneProps = Omit<Props, "active" | "onFail"> & { compiled: boolean; onCompiled: () => void };

function Scene({ paint, lite, control, hero, chapters, order, stage, onReady, compiled, onCompiled }: SceneProps) {
  const gltf = useGLTF(lite ? MODEL_LITE : MODEL_FULL, DRACO_PATH);
  const parts = useMemo(() => splitModel(gltf.scene), [gltf.scene]);
  // a cor inicial entra no material; as trocas seguintes passam pela animação
  const first = useRef(paint);
  const coat = useMemo(() => createPaint(first.current), []); // eslint-disable-line react-hooks/refs -- leitura única, na criação
  useEffect(() => () => coat.material.dispose(), [coat]);

  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  const setDpr = useThree((s) => s.setDpr);
  const layout = useRef<ReturnType<typeof measure> | null>(null);
  const now = useRef({ c: 0, t: 0, look: 0, intro: 1, started: false, frames: 0, slow: 0 });

  // mede de novo quando a tela muda ou quando a fonte definitiva entra
  useEffect(() => {
    layout.current = null;
    invalidate();
    let alive = true;
    void document.fonts.ready.then(() => {
      if (!alive) return;
      layout.current = null;
      invalidate();
    });
    return () => {
      alive = false;
    };
  }, [size, invalidate]);

  // compila os shaders em paralelo, sem travar a página, antes do primeiro quadro.
  // O reflexo do piso desenha a cena numa imagem à parte, que usa outra versão de cada shader.
  useEffect(() => {
    let alive = true;
    const done = () => alive && onCompiled();
    const target = new THREE.WebGLRenderTarget(1, 1);
    const screen = gl.compileAsync(scene, camera);
    let mirror: Promise<unknown> = Promise.resolve();
    if (!lite) {
      gl.setRenderTarget(target);
      mirror = gl.compileAsync(scene, camera);
      gl.setRenderTarget(null);
    }
    Promise.all([screen, mirror])
      .then(done, done)
      .finally(() => target.dispose());
    return () => {
      alive = false;
    };
  }, [gl, scene, camera, lite, onCompiled]);
  useEffect(() => {
    if (compiled) invalidate();
  }, [compiled, invalidate]);

  // só desenha quando algo muda: rolagem, mouse, dedo, cor ou tamanho da tela
  useEffect(() => {
    const wake = () => invalidate();
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("pointermove", wake, { passive: true });
    return () => {
      window.removeEventListener("scroll", wake);
      window.removeEventListener("pointermove", wake);
    };
  }, [invalidate]);

  useEffect(() => {
    const u = coat.uniforms;
    if (paint === `#${u.uTo.value.getHexString()}`) return;
    u.uFrom.value.copy(u.uTo.value);
    u.uTo.value.set(paint);
    u.uTint.value = 0;
    invalidate();
  }, [paint, coat, invalidate]);

  useFrame((_, delta) => {
    if (!hero.current || chapters.current.size < order.length) return;
    const { poses, cuts } = (layout.current ??= measure(hero.current, chapters.current, order, size.width, size.height));
    const s = now.current;
    const u = coat.uniforms;
    const dt = Math.min(delta, 0.05);
    const vh = window.innerHeight;

    // onde a página está: c = 0 na abertura, 1..n em cada serviço; t = reparo do serviço atual
    let c = 0;
    let t = 0;
    for (const id of order) {
      const r = chapters.current.get(id)?.getBoundingClientRect();
      if (!r) continue;
      const arrive = clamp(1 - r.top / vh, 0, 1);
      c += arrive;
      // menos o último, cada capítulo tem uma tela a mais: o texto espera parado enquanto some
      const pinned = r.height - vh * (id === order[order.length - 1] ? 1 : 2);
      if (arrive > 0) t = clamp(-r.top / Math.max(1, pinned), 0, 1);
    }
    if (!s.started) Object.assign(s, { started: true, c, t });
    const jump = Math.abs(c - s.c) > 1.5;
    s.c = damp(s.c, c, jump ? 5 : 9, dt);
    const index = Math.ceil(s.c - 0.001) - 1; // serviço para o qual a câmera vai (ou onde está)
    const target = Math.ceil(c - 0.001) - 1;
    s.t = index === target ? damp(s.t, t, 10, dt) : index < target ? 1 : 0;

    // giro do usuário, com inércia, que some ao sair da abertura
    const k = control.current;
    if (!k.held) {
      k.drag += k.velocity * dt;
      k.velocity *= Math.exp(-3 * dt);
    }
    s.look = damp(s.look, k.pointer, 4, dt);
    s.intro = damp(s.intro, 0, 1.6, dt);
    const free = 1 - clamp(s.c, 0, 1);

    const i = clamp(Math.floor(s.c), 0, poses.length - 1);
    const a = poses[i];
    const b = poses[Math.min(i + 1, poses.length - 1)];
    const f = smootherstep(s.c - i, 0, 1);
    const turn = Math.atan2(Math.sin(k.drag), Math.cos(k.drag)); // volta pelo lado mais curto
    const az = lerp(a.az, b.az, f) + (turn - s.look * 0.5 + s.intro * 0.55) * (s.c < 1 ? smootherstep(free, 0, 1) : 0) - s.look * 0.06;
    const el = lerp(a.el, b.el, f);
    // afasta um pouco no meio do caminho, para a viagem respirar
    const dist = lerp(a.dist, b.dist, f) * (1 + 0.12 * Math.sin(Math.PI * f));
    const at = a.at.clone().lerp(b.at, f);
    camera.position.setFromSphericalCoords(dist, el, az).add(at);
    camera.lookAt(at);
    const { width: w, height: h } = size;
    camera.setViewOffset(w, h, lerp(a.ox, b.ox, f) * w, lerp(a.oy, b.oy, f) * h, w, h);
    const fog = scene.fog as THREE.Fog;
    fog.near = dist + 4;
    fog.far = dist + 24;
    // os reflexos correm pela lataria conforme o movimento
    scene.environmentRotation.y = lerp(a.light, b.light, f) + s.look * 0.5 + s.intro * 0.9 + s.t * 0.12;

    const id = index >= 0 ? order[Math.min(index, order.length - 1)] : null;
    applyRepair(u, id, id ? clamp(s.c - index, 0, 1) : 0, s.t);
    if (u.uTint.value < 1) u.uTint.value = Math.min(1, u.uTint.value + dt / 1.1);

    stage.current?.style.setProperty("--story", clamp(s.c, 0, 1).toFixed(3));
    stage.current?.style.setProperty("--cut", `${lerp(cuts[i], cuts[Math.min(i + 1, cuts.length - 1)], f).toFixed(1)}px`);
    if (id) chapters.current.get(id)?.style.setProperty("--t", s.t.toFixed(3));

    if (++s.frames === 3) onReady();
    // aparelho lento: reduz a resolução uma vez
    if (s.frames > 20 && s.slow >= 0) {
      s.slow = delta > 0.034 && delta < 0.2 ? s.slow + 1 : Math.max(0, s.slow - 1);
      if (s.slow > 14) {
        s.slow = -1;
        setDpr(1);
      }
    }
    const moving =
      Math.abs(c - s.c) > 0.0005 ||
      Math.abs(t - s.t) > 0.0005 ||
      Math.abs(k.velocity) > 0.005 ||
      Math.abs(k.pointer - s.look) > 0.002 ||
      s.intro > 0.002 ||
      u.uTint.value < 1 ||
      s.frames < 4;
    if (moving) invalidate();
  });

  return (
    <>
      {parts.paint.map((g) => (
        <mesh key={g.uuid} geometry={g} material={coat.material} />
      ))}
      <primitive object={parts.rest} />
      <ContactShadows position={[0, 0.002, 0]} opacity={0.9} scale={12} blur={2.2} far={2.5} resolution={512} frames={1} color="#000000" />
    </>
  );
}

/** Sem contexto gráfico a página volta para a versão com imagens. */
function ContextGuard({ onFail }: { onFail: () => void }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const el = gl.domElement;
    const lost = () => el.isConnected && onFail();
    el.addEventListener("webglcontextlost", lost);
    return () => el.removeEventListener("webglcontextlost", lost);
  }, [gl, onFail]);
  return null;
}

export default function CarStage({ active, onFail, ...scene }: Props) {
  // até os shaders ficarem prontos o canvas não desenha (o primeiro quadro compilaria tudo de uma vez)
  const [compiled, setCompiled] = useState(false);
  const onCompiled = useCallback(() => setCompiled(true), []);
  return (
    <Canvas
      dpr={[1, scene.lite ? 1.5 : 1.75]}
      frameloop={active && compiled ? "demand" : "never"}
      camera={{ fov: FOV, position: [5, 1.75, 7], near: 0.1, far: 60 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      // em produção não confere erros de shader: a conferência faz a página esperar cada compilação
      onCreated={({ gl }) => void (gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production")}
      style={{ pointerEvents: "none" }}
      aria-hidden
    >
      <color attach="background" args={[STUDIO_BG]} />
      <fog attach="fog" args={[STUDIO_BG, 10, 22]} />
      <ContextGuard onFail={onFail} />
      <StudioLights />
      <StudioRoom lite={scene.lite} />
      <Suspense fallback={null}>
        <Scene {...scene} compiled={compiled} onCompiled={onCompiled} />
      </Suspense>
    </Canvas>
  );
}
