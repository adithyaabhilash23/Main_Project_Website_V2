import * as THREE from "three";

/**
 * Attractor fields for the Particle Protagonist.
 * Each function fills a Float32Array of length N*3 with target positions and
 * (optionally) writes a per-particle color into a Float32Array of length N*3.
 * All targets live roughly within a unit cube around origin; the CameraRig
 * frames them.
 */

export type AttractorId =
  | "logo"
  | "phone"
  | "scan"
  | "features"
  | "graph"
  | "twin"
  | "voxels"
  | "motes"
  | "tokens"
  | "chips"
  | "pulses"
  | "cloud"
  | "frustums"
  | "matches"
  | "pin"
  | "halo";

type Filler = (positions: Float32Array, colors: Float32Array, count: number) => void;

const c = new THREE.Color();
const tmp = new THREE.Vector3();

// Utility: golden-ratio Fibonacci sphere sample
function fib(i: number, n: number, out: THREE.Vector3, r = 1) {
  const phi = Math.acos(1 - 2 * (i + 0.5) / n);
  const theta = Math.PI * (1 + Math.sqrt(5)) * i;
  out.set(
    r * Math.cos(theta) * Math.sin(phi),
    r * Math.sin(theta) * Math.sin(phi),
    r * Math.cos(phi),
  );
}

// LOGO: a stylized "DT" mark rendered from analytic strokes.
const logo: Filler = (p, col, n) => {
  // Two glyph strokes drawn as parametric paths.
  const stroke = (t: number, glyph: 0 | 1) => {
    // glyph 0 = D, glyph 1 = T
    if (glyph === 0) {
      // vertical bar
      if (t < 0.35) {
        const u = t / 0.35;
        return new THREE.Vector3(-0.9, u * 1.2 - 0.6, 0);
      }
      // half-circle
      const u = (t - 0.35) / 0.65;
      const a = -Math.PI / 2 + u * Math.PI;
      return new THREE.Vector3(-0.9 + Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0);
    } else {
      // T top bar
      if (t < 0.4) {
        const u = t / 0.4;
        return new THREE.Vector3(0.3 + u * 1.0, 0.6, 0);
      }
      // T stem
      const u = (t - 0.4) / 0.6;
      return new THREE.Vector3(0.8, 0.6 - u * 1.2, 0);
    }
  };
  for (let i = 0; i < n; i++) {
    const glyph: 0 | 1 = i % 2 === 0 ? 0 : 1;
    const t = ((i * 1.0) / n) * 2 % 1;
    const v = stroke(t, glyph);
    // jitter for softness
    v.x += (Math.random() - 0.5) * 0.02;
    v.y += (Math.random() - 0.5) * 0.02;
    v.z += (Math.random() - 0.5) * 0.02;
    p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z;
    c.setHSL(0.60, 0.6, 0.7);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
};

// PHONE: rounded rectangle prism (dust settling into a phone silhouette).
const phone: Filler = (p, col, n) => {
  const w = 0.5, h = 1.0, d = 0.06, r = 0.08;
  for (let i = 0; i < n; i++) {
    const face = Math.random();
    let x = (Math.random() * 2 - 1) * (w - r);
    let y = (Math.random() * 2 - 1) * (h - r);
    let z = face < 0.5 ? d : -d;
    // rounded corner clip
    const cx = Math.sign(x) * (w - r);
    const cy = Math.sign(y) * (h - r);
    if (Math.abs(x) > w - r && Math.abs(y) > h - r) {
      const dx = x - cx, dy = y - cy;
      const len = Math.hypot(dx, dy);
      if (len > r) { const s = r / len; x = cx + dx * s; y = cy + dy * s; }
    }
    p[i * 3] = x + 0.7; p[i * 3 + 1] = y - 0.1; p[i * 3 + 2] = z;
    c.setHSL(0.58, 0.35, 0.75);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
};

// SCAN: a horizontal fan of light sweeping over the floorplan region.
const scan: Filler = (p, col, n) => {
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const angle = (t - 0.5) * 0.8;
    const r = 0.2 + Math.random() * 1.2;
    p[i * 3] = 0.4 + Math.sin(angle) * r;
    p[i * 3 + 1] = -0.2 + (Math.random() - 0.5) * 0.05;
    p[i * 3 + 2] = -0.6 + Math.cos(angle) * r * 0.3;
    c.setHSL(0.5, 0.9, 0.65);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
};

// FEATURES: sparse landing points on a floorplan grid — walls, corners, doors.
const features: Filler = (p, col, n) => {
  // Sample from a rectangular floorplan with rooms.
  const walls: Array<[number, number, number, number]> = [
    [-1.2, -0.6, 1.2, -0.6], // outer bottom
    [-1.2, 0.6, 1.2, 0.6],   // outer top
    [-1.2, -0.6, -1.2, 0.6], // outer left
    [1.2, -0.6, 1.2, 0.6],   // outer right
    [0.0, -0.6, 0.0, 0.2],   // inner vertical
    [-1.2, 0.0, -0.4, 0.0],  // inner horizontal
    [0.4, 0.2, 1.2, 0.2],
  ];
  for (let i = 0; i < n; i++) {
    const w = walls[i % walls.length];
    const t = Math.random();
    const x = w[0] + (w[2] - w[0]) * t + (Math.random() - 0.5) * 0.02;
    const y = w[1] + (w[3] - w[1]) * t + (Math.random() - 0.5) * 0.02;
    p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = (Math.random() - 0.5) * 0.02;
    c.setHSL(0.5, 0.8, 0.6 + Math.random() * 0.2);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
};

// GRAPH: neural-net nodes arranged in layered lattice.
const graph: Filler = (p, col, n) => {
  const layers = 5, perLayer = 12;
  for (let i = 0; i < n; i++) {
    const nodeIdx = i % (layers * perLayer);
    const L = Math.floor(nodeIdx / perLayer);
    const N = nodeIdx % perLayer;
    const jitter = 0.06;
    // clusters around nodes + edges between layers
    if (Math.random() < 0.55) {
      p[i * 3]     = (L / (layers - 1) - 0.5) * 2.0 + (Math.random() - 0.5) * jitter;
      p[i * 3 + 1] = (N / (perLayer - 1) - 0.5) * 1.6 + (Math.random() - 0.5) * jitter;
      p[i * 3 + 2] = (Math.random() - 0.5) * 0.2;
    } else {
      const L2 = Math.min(L + 1, layers - 1);
      const N2 = Math.floor(Math.random() * perLayer);
      const t = Math.random();
      const x1 = (L / (layers - 1) - 0.5) * 2.0;
      const x2 = (L2 / (layers - 1) - 0.5) * 2.0;
      const y1 = (N / (perLayer - 1) - 0.5) * 1.6;
      const y2 = (N2 / (perLayer - 1) - 0.5) * 1.6;
      p[i * 3]     = x1 + (x2 - x1) * t;
      p[i * 3 + 1] = y1 + (y2 - y1) * t;
      p[i * 3 + 2] = (Math.random() - 0.5) * 0.05;
    }
    c.setHSL(0.55, 0.7, 0.55 + Math.random() * 0.25);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
};

// TWIN: dense volume — the graph collapses into a building-shaped bounding volume.
const twin: Filler = (p, col, n) => {
  for (let i = 0; i < n; i++) {
    const x = (Math.random() - 0.5) * 2.0;
    const y = (Math.random() - 0.5) * 1.6;
    const z = (Math.random() - 0.5) * 1.0;
    p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z;
    c.setHSL(0.10, 0.35, 0.6);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
};

// VOXELS: layered building floors (grid-snapped).
const voxels: Filler = (p, col, n) => {
  const floors = 8, cols = 12, depth = 8;
  for (let i = 0; i < n; i++) {
    const f = Math.floor(Math.random() * floors);
    const cx = Math.floor(Math.random() * cols);
    const cz = Math.floor(Math.random() * depth);
    const x = (cx / (cols - 1) - 0.5) * 1.8 + (Math.random() - 0.5) * 0.03;
    const y = (f / (floors - 1) - 0.5) * 1.4 + (Math.random() - 0.5) * 0.03;
    const z = (cz / (depth - 1) - 0.5) * 1.0 + (Math.random() - 0.5) * 0.03;
    p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z;
    c.setHSL(0.08 + Math.random() * 0.05, 0.5, 0.55);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
};

// MOTES: sparse volumetric drift.
const motes: Filler = (p, col, n) => {
  for (let i = 0; i < n; i++) {
    p[i * 3]     = (Math.random() - 0.5) * 2.4;
    p[i * 3 + 1] = (Math.random() - 0.5) * 1.6;
    p[i * 3 + 2] = (Math.random() - 0.5) * 1.6;
    c.setHSL(0.10, 0.4, 0.6);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
};

// TOKENS: strung along a horizontal reading line, clustered like words.
const tokens: Filler = (p, col, n) => {
  const words = 9;
  for (let i = 0; i < n; i++) {
    const w = Math.floor(Math.random() * words);
    const wx = (w / (words - 1) - 0.5) * 2.2;
    p[i * 3]     = wx + (Math.random() - 0.5) * 0.09;
    p[i * 3 + 1] = 0.0 + (Math.random() - 0.5) * 0.08;
    p[i * 3 + 2] = (Math.random() - 0.5) * 0.08;
    c.setHSL(0.85, 0.55, 0.7);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
};

// CHIPS: reasoning steps stacked as horizontal capsules.
const chips: Filler = (p, col, n) => {
  const rows = 5;
  for (let i = 0; i < n; i++) {
    const r = Math.floor(Math.random() * rows);
    const width = 0.8 + r * 0.05;
    p[i * 3]     = (Math.random() - 0.5) * width * 2;
    p[i * 3 + 1] = 0.6 - r * 0.28 + (Math.random() - 0.5) * 0.03;
    p[i * 3 + 2] = (Math.random() - 0.5) * 0.05;
    c.setHSL(0.82, 0.5, 0.7);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
};

// PULSES: neural graph with brighter emissive traveling energy.
const pulses: Filler = (p, col, n) => {
  graph(p, col, n);
  for (let i = 0; i < n; i++) {
    c.setHSL(0.58, 0.9, 0.75);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
};

// CLOUD: 3D embedding cloud — clusters of high-dim vectors.
const cloud: Filler = (p, col, n) => {
  const clusters = 6;
  const centers: THREE.Vector3[] = [];
  for (let k = 0; k < clusters; k++) {
    centers.push(new THREE.Vector3(
      (Math.random() - 0.5) * 1.6,
      (Math.random() - 0.5) * 1.2,
      (Math.random() - 0.5) * 1.2,
    ));
  }
  for (let i = 0; i < n; i++) {
    const k = i % clusters;
    fib(i, n, tmp, 0.25 + Math.random() * 0.05);
    p[i * 3]     = centers[k].x + tmp.x * (0.4 + Math.random() * 0.3);
    p[i * 3 + 1] = centers[k].y + tmp.y * (0.4 + Math.random() * 0.3);
    p[i * 3 + 2] = centers[k].z + tmp.z * (0.4 + Math.random() * 0.3);
    c.setHSL(0.58, 0.6, 0.6 + (k / clusters) * 0.25);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
};

// FRUSTUMS: 4 camera cones converging on a subject.
const frustums: Filler = (p, col, n) => {
  const cams = [
    new THREE.Vector3(-1.2, 0.6, 0.8),
    new THREE.Vector3(1.2, 0.6, 0.8),
    new THREE.Vector3(-1.2, -0.6, -0.8),
    new THREE.Vector3(1.2, -0.6, -0.8),
  ];
  const target = new THREE.Vector3(0, 0, 0);
  for (let i = 0; i < n; i++) {
    const cam = cams[i % cams.length];
    const t = Math.random();
    const spread = 0.15 * t;
    const dir = target.clone().sub(cam);
    const pos = cam.clone().add(dir.multiplyScalar(t));
    pos.x += (Math.random() - 0.5) * spread;
    pos.y += (Math.random() - 0.5) * spread;
    pos.z += (Math.random() - 0.5) * spread;
    p[i * 3] = pos.x; p[i * 3 + 1] = pos.y; p[i * 3 + 2] = pos.z;
    c.setHSL(0.58, 0.8, 0.65);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
};

// MATCHES: 3 rectangular "crops" side by side, highlighting matches.
const matches: Filler = (p, col, n) => {
  const cards = 3;
  for (let i = 0; i < n; i++) {
    const k = i % cards;
    const cx = (k - 1) * 0.9;
    p[i * 3]     = cx + (Math.random() - 0.5) * 0.6;
    p[i * 3 + 1] = (Math.random() - 0.5) * 0.9;
    p[i * 3 + 2] = (Math.random() - 0.5) * 0.02;
    c.setHSL(0.58, 0.65, 0.7);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
};

// PIN: converging drop pin at a specific building location.
const pin: Filler = (p, col, n) => {
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const angle = Math.random() * Math.PI * 2;
    const r = Math.pow(1 - t, 2) * 0.5;
    p[i * 3]     = 0.4 + Math.cos(angle) * r;
    p[i * 3 + 1] = 0.1 + (Math.random() - 0.5) * 0.02 - t * 0.4;
    p[i * 3 + 2] = 0.0 + Math.sin(angle) * r * 0.4;
    c.setHSL(0.02, 0.85, 0.6);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
};

// HALO: soft ring behind results card.
const halo: Filler = (p, col, n) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = 1.1 + (Math.random() - 0.5) * 0.15;
    p[i * 3]     = Math.cos(a) * r;
    p[i * 3 + 1] = Math.sin(a) * r * 0.6;
    p[i * 3 + 2] = (Math.random() - 0.5) * 0.25;
    c.setHSL(0.58, 0.7, 0.65 + Math.random() * 0.2);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
};

export const ATTRACTORS: Record<AttractorId, Filler> = {
  logo, phone, scan, features, graph, twin, voxels, motes,
  tokens, chips, pulses, cloud, frustums, matches, pin, halo,
};

/** Build cached target buffers for a fixed particle count. */
export function buildAttractorCache(count: number) {
  const cache = {} as Record<AttractorId, { pos: Float32Array; col: Float32Array }>;
  (Object.keys(ATTRACTORS) as AttractorId[]).forEach((id) => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    ATTRACTORS[id](pos, col, count);
    cache[id] = { pos, col };
  });
  return cache;
}
