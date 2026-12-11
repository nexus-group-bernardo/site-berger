"use client";
/* eslint-disable react-hooks/immutability -- scene.environment do three.js é definido aqui, uma vez, na montagem. */
/**
 * Garagem de detalhamento escura em volta do carro: teto preto com molduras
 * sextavadas de LED e grupos de colmeia, paredes grafite com faixas de LED
 * (detalhes no amarelo da marca) e piso de placas quadriculadas com brilho.
 * A mesma sala vira o mapa de reflexos da pintura.
 */
import { MeshReflectorMaterial } from "@react-three/drei";
import { createPortal, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";

export const STUDIO_BG = "#0a0b0d";
const HALF_X = 7.5;
const HALF_Z = 6.5;
const HEIGHT = 2.85;
const SIGNAL = "#facc0e";
/** O piso passa muito das paredes: no celular a câmera da abertura fica fora da sala. */
const FLOOR_SIZE = 60;

/** Centros de uma colmeia de sextavados de raio r. */
function honeycomb(cols: number, rows: number, r: number) {
  const out: [number, number][] = [];
  const w = Math.sqrt(3) * r;
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) out.push([(i - (cols - 1) / 2) * w + (j % 2 ? w / 2 : 0), (j - (rows - 1) / 2) * r * 1.5]);
  return out;
}

/** Luz de LED. Só a face da frente: vista de fora da sala, a parede e os LEDs dela somem juntos. */
function useGlow(glow: number, color = "#ffffff") {
  return useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(glow), toneMapped: false }), [glow, color]);
}

/** Luminárias do teto: molduras grandes e dois grupos de colmeia pequena. */
function Ceiling({ glow }: { glow: number }) {
  const big = useMemo(() => new THREE.RingGeometry(1.3, 1.37, 6, 1).rotateX(Math.PI / 2).rotateY(Math.PI / 6), []);
  const small = useMemo(() => new THREE.RingGeometry(0.25, 0.28, 6, 1).rotateX(Math.PI / 2).rotateY(Math.PI / 6), []);
  const light = useGlow(glow);
  return (
    <group position-y={HEIGHT - 0.02}>
      {[
        [-3.9, -3],
        [0, -3.4],
        [3.9, -3],
        [-2.2, 0.6],
        [2.2, 0.4],
        [-5.4, 3.4],
        [5.4, 3.5],
      ].map(([x, z]) => (
        <mesh key={`b${x}`} geometry={big} material={light} position={[x, 0, z]} />
      ))}
      {[
        [0, 3.7],
        [-5.4, -0.4],
        [5.6, -0.2],
      ].map(([cx, cz]) =>
        honeycomb(5, 4, 0.28).map(([x, z]) => <mesh key={`s${cx}:${x}:${z}`} geometry={small} material={light} position={[cx + x, 0, cz + z]} />),
      )}
    </group>
  );
}

/** Parede grafite com rodapé, faixa de LED no alto e faixas verticais. */
function Wall({ width, position, rotation, glow }: { width: number; position: [number, number, number]; rotation: number; glow: number }) {
  const white = useGlow(glow);
  const accent = useGlow(glow * 0.8, SIGNAL);
  const posts = Math.floor(width / 2.5);
  return (
    <group position={position} rotation-y={rotation}>
      <mesh position-y={HEIGHT / 2}>
        <planeGeometry args={[width, HEIGHT]} />
        <meshStandardMaterial color="#2b2f36" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.15, 0.005]}>
        <planeGeometry args={[width, 0.3]} />
        <meshStandardMaterial color="#0c0d10" roughness={0.5} />
      </mesh>
      <mesh position={[0, HEIGHT - 0.35, 0.006]} material={white}>
        <planeGeometry args={[width, 0.035]} />
      </mesh>
      {Array.from({ length: posts }, (_, i) => (
        <mesh key={i} position={[(i - (posts - 1) / 2) * 2.5, 1.3, 0.006]} material={i % 2 ? white : accent}>
          <planeGeometry args={[0.05, 1.8]} />
        </mesh>
      ))}
    </group>
  );
}

/** Placas de piso encaixáveis, cinza e preto em xadrez, com relevo quadriculado. */
function useFloorTexture() {
  return useMemo(() => {
    const px = 256;
    const c = document.createElement("canvas");
    c.width = c.height = px * 2;
    const g = c.getContext("2d")!;
    for (let ty = 0; ty < 2; ty++)
      for (let tx = 0; tx < 2; tx++) {
        const light = (tx + ty) % 2 === 0;
        const x0 = tx * px;
        const y0 = ty * px;
        g.fillStyle = light ? "#3a3d43" : "#17191d";
        g.fillRect(x0, y0, px, px);
        const n = 8;
        const s = px / n;
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++) {
            const x = x0 + i * s;
            const y = y0 + j * s;
            g.fillStyle = light ? "#4a4e55" : "#23262b";
            g.fillRect(x + 3, y + 3, s - 6, s - 6);
            g.fillStyle = light ? "#2c2f34" : "#101114";
            g.fillRect(x + s / 2 - 3, y + s / 2 - 3, 6, 6);
          }
        g.strokeStyle = "#08090a";
        g.lineWidth = 3;
        g.strokeRect(x0 + 1.5, y0 + 1.5, px - 3, px - 3);
      }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    const tile = 0.5; // metros por placa
    t.repeat.setScalar(FLOOR_SIZE / (tile * 2));
    return t;
  }, []);
}

function Room({ glow }: { glow: number }) {
  return (
    <>
      <Wall width={HALF_X * 2} position={[0, 0, -HALF_Z]} rotation={0} glow={glow} />
      <Wall width={HALF_X * 2} position={[0, 0, HALF_Z]} rotation={Math.PI} glow={glow} />
      <Wall width={HALF_Z * 2} position={[-HALF_X, 0, 0]} rotation={Math.PI / 2} glow={glow} />
      <Wall width={HALF_Z * 2} position={[HALF_X, 0, 0]} rotation={-Math.PI / 2} glow={glow} />
      <mesh position-y={HEIGHT} rotation-x={Math.PI / 2}>
        <planeGeometry args={[HALF_X * 2, HALF_Z * 2]} />
        <meshStandardMaterial color="#060708" roughness={0.9} />
      </mesh>
      <Ceiling glow={glow} />
    </>
  );
}

/**
 * Mapa de reflexos: a mesma sala, mais forte, renderizada uma vez já na montagem.
 * Fica pronto antes de o carro carregar, então os shaders do carro são compilados
 * uma só vez, já com o reflexo (ver compileAsync em CarStage).
 */
export function StudioLights() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const room = useMemo(() => {
    const r = new THREE.Scene();
    r.background = new THREE.Color("#08090b");
    return r;
  }, []);
  useLayoutEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const target = pmrem.fromScene(room, 0, 0.1, 50, { size: 256, position: new THREE.Vector3(0, 1, 0) });
    pmrem.dispose();
    scene.environment = target.texture;
    return () => {
      if (scene.environment === target.texture) scene.environment = null;
      target.dispose();
    };
  }, [gl, scene, room]);
  return (
    <>
      <directionalLight position={[3, 6, 4]} intensity={1} />
      <hemisphereLight args={["#ffffff", "#202226", 0.8]} />
      {createPortal(
        <>
          <ambientLight intensity={0.6} />
          <Room glow={6} />
          <mesh rotation-x={-Math.PI / 2}>
            <planeGeometry args={[HALF_X * 2, HALF_Z * 2]} />
            <meshBasicMaterial color="#1a1c20" />
          </mesh>
        </>,
        room,
      )}
    </>
  );
}

export function StudioRoom({ lite }: { lite: boolean }) {
  const floor = useFloorTexture();
  return (
    <>
      <Room glow={2.4} />
      <mesh rotation-x={-Math.PI / 2} position-y={-0.001}>
        <planeGeometry args={[FLOOR_SIZE, FLOOR_SIZE]} />
        {lite ? (
          <meshStandardMaterial map={floor} roughness={0.45} metalness={0.1} />
        ) : (
          <MeshReflectorMaterial
            map={floor}
            resolution={1024}
            blur={[250, 80]}
            mixBlur={1}
            mixStrength={2.2}
            roughness={0.7}
            metalness={0.2}
            depthScale={1}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
          />
        )}
      </mesh>
    </>
  );
}
