"use client";

import { useEffect } from "react";

/** Lenis + ScrollTrigger. Desligado com prefers-reduced-motion. */
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let destroy = () => {};
    (async () => {
      const [{ default: Lenis }, { gsap }, { ScrollTrigger }] = await Promise.all([import("lenis"), import("gsap"), import("gsap/ScrollTrigger")]);
      gsap.registerPlugin(ScrollTrigger);
      const lenis = new Lenis({ anchors: { offset: -64 }, lerp: 0.12 });
      lenis.on("scroll", ScrollTrigger.update);
      const raf = (t: number) => lenis.raf(t * 1000);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
      destroy = () => {
        gsap.ticker.remove(raf);
        lenis.destroy();
      };
    })();
    return () => destroy();
  }, []);
  return null;
}
