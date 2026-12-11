"use client";
/* eslint-disable react-hooks/immutability -- scene.environment do three.js é definido aqui, uma vez, na montagem. */
/**
 * Fundo preto liso com luzes de estúdio que só aparecem refletidas na pintura.
 * O mapa de reflexos é gerado já na montagem, antes do carro carregar, para os
 * shaders do carro serem compilados uma vez só (ver compileAsync em CarStage).
 */
import { Lightformer } from "@react-three/drei";
import { createPortal, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";

export const STUDIO_BG = "#0a0b0d";

/** Faixas de luz do estúdio (o que a lataria reflete). */
function Strips() {
  return (
    <>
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
    </>
  );
}

export function StudioLights() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const room = useMemo(() => new THREE.Scene(), []);
  useLayoutEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const target = pmrem.fromScene(room, 0, 0.1, 50, { size: 512 });
    pmrem.dispose();
    scene.environment = target.texture;
    return () => {
      if (scene.environment === target.texture) scene.environment = null;
      target.dispose();
    };
  }, [gl, scene, room]);
  return (
    <>
      <directionalLight position={[3, 6, 4]} intensity={1.1} />
      {createPortal(<Strips />, room)}
    </>
  );
}

export function StudioRoom() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]}>
      <circleGeometry args={[40, 64]} />
      <meshStandardMaterial color="#0d0e11" roughness={0.8} />
    </mesh>
  );
}
