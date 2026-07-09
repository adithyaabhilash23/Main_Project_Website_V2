import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { globalProgress } from "../../hooks/useScrollProgress";
import { ACTS, BEATS, findBeat } from "../../lib/timeline";
import { easeInOutCubic, remap } from "../../lib/easings";

/** Camera keyframe entry: position + lookAt + fov. */
interface Key {
  at: number; // normalized progress [0,1]
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
}

/**
 * Cinematic camera language:
 *   Act I  — locked wide, breathing (35mm)
 *   Act II — orbital arc around phone/plan (shallow DoF)
 *   Act III — crane up-and-back reveal (24mm wide)
 *   Act IV — dolly-in on search / world defocuses (35mm intimate)
 *   Act V  — fly-through cloud → push-in frustum → top-down settle
 */
const KEYS: Key[] = [
  // Act I: Arrival — camera is a locked tripod throughout Beats 1–4.
  { at: ACTS[0].start,                            pos: [0, 0, 4.2],   look: [0, 0, 0],    fov: 35 },
  { at: ACTS[0].start + (ACTS[0].end - ACTS[0].start) * 0.5, pos: [0, 0, 4.2],   look: [0, 0, 0],    fov: 35 },
  { at: ACTS[0].end,                              pos: [0, 0, 4.2],   look: [0, 0, 0],    fov: 35 },
  // Act II: Perception - orbit
  { at: ACTS[1].start + (ACTS[1].end - ACTS[1].start) * 0.25, pos: [-1.8, 0.3, 2.8], look: [0, 0, 0], fov: 32 },
  { at: ACTS[1].start + (ACTS[1].end - ACTS[1].start) * 0.75, pos: [1.8, 0.6, 2.6], look: [0, 0, 0], fov: 32 },
  { at: ACTS[1].end,                              pos: [0.0, 0.4, 3.0], look: [0, 0, 0], fov: 30 },
  // Act III: Genesis - crane up + back
  { at: ACTS[2].start + (ACTS[2].end - ACTS[2].start) * 0.4,  pos: [1.2, 1.4, 3.4], look: [0, -0.2, 0], fov: 26 },
  { at: ACTS[2].end,                              pos: [2.2, 2.0, 4.2], look: [0, -0.1, 0], fov: 24 },
  // Act IV: Intention - dolly in on center
  { at: ACTS[3].start + (ACTS[3].end - ACTS[3].start) * 0.3,  pos: [0.0, 0.2, 2.4], look: [0, 0, 0], fov: 34 },
  { at: ACTS[3].end,                              pos: [0.0, 0.0, 1.8], look: [0, 0, 0], fov: 38 },
  // Act V: Revelation - fly-through, push-in, top-down settle
  { at: ACTS[4].start + (ACTS[4].end - ACTS[4].start) * 0.25, pos: [-0.8, 0.3, 2.2], look: [0.2, 0.0, 0], fov: 42 },
  { at: ACTS[4].start + (ACTS[4].end - ACTS[4].start) * 0.55, pos: [0.6, 0.4, 1.6],  look: [0.0, 0.0, 0], fov: 38 },
  { at: ACTS[4].start + (ACTS[4].end - ACTS[4].start) * 0.8,  pos: [0.4, 1.6, 2.0],  look: [0.4, 0.0, 0], fov: 32 },
  { at: ACTS[4].end,                              pos: [0.0, 0.4, 3.2],  look: [0, 0, 0],    fov: 34 },
];

const tmpPos = new THREE.Vector3();
const tmpLook = new THREE.Vector3();
const currentPos = new THREE.Vector3(0, 0, 4.2);
const currentLook = new THREE.Vector3(0, 0, 0);
let currentFov = 35;

function sample(p: number) {
  // Find surrounding keys
  let a = KEYS[0], b = KEYS[KEYS.length - 1];
  for (let i = 0; i < KEYS.length - 1; i++) {
    if (p >= KEYS[i].at && p <= KEYS[i + 1].at) { a = KEYS[i]; b = KEYS[i + 1]; break; }
  }
  const t = easeInOutCubic(remap(p, a.at, b.at));
  tmpPos.set(
    a.pos[0] + (b.pos[0] - a.pos[0]) * t,
    a.pos[1] + (b.pos[1] - a.pos[1]) * t,
    a.pos[2] + (b.pos[2] - a.pos[2]) * t,
  );
  tmpLook.set(
    a.look[0] + (b.look[0] - a.look[0]) * t,
    a.look[1] + (b.look[1] - a.look[1]) * t,
    a.look[2] + (b.look[2] - a.look[2]) * t,
  );
  const fov = a.fov + (b.fov - a.fov) * t;
  return { fov };
}

export function CameraRig() {
  const { camera, viewport } = useThree();
  const startedRef = useRef(false);

  useFrame((_, dt) => {
    const p = globalProgress.get();
    let { fov } = sample(p);
    
    // Responsive scaling: widen FOV on narrow screens so content doesn't clip
    if (viewport.aspect < 1) {
       fov *= Math.max(1, 0.8 / viewport.aspect);
    }

    // Breathing/parallax personality — suppressed in Act I so the opening
    // camera is a pure tripod; activates from Act II onward.
    const beat = findBeat(p);
    const t = performance.now() * 0.0004;
    if (p > ACTS[0].end) {
      tmpPos.x += Math.sin(t) * 0.05;
      tmpPos.y += Math.cos(t * 1.3) * 0.03;
    }

    // Damped follow — critically damped-ish
    const k = 1 - Math.pow(0.001, dt);
    currentPos.lerp(tmpPos, Math.min(1, k * 3));
    currentLook.lerp(tmpLook, Math.min(1, k * 3));
    currentFov += (fov - currentFov) * Math.min(1, k * 3);

    camera.position.copy(currentPos);
    camera.lookAt(currentLook);
    if ((camera as THREE.PerspectiveCamera).fov !== undefined) {
      (camera as THREE.PerspectiveCamera).fov = currentFov;
      (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
    }
    if (!startedRef.current) startedRef.current = true;
    void beat;
    void BEATS;
  });

  return null;
}
