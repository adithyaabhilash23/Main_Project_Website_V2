import { motion, useTransform, type MotionValue } from "framer-motion";
import { ACTS, BEATS, findAct, findBeat } from "../lib/timeline";
import { remap } from "../lib/easings";
import { useEffect, useState } from "react";
import { globalProgress } from "../hooks/useScrollProgress";

interface Props {
  progress: MotionValue<number>;
}

/**
 * HTML overlay layer — captions, act markers, search UI, results card.
 * All driven by the same MotionValue that drives the 3D layer.
 */
export function Overlay({ progress }: Props) {
  const [beatId, setBeatId] = useState(BEATS[0].id);
  const [actId, setActId] = useState(ACTS[0].id);

  useEffect(() => {
    return progress.on("change", (v) => {
      const b = findBeat(v);
      const a = findAct(v);
      if (b.id !== beatId) setBeatId(b.id);
      if (a.id !== actId) setActId(a.id);
    });
  }, [progress, beatId, actId]);

  const currentBeat = BEATS.find((b) => b.id === beatId)!;
  const currentAct = ACTS.find((a) => a.id === actId)!;

  // Letterbox opacity — only during Act I (arrival, anamorphic feel).
  const letterbox = useTransform(progress, (v) => (v < ACTS[0].end ? 1 : 0));

  return (
    <div className="pointer-events-none fixed inset-0 z-20">
      {/* Anamorphic letterbox */}
      <motion.div
        style={{ opacity: letterbox }}
        className="absolute inset-x-0 top-0 h-[8vh] bg-black"
      />
      <motion.div
        style={{ opacity: letterbox }}
        className="absolute inset-x-0 bottom-0 h-[8vh] bg-black"
      />

      {/* Top-left: act marker */}
      <div className="absolute left-6 top-6 md:left-10 md:top-10 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.3em] text-foreground/70">
        <span className="tabular-nums">Act {currentAct.index} / 5</span>
        <span className="h-px w-8 bg-foreground/30" />
        <span>{currentAct.title}</span>
      </div>

      {/* Top-right: brand */}
      <div className="absolute right-6 top-6 md:right-10 md:top-10 font-mono text-xs uppercase tracking-[0.3em] text-foreground/60">
        Digital Twin
      </div>

      {/* Bottom-left: beat caption (crossfades between beats) */}
      <div className="absolute bottom-16 left-6 md:bottom-24 md:left-10 max-w-lg">
        <motion.div
          key={currentBeat.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="font-mono text-[10px] uppercase tracking-[0.4em] text-foreground/50">
            Beat {BEATS.indexOf(currentBeat) + 1} · {currentBeat.label}
          </div>
          <div className="mt-2 text-2xl md:text-4xl font-light leading-tight text-foreground">
            {currentBeat.caption}
          </div>
        </motion.div>
      </div>

      {/* Bottom-right: scroll indicator */}
      <ScrollHint progress={progress} />

      {/* Beat-specific composited UI */}
      <BeatUI beatId={currentBeat.id} />

      {/* Progress bar (thin, minimal) */}
      <ProgressBar progress={progress} />
    </div>
  );
}

function ScrollHint({ progress }: { progress: MotionValue<number> }) {
  const opacity = useTransform(progress, (v) => (v < 0.03 ? 1 : 0));
  return (
    <motion.div
      style={{ opacity }}
      className="absolute bottom-8 right-8 md:bottom-10 md:right-10 flex flex-col items-center gap-2 font-mono text-[10px] uppercase tracking-[0.4em] text-foreground/50"
    >
      <span>Scroll</span>
      <motion.div
        animate={{ y: [0, 6, 0] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
        className="h-6 w-px bg-foreground/40"
      />
    </motion.div>
  );
}

function ProgressBar({ progress }: { progress: MotionValue<number> }) {
  const scaleX = useTransform(progress, (v) => v);
  return (
    <div className="absolute inset-x-0 top-0 h-px bg-foreground/10">
      <motion.div
        style={{ scaleX, transformOrigin: "0% 50%" }}
        className="h-full bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-amber-300"
      />
    </div>
  );
}

/** Per-beat HTML choreography (search bar, results card, etc.) */
function BeatUI({ beatId }: { beatId: string }) {
  return (
    <div className="pointer-events-none absolute inset-0">
      {beatId === "searchBar" || beatId === "queryType" || beatId === "scrollBridge" ? (
        <SearchBarUI typing={beatId !== "searchBar"} />
      ) : null}
      {beatId === "aiReason" || beatId === "nnActivate" ? <ReasoningChips /> : null}
      {beatId === "reid" ? <ReidCards /> : null}
      {beatId === "resultsUI" || beatId === "locateTarget" ? <ResultsCard /> : null}
    </div>
  );
}

function SearchBarUI({ typing }: { typing: boolean }) {
  const [text, setText] = useState("");
  const full = "Find the person in the red jacket, floor 2, last hour.";
  useEffect(() => {
    if (!typing) { setText(""); return; }
    let i = 0;
    const int = setInterval(() => {
      i++;
      setText(full.slice(0, i));
      if (i >= full.length) clearInterval(int);
    }, 35);
    return () => clearInterval(int);
  }, [typing]);
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[92vw] max-w-2xl"
    >
      <div className="rounded-2xl border border-foreground/15 bg-background/40 px-5 py-4 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center gap-3 font-mono text-sm text-foreground">
          <span className="text-foreground/40">›</span>
          <span className="min-h-[1.25em]">{text || (typing ? "" : "Ask anything.")}</span>
          <motion.span
            animate={{ opacity: [1, 0, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
            className="inline-block h-4 w-[2px] bg-foreground"
          />
        </div>
      </div>
    </motion.div>
  );
}

function ReasoningChips() {
  const steps = [
    "Parse query → subject, attribute, place, time",
    "Retrieve red-jacket embeddings",
    "Filter cameras on Floor 2",
    "Constrain time window",
    "Rank matches by similarity",
  ];
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="absolute right-6 top-1/2 -translate-y-1/2 w-[90vw] max-w-sm space-y-2 md:right-16"
    >
      {steps.map((s, i) => (
        <motion.div
          key={s}
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.12, duration: 0.5 }}
          className="rounded-full border border-foreground/15 bg-background/40 px-4 py-2 font-mono text-xs text-foreground/80 backdrop-blur-md"
        >
          <span className="mr-2 text-fuchsia-300">{String(i + 1).padStart(2, "0")}</span>
          {s}
        </motion.div>
      ))}
    </motion.div>
  );
}

function ReidCards() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 grid grid-cols-3 gap-3 md:gap-5 w-[90vw] max-w-3xl"
    >
      {[0.98, 0.94, 0.87].map((score, i) => (
        <div key={i} className="rounded-xl border border-foreground/15 bg-background/40 p-3 backdrop-blur-lg">
          <div className="aspect-[3/4] w-full rounded-md bg-gradient-to-br from-cyan-500/30 to-fuchsia-500/20" />
          <div className="mt-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-foreground/70">
            <span>Cam {i + 1}</span>
            <span className="text-cyan-300">{(score * 100).toFixed(0)}%</span>
          </div>
          <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-foreground/10">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: score }}
              transition={{ delay: 0.2 + i * 0.15, duration: 0.9 }}
              style={{ transformOrigin: "0% 50%" }}
              className="h-full bg-gradient-to-r from-cyan-400 to-fuchsia-400"
            />
          </div>
        </div>
      ))}
    </motion.div>
  );
}

function ResultsCard() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[92vw] max-w-lg"
    >
      <div className="rounded-2xl border border-foreground/15 bg-background/50 p-6 shadow-[0_30px_120px_-20px_rgba(120,200,255,0.35)] backdrop-blur-2xl">
        <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-cyan-300">Result</div>
        <div className="mt-2 text-2xl font-light text-foreground">Subject located</div>
        <div className="mt-1 text-sm text-foreground/70">Floor 2 · East corridor · 14:23:07</div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
          <Stat label="Confidence" value="97%" />
          <Stat label="Cameras" value="4" />
          <Stat label="Latency" value="0.42s" />
        </div>
        <button className="pointer-events-auto mt-5 w-full rounded-lg bg-foreground px-4 py-3 font-mono text-xs uppercase tracking-[0.3em] text-background transition hover:bg-foreground/90">
          Request access
        </button>
      </div>
    </motion.div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-foreground/10 bg-foreground/5 p-2 text-center">
      <div className="font-mono text-[9px] uppercase tracking-widest text-foreground/50">{label}</div>
      <div className="mt-1 text-sm text-foreground">{value}</div>
    </div>
  );
}

// keep globalProgress import referenced for tree-shakers
void globalProgress;
