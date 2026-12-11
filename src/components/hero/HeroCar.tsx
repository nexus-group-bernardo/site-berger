"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Car } from "@/components/damage/Car3D";
import { DRACO_PATH, CAR_MODELS, buildFromModel } from "@/components/damage/carModels";

const MODEL = CAR_MODELS.sedan!.url;
const BG = "#0a0b0d";
// na tela em pé o carro vira mais de frente, para caber inteiro
const yawFor = (aspect: number) => (aspect < 1 ? -0.98 : -0.62);
const none = () => {};

/** Enquadra o carro inteiro na parte de baixo da tela, livre do título. */
function Camera() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const scene = useThree((s) => s.scene);
  const size = useThree((s) => s.size);
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const tall = aspect < 1;
    const d = tall ? THREE.MathUtils.clamp(9.9 / aspect, 11, 23) : Math.max(8.8, 14.6 / aspect);
    camera.position.set(0, d * 0.14, d);
    camera.lookAt(0, 0.62, 0);
    // desloca a imagem sem mudar a perspectiva
    camera.setViewOffset(size.width, size.height, tall ? 0 : -size.width * 0.05, -size.height * (tall ? 0.1 : 0.16), size.width, size.height);
    const fog = scene.fog as THREE.Fog | null;
    if (fog) {
      // eslint-disable-next-line react-hooks/immutability -- objeto do three.js, mutável por definição
      fog.near = d + 2;
      fog.far = d + 13;
    }
    camera.updateProjectionMatrix();
  }, [camera, scene, size]);
  return null;
}

function Stage({ paint, onReady }: { paint: string; onReady: () => void }) {
  const gltf = useGLTF(MODEL, DRACO_PATH);
  const build = useMemo(() => buildFromModel("sedan", gltf.scene), [gltf.scene]);
  const yaw = yawFor(useThree((s) => s.size.width / Math.max(1, s.size.height)));
  const group = useRef<THREE.Group>(null);
  const pointer = useRef(0);
  const frames = useRef(0);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType === "mouse") pointer.current = e.clientX / window.innerWidth - 0.5;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    // o reflexo das luzes corre pela lataria, como num túnel de inspeção
    state.scene.environmentRotation.y = Math.sin(t * 0.35) * 0.55;
    if (group.current) {
      const scroll = Math.min(1.2, window.scrollY / window.innerHeight);
      const to = yaw + Math.sin(t * 0.25) * 0.08 + pointer.current * 0.55 - scroll * 1.1;
      group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, to, 3.5, Math.min(dt, 0.05));
    }
    if (++frames.current === 3) onReady();
  });

  return (
    <group ref={group} rotation-y={yaw}>
      <Car build={build} damages={[]} paint={paint} hoverPart={null} selPart={null} onPart={none} onHover={none} />
      <ContactShadows position={[0, 0.002, 0]} opacity={0.9} scale={12} blur={2.2} far={2.5} resolution={512} frames={1} color="#000000" />
    </group>
  );
}

export function Lights() {
  return (
    <>
      <directionalLight position={[3, 6, 4]} intensity={1.1} />
      <Environment resolution={512} frames={1}>
        <Lightformer form="rect" intensity={1.2} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[7, 10, 1]} />
        {[-2.6, -0.9, 0.9, 2.6].map((x) => (
          <Lightformer key={x} form="rect" intensity={5} position={[x, 5, 0]} rotation-x={Math.PI / 2} scale={[0.22, 9, 1]} />
        ))}
        {[7, -7].map((z) => (
          <group key={z}>
            <Lightformer form="rect" intensity={3} position={[0, 1.4, z]} rotation-y={z < 0 ? Math.PI : 0} scale={[14, 0.35, 1]} />
            <Lightformer form="rect" intensity={1.4} position={[0, 2.6, z]} rotation-y={z < 0 ? Math.PI : 0} scale={[14, 0.15, 1]} />
            <Lightformer form="rect" intensity={2} position={[z, 1.8, 0]} rotation-y={z < 0 ? Math.PI / 2 : -Math.PI / 2} scale={[10, 0.3, 1]} />
          </group>
        ))}
      </Environment>
    </>
  );
}

export function Floor() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]}>
      <circleGeometry args={[40, 64]} />
      <meshStandardMaterial color="#0d0e11" roughness={0.8} />
    </mesh>
  );
}

export default function HeroCar({ paint, active, onReady }: { paint: string; active: boolean; onReady: () => void }) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      camera={{ fov: 26, position: [0, 1.15, 8], near: 0.1, far: 60 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      style={{ touchAction: "pan-y", pointerEvents: "none" }}
      aria-hidden
    >
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 9, 19]} />
      <Camera />
      <Lights />
      <Floor />
      <Suspense fallback={null}>
        <Stage paint={paint} onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
