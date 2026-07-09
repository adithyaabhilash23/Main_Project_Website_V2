// Master timeline: 5 acts, 20 beats. All ranges in normalized [0,1] of the master scroll.
// Emotion first — beats are sized for pacing, not equal partitioning.

export type BeatId =
  | "heroLogo"
  | "phoneRise"
  | "phoneDock"
  | "floorPlan"
  | "phoneScan"
  | "featureDetect"
  | "nnGenerate"
  | "nnToTwin"
  | "buildingReveal"
  | "peopleWalk"
  | "searchBar"
  | "queryType"
  | "scrollBridge"
  | "aiReason"
  | "nnActivate"
  | "vectorSearch"
  | "multiCam"
  | "reid"
  | "locateTarget"
  | "resultsUI";

export type ActId = "arrival" | "perception" | "genesis" | "intention" | "revelation";

export interface Beat {
  id: BeatId;
  act: ActId;
  start: number;
  end: number;
  label: string;
  caption: string;
  /** protagonist attractor state cue */
  protagonist:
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
}

export interface Act {
  id: ActId;
  index: number;
  title: string;
  intent: string;
  start: number;
  end: number;
  hue: number; // 0..1 → HSL hue used by protagonist mood
}

/** Build beats with proportional lengths, then normalize to fill [0,1]. */
const raw: Array<Omit<Beat, "start" | "end"> & { len: number }> = [
  // Act I — Arrival (cool blue-black, wide lockoff)
  { id: "heroLogo", act: "arrival", label: "Digital Twin", caption: "Every space, alive.", protagonist: "logo", len: 1.4 },
  { id: "phoneRise", act: "arrival", label: "The instrument", caption: "One phone. Any building.", protagonist: "phone", len: 1.0 },
  { id: "phoneDock", act: "arrival", label: "In your hand", caption: "Ready to see.", protagonist: "phone", len: 0.8 },
  { id: "floorPlan", act: "arrival", label: "The world", caption: "A plan. A place.", protagonist: "phone", len: 0.9 },
  // Act II — Perception (teal-cyan, orbital)
  { id: "phoneScan", act: "perception", label: "Scan", caption: "Light finds structure.", protagonist: "scan", len: 1.2 },
  { id: "featureDetect", act: "perception", label: "See", caption: "Features surface.", protagonist: "features", len: 1.2 },
  { id: "nnGenerate", act: "perception", label: "Reason", caption: "A network forms.", protagonist: "graph", len: 1.3 },
  { id: "nnToTwin", act: "perception", label: "Become", caption: "Thought becomes matter.", protagonist: "twin", len: 1.1 },
  // Act III — Genesis (warm amber accents, crane reveal)
  { id: "buildingReveal", act: "genesis", label: "Build", caption: "The twin rises.", protagonist: "voxels", len: 1.8 },
  { id: "peopleWalk", act: "genesis", label: "Inhabit", caption: "Life moves through it.", protagonist: "motes", len: 1.4 },
  // Act IV — Intention (neutral + UI magenta, dolly-in)
  { id: "searchBar", act: "intention", label: "Ask", caption: "Speak to the world.", protagonist: "motes", len: 1.0 },
  { id: "queryType", act: "intention", label: "Query", caption: "\"Find the person in the red jacket, floor 2, last hour.\"", protagonist: "tokens", len: 1.4 },
  { id: "scrollBridge", act: "intention", label: "Cross", caption: "Intent enters the machine.", protagonist: "tokens", len: 0.8 },
  { id: "aiReason", act: "intention", label: "Reason", caption: "Steps assemble.", protagonist: "chips", len: 1.3 },
  { id: "nnActivate", act: "intention", label: "Ignite", caption: "The network wakes.", protagonist: "pulses", len: 1.1 },
  // Act V — Revelation (cold analytical white-blue, fly-through + push-in)
  { id: "vectorSearch", act: "revelation", label: "Search", caption: "Nearest in meaning.", protagonist: "cloud", len: 1.4 },
  { id: "multiCam", act: "revelation", label: "Track", caption: "Every angle agrees.", protagonist: "frustums", len: 1.2 },
  { id: "reid", act: "revelation", label: "Re-identify", caption: "One person across many cameras.", protagonist: "matches", len: 1.2 },
  { id: "locateTarget", act: "revelation", label: "Locate", caption: "There. Now.", protagonist: "pin", len: 1.1 },
  { id: "resultsUI", act: "revelation", label: "Answer", caption: "Delivered.", protagonist: "halo", len: 1.6 },
];

const total = raw.reduce((s, b) => s + b.len, 0);
let cursor = 0;
export const BEATS: Beat[] = raw.map((b) => {
  const start = cursor / total;
  cursor += b.len;
  const end = cursor / total;
  return { id: b.id, act: b.act, label: b.label, caption: b.caption, protagonist: b.protagonist, start, end };
});

const actMeta: Record<ActId, { index: number; title: string; intent: string; hue: number }> = {
  arrival:    { index: 1, title: "Arrival",    intent: "The product announces itself",     hue: 0.60 },
  perception: { index: 2, title: "Perception", intent: "The machine learns to see",        hue: 0.50 },
  genesis:    { index: 3, title: "Genesis",    intent: "A world is built",                 hue: 0.08 },
  intention:  { index: 4, title: "Intention",  intent: "The human asks",                   hue: 0.85 },
  revelation: { index: 5, title: "Revelation", intent: "The AI finds the answer",          hue: 0.58 },
};

export const ACTS: Act[] = (Object.keys(actMeta) as ActId[]).map((id) => {
  const beats = BEATS.filter((b) => b.act === id);
  return {
    id,
    ...actMeta[id],
    start: beats[0].start,
    end: beats[beats.length - 1].end,
  };
});

export const TOTAL_SCROLL_VH = 2500;

export function findBeat(p: number): Beat {
  for (const b of BEATS) if (p >= b.start && p <= b.end) return b;
  return BEATS[BEATS.length - 1];
}
export function findAct(p: number): Act {
  for (const a of ACTS) if (p >= a.start && p <= a.end) return a;
  return ACTS[ACTS.length - 1];
}
