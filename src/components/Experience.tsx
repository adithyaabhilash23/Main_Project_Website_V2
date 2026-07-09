import { Suspense, lazy, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { useScrollProgress, useMirrorProgressToGlobal } from "../hooks/useScrollProgress";
import { TOTAL_SCROLL_VH } from "../lib/timeline";
import { Overlay } from "./Overlay";

// Lazy-load the heavy 3D subtree so the initial paint is fast.
const Scene3D = lazy(() => import("./three/Scene3D").then((m) => ({ default: m.Scene3D })));

export function Experience() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const { progress } = useScrollProgress();
  useMirrorProgressToGlobal(progress);

  return (
    <div className="relative bg-background text-foreground">
      {/* Tall invisible spacer drives window scroll → scrollYProgress */}
      <div style={{ height: `${TOTAL_SCROLL_VH}vh` }} aria-hidden />

      {/* Fixed cinematic canvas */}
      <div className="fixed inset-0 z-0">
        {mounted ? (
          <Suspense fallback={<div className="absolute inset-0 bg-background" />}>
            <Canvas
              dpr={[1, 1.75]}
              gl={{ antialias: false, powerPreference: "high-performance" }}
              camera={{ position: [0, 0, 4.2], fov: 35, near: 0.1, far: 100 }}
            >
              <Scene3D />
            </Canvas>
          </Suspense>
        ) : (
          <div className="absolute inset-0 bg-background" />
        )}
      </div>

      {/* Fixed HTML overlay */}
      <Overlay progress={progress} />

      {/* Accessible fallback for SEO / no-JS */}
      <div className="sr-only">
        <h1>Digital Twin — every space, alive.</h1>
        <p>
          A cinematic scroll experience introducing Digital Twin: scan any building with
          your phone, generate a live 3D twin, and ask it questions in natural language.
        </p>
      </div>
    </div>
  );
}
