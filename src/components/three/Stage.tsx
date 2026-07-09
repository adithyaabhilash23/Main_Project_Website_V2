import { useFrame, useThree } from "@react-three/fiber";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";
import { useRef } from "react";
import { globalProgress } from "../../hooks/useScrollProgress";
import { findAct } from "../../lib/timeline";

/**
 * Lighting & atmosphere. Cinematic dark tech:
 *  - deep near-black background driven by act hue
 *  - exponential fog also tied to act
 *  - one motivated point light + rim light
 *  - selective-feel bloom on the additive protagonist (which is emissive)
 *  - subtle grain + chromatic aberration + vignette
 */

const bgColor = new THREE.Color();

function AtmosphereDriver() {
  const { scene } = useThree();
  const fog = useRef<THREE.FogExp2>(null);

  useFrame(() => {
    const p = globalProgress.get();
    const act = findAct(p);
    // Cinematic near-black tinted by act hue
    bgColor.setHSL(act.hue, 0.35, 0.045);
    scene.background = bgColor;
    if (!scene.fog) {
      scene.fog = new THREE.FogExp2(bgColor.getHex(), 0.05);
      fog.current = scene.fog as THREE.FogExp2;
    } else {
      (scene.fog as THREE.FogExp2).color.copy(bgColor);
      const density =
        act.id === "arrival" ? 0.055 :
        act.id === "perception" ? 0.045 :
        act.id === "genesis" ? 0.03 :
        act.id === "intention" ? 0.04 :
        0.06;
      (scene.fog as THREE.FogExp2).density += (density - (scene.fog as THREE.FogExp2).density) * Math.min(1, dt * 3.0);
    }
  });

  return null;
}

export function Stage({ children }: { children?: React.ReactNode }) {
  return (
    <>
      <AtmosphereDriver />

      {/* Motivated key light + cool rim */}
      <ambientLight intensity={0.15} />
      <directionalLight position={[3, 4, 5]} intensity={0.6} color="#a8c7ff" />
      <directionalLight position={[-4, -1, -3]} intensity={0.35} color="#ff7ac6" />
      <pointLight position={[0, 0, 2]} intensity={1.2} color="#7ad9ff" distance={6} decay={2} />

      {children}

      <EffectComposer multisampling={0}>
        <Bloom
          intensity={1.1}
          luminanceThreshold={0.05}
          luminanceSmoothing={0.5}
          mipmapBlur
        />
        <Vignette eskil={false} offset={0.3} darkness={0.75} />
      </EffectComposer>
    </>
  );
}
