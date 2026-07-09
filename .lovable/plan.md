
# Digital Twin — Cinematic Scroll Experience

A single-page, scroll-driven WebGL film. The entire product story unfolds as one continuous shot, choreographed to a master timeline. Not a landing page — a reveal.

## Guiding principle

**Emotion and cinematic storytelling take priority over technical convenience.** Every architectural choice serves the shot: if a beat needs a harder camera move, a heavier shader, or a bespoke transition, we build it — then we optimize to hold 60fps on desktop. Performance is a constraint we respect, never the reason a moment feels flat.

## The Particle Protagonist (first-class system)

A single persistent GPU particle system (~50–150k points, instanced, updated in a shader) lives for the entire experience. It is the through-line — the "camera-follows-one-character" of the film. It is not a transition effect; transitions are simply moments when the protagonist reshapes.

Architectural role:
- Owned by `ParticleProtagonist.tsx`, mounted once inside `<Stage>` above every scene. Never unmounts.
- State machine driven by the master timeline: `logo → phone dust → scan beam → feature points → neural nodes → building voxels → crowd motes → query tokens → embedding cloud → camera frustum sparks → re-id matches → result halo`.
- Each state is a **target attractor field** (positions + colors + sizes sampled from a texture / SDF / mesh surface). The particle system lerps toward the current target every frame; the "transition" is emergent, not scripted per-scene.
- Exposes a small API: `protagonist.morphTo(targetId, { duration, easing })`, `protagonist.setMood(color, turbulence)`. Scenes call it; they don't own particles.
- Color and turbulence are also timeline-driven, so the protagonist carries the emotional temperature between acts.

This is the spine. Scenes are what the protagonist is *currently being*.

## Narrative structure — 5 Acts, 20 beats

The 20 beats from the brief are grouped into 5 acts. Each act has an emotional intent, a dominant color temperature, and a camera behavior (see Camera Language).

**Act I — Arrival** *(the product announces itself)*
1. Hero logo — particles coalesce into the mark.
2. Phone rises from below, rotating.
3. Phone docks bottom-right.
4. Floor plan fades in top-left.

**Act II — Perception** *(the machine learns to see)*
5. Phone scans floor plan — protagonist becomes the scan beam.
6. Computer vision feature detection — particles land on detected features.
7. Neural network generates — particles restring into a graph.
8. Neural network transforms into Digital Twin — graph collapses into volume.

**Act III — Genesis** *(a world is built)*
9. 3D building assembles floor-by-floor from voxel particles.
10. Instanced people walk the building; protagonist scatters as ambient motes.

**Act IV — Intention** *(the human asks)*
11. Search bar docks center.
12. Natural-language query typewrites in.
13. Camera push-in bridge.
14. Query tokens fly out and become AI reasoning chips (protagonist = tokens).
15. Neural network activates — pulses travel along live paths.

**Act V — Revelation** *(the AI finds the answer)*
16. Vector search — protagonist becomes a 3D embedding cloud, nearest neighbors ray out.
17. Multi-camera tracking — frustums light up, subject highlighted.
18. Person Re-identification — matched crops with similarity bars.
19. AI locates target — camera dives into the building, pin drops.
20. Premium results interface — protagonist forms a soft halo behind the card, then settles.

## Cinematic Camera Language

The camera is a character. It has intent, weight, and restraint.

Movement philosophy:
- **One continuous shot.** The camera never cuts. Every act transitions via a physical move (dolly, crane, orbit, push-in).
- **Motivated moves only.** Camera moves because the story needs it to — following the protagonist, revealing scale, tightening on intent. No idle drift.
- **Weight and easing.** All moves use asymmetric easing (slow-in, faster-out, or the reverse) via `maath` / custom cubic beziers. Nothing linear. Nothing snappy.
- **Damped follow.** Camera targets and positions are smoothed with a critically-damped spring, so scroll scrubbing back and forth still feels filmic, not tied 1:1 to wheel input.

Per-act camera behavior:
- **Act I — Arrival:** locked-off wide, slight parallax breathing. Anamorphic feel (2.39:1 letterbox overlay optional).
- **Act II — Perception:** slow orbital arc around the phone/plan; shallow depth of field pulls between phone and plan.
- **Act III — Genesis:** crane up and back as the building grows — reveal-of-scale move.
- **Act IV — Intention:** dolly-in on the search bar, focus racks from world to UI. World defocuses but stays alive behind glass.
- **Act V — Revelation:** high-speed vector-cloud fly-through, then decisive push-in through a camera frustum, then a top-down settle onto the result.

Implementation: `CameraRig.tsx` owns a keyframed path (position + lookAt + FOV + focusDistance) as a function of master `progress`. Damped springs sit between the keyframed target and the actual camera. FOV changes are part of the language (35mm for intimacy in Act IV, 24mm wide for the Act III reveal).

## Lighting & Atmosphere

The look is *cinematic dark tech* — deep near-blacks, single motivated key, colored rim, volumetric air.

- **Global fog:** exponential fog tied to act. Denser and cooler in Act I / Act V, thinner and warmer in Act III. Fog color is a MotionValue driven by the timeline.
- **Volumetric light:** god-ray / light-shaft pass (`@react-three/postprocessing` `GodRays` or a custom raymarched cone) from a single motivated source per act — the phone's scan beam, the neural core, the sun through the building's roof, the search bar's underglow, the result halo.
- **Bloom:** selective bloom (`SelectiveBloom`) only on the protagonist particles, emissive materials, and UI glows. The world itself does not bloom — keeps highlights tasteful, not hazy.
- **Depth of field:** always on. Focus distance is a timeline channel, racked between subjects deliberately (see Act IV). Bokeh shape kept circular, subtle.
- **Chromatic aberration + film grain:** dialed low, act-dependent. Grain rises slightly in Act II (surveillance-camera feel) and Act V (analytical density).
- **Color grading:** LUT-driven per act via a final color pass. Act I cold blue-black, Act II teal-cyan, Act III warm amber accents, Act IV neutral with UI-magenta rim, Act V cold analytical white-blue.
- **Performance floor:** `<PerformanceMonitor>` degrades in this order — DoF quality → god-ray samples → grain → chromatic aberration → bloom radius. The protagonist particle count and the camera language are never degraded.

Palette lives in `src/styles.css` as semantic tokens (`--act1-bg`, `--act1-key`, `--protagonist-hue`, etc.). No hardcoded colors in components.

## Experience model

- One virtual scroll container (~2500vh) → single normalized `progress` MotionValue.
- Fixed full-viewport `<Canvas>` + fixed HTML overlay layer. Only the invisible spacer scrolls.
- Damped scroll (`lerp ~0.08`) so raw wheel never jitters the timeline. Scrubbing backwards is fully supported.
- Scenes are keyframe ranges on the master timeline. Each scene reads `progress`, remaps to local 0–1, mutates refs inside `useFrame` — no React state on the hot path.
- Central `timeline.ts` owns every act range, every beat range, every camera keyframe, and every protagonist morph cue. Single source of truth for choreography.

## Architecture

```text
src/
  routes/index.tsx                 # mounts <Experience/>
  components/
    Experience.tsx                 # scroll rig + Canvas + Overlay + Director
    ScrollRig.tsx                  # spacer + damped progress MotionValue
    SceneDirector.tsx              # active-beat resolver, lazy scene mounting
    three/
      Stage.tsx                    # Canvas, lights, fog, postprocessing stack
      CameraRig.tsx                # keyframed camera + damped springs
      ParticleProtagonist.tsx      # persistent GPU particle system + morph API
      attractors/                  # target fields per protagonist state
      assets/                      # phone, building, people
    scenes/                        # 20 beat components (act-grouped folders)
      act1_arrival/  act2_perception/  act3_genesis/
      act4_intention/  act5_revelation/
    overlay/                       # HTML: search bar, query typer, results card
  lib/
    timeline.ts                    # acts, beats, camera keys, protagonist cues
    useScrollProgress.ts           # damped MotionValue
    useSceneProgress.ts            # per-beat remap
    easings.ts                     # cinematic curves
```

Rules:
- Single `<Canvas>`, single protagonist, single camera rig — for the whole page.
- Scenes toggle visibility; they never remount.
- `SceneDirector` lazy-loads heavy beats with `React.lazy` + `Suspense`, preloading one act ahead.
- No hot-path React state. `progress` is a MotionValue read inside `useFrame`.

## Performance (respected, not worshipped)

Target 60fps desktop, graceful on high-DPI laptops.
- Instanced people, merged building geometry, GPU-driven particle morphs.
- DPR clamped `[1, 1.75]`. Postprocessing degradation ladder defined above.
- `useGLTF.preload`, Draco-compressed assets where GLTFs are used; procedural geometry preferred to keep bundle small.
- `React.memo` on beats; refs + `useFrame` mutations instead of state.

## Responsive

Desktop-first cinematic composition. On `<lg`:
- Camera pulled back, letterbox disabled, overlay typography reflows.
- Anchors switch to vertical (phone bottom-center instead of bottom-right).
- Timeline compresses (fewer vh per beat).
- Protagonist particle count halves; postprocessing drops to bloom + grain only.

## Head metadata

Update `src/routes/__root.tsx` head with real Digital Twin title/description/OG/Twitter. No og:image at root.

## Dependencies to add

`three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`, `framer-motion`, `maath`.

## Deliverable

- Fully realized single-page cinematic experience at `/`.
- 5 acts, 20 beats, one persistent particle protagonist, one continuous camera.
- Cohesive dark cinematic palette as semantic tokens.
- Clean production build with per-act lazy chunks.

## Out of scope (unless you say otherwise)

- Real backend / auth / live search — search and results are choreographed UI.
- Sound design.
- Bespoke GLTF art direction (procedural + primitive geometry with cinematic materials).

Confirm and I'll build it.
