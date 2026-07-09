import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { buildAttractorCache, type AttractorId } from "./attractors";
import { findBeat, findAct, BEATS } from "../../lib/timeline";
import { globalProgress } from "../../hooks/useScrollProgress";

interface Props {
  count?: number;
}

/**
 * The persistent particle protagonist. Mounted once for the whole experience.
 * Reads globalProgress every frame, resolves the current beat's attractor,
 * lerps positions/colors toward that target, and drifts with subtle
 * turbulence keyed off the current act's mood hue.
 *
 * Geometry is built imperatively so R3F's attribute reconciliation never
 * clobbers the live position/color buffers.
 */
export function ParticleProtagonist({ count = 22000 }: Props) {
  const cache = useMemo(() => buildAttractorCache(count), [count]);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3]     = (Math.random() - 0.5) * 3;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 3;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 3;
    }
    return arr;
  }, [count]);
  const colors = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < arr.length; i += 3) { arr[i]=0.6; arr[i+1]=0.7; arr[i+2]=1.0; }
    return arr;
  }, [count]);
  const velocities = useMemo(() => new Float32Array(count * 3), [count]);

  const { geometry, material, points } = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      vertexColors: true,
      size: 0.045,
      sizeAttenuation: true,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(geom, mat);
    pts.frustumCulled = false;
    return { geometry: geom, material: mat, points: pts };
  }, [positions, colors]);

  const currentTarget = useRef<AttractorId>("logo");

  useFrame((_, dt) => {
    const p = globalProgress.get();
    const beat = findBeat(p);
    const act = findAct(p);

    if (beat.protagonist !== currentTarget.current) currentTarget.current = beat.protagonist;

    const target = cache[currentTarget.current];
    // Beat 1 convergence boost: attract ramps 8.0→3.0 and damping 12.0→7.0
    // over the duration of Beat 1, landing exactly at global values as Beat 2
    // begins. localT=1 for all later beats, so this has zero effect on them.
    const localT = beat.protagonist === "logo"
      ? Math.min(1, Math.max(0, (p - BEATS[0].start) / (BEATS[0].end - BEATS[0].start)))
      : 1;
    const attract = 8.0 + (3.0 - 8.0) * localT;  // 8.0 → 3.0
    const damping = 12.0 + (7.0 - 12.0) * localT; // 12.0 → 7.0
    const turb = 0.05;

    const pos = positions;
    const col = colors;
    const vel = velocities;
    const tpos = target.pos;
    const tcol = target.col;
    const cf = Math.min(1, dt * 2.0);
    const now = performance.now() * 0.0008;

    const step = Math.min(dt, 1 / 30);
    for (let i = 0; i < count; i++) {
      const ix = i * 3, iy = ix + 1, iz = ix + 2;
      const dx = tpos[ix] - pos[ix];
      const dy = tpos[iy] - pos[iy];
      const dz = tpos[iz] - pos[iz];

      const t = now + i * 0.013;
      const tx = Math.sin(t + act.hue * 6.2) * turb;
      const ty = Math.cos(t * 1.3 + act.hue * 3.1) * turb;
      const tz = Math.sin(t * 0.7) * turb;

      vel[ix] += (dx * attract + tx) * step;
      vel[iy] += (dy * attract + ty) * step;
      vel[iz] += (dz * attract + tz) * step;
      vel[ix] -= vel[ix] * damping * step;
      vel[iy] -= vel[iy] * damping * step;
      vel[iz] -= vel[iz] * damping * step;
      pos[ix] += vel[ix] * step;
      pos[iy] += vel[iy] * step;
      pos[iz] += vel[iz] * step;

      col[ix] += (tcol[ix] - col[ix]) * cf;
      col[iy] += (tcol[iy] - col[iy]) * cf;
      col[iz] += (tcol[iz] - col[iz]) * cf;
    }
    (geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (geometry.attributes.color as THREE.BufferAttribute).needsUpdate = true;

    const base =
      beat.protagonist === "logo" || beat.protagonist === "halo" ? 0.06 :
      beat.protagonist === "voxels" ? 0.038 : 0.034;
    material.size = base + Math.sin(performance.now() * 0.002) * 0.003;
  });

  return <primitive object={points} />;
}
