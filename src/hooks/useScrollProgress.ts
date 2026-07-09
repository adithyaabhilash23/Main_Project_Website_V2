import { useEffect } from "react";
import { motionValue, useMotionValue, useMotionValueEvent, useScroll, useSpring } from "framer-motion";

/**
 * Damped scroll progress in [0,1]. Reads from window scroll (a tall spacer
 * lives in the DOM). Returns both the raw and damped MotionValues.
 */
export function useScrollProgress() {
  const { scrollYProgress } = useScroll();
  const damped = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 24,
    mass: 0.6,
    restDelta: 0.0005,
  });
  return { raw: scrollYProgress, progress: damped };
}

/** Standalone MotionValue that mirrors damped scroll — used outside React tree. */
export const globalProgress = motionValue(0);

export function useMirrorProgressToGlobal(p: ReturnType<typeof useScrollProgress>["progress"]) {
  useMotionValueEvent(p, "change", (v) => globalProgress.set(v));
}

/** Fallback stub to keep imports stable if unused. */
export function _touch() {
  useMotionValue(0);
  useEffect(() => {}, []);
}
