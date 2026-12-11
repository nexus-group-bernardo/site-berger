"use client";

import { useSyncExternalStore } from "react";

let cached: boolean | undefined;

/** Sem WebGL 2, com economia de dados, pouca memória ou movimento reduzido, a página usa imagens. */
function can3D() {
  if (cached !== undefined) return cached;
  cached = false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return cached;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return cached;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return cached;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    cached = !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    cached = false;
  }
  return cached;
}

const never = () => () => {};

export const use3D = () => useSyncExternalStore(never, can3D, () => false);
