# Document 1: Executive Summary

## What this project is
This project is a cinematic, single-page "scrollytelling" marketing and product reveal website for a "Digital Twin" platform. It tells the story of how a user scans a physical building with their phone, generates an AI-driven 3D twin, and interacts with it using natural language to solve complex spatial search queries (e.g., finding a person based on clothing).

## Overall purpose
The purpose is to create a highly premium, technically impressive, and buttery-smooth narrative experience that wows the user while clearly explaining the abstract concept of a neural-network-powered digital twin. 

## High-level architecture
The application is built on **React 19**, **Three.js** (via **React Three Fiber**), and **Framer Motion**. It uses **TanStack Router** for routing. 
The architecture strongly decouples the DOM/React render lifecycle from the scroll-driven animation lifecycle. Instead of using React state to track scroll percentage (which causes cascading re-renders and lag), scroll position is captured by Framer Motion, smoothed by a spring physics system, and passed out-of-band to a globally accessible `MotionValue`. The 3D scene and the HTML overlay both read this value imperatively during their animation frames, resulting in a strict 60+ FPS experience even with 22,000 particles on screen.

## Technologies
*   **React 19** & **Vite**: Core framework and bundler.
*   **TanStack Router**: Type-safe routing.
*   **Three.js** & **React Three Fiber (R3F)**: 3D rendering pipeline.
*   **Framer Motion**: Spring-physics-based scroll tracking and UI animations.
*   **Tailwind CSS** & **shadcn/ui**: Styling and standard UI components.

## Rendering approach
The project utilizes a **Single-Canvas Architecture**. A fixed `<Canvas>` sits at the back of the DOM hierarchy (`z-0`), whilst a fixed HTML `<Overlay>` (`z-20`) sits on top. As the user scrolls down a tall, empty spacer div (2500vh), the window scroll is mapped to a normalized `[0, 1]` progress value. This value dictates the state of both the 3D world (camera, particles, atmosphere) and the DOM overlay (captions, UI elements).

## Animation philosophy
"Imperative over Declarative for performance." The project aggressively avoids tying high-frequency scroll events to React state. Animations inside the 3D canvas are driven entirely inside `useFrame` loops, directly mutating `Float32Arrays` and `BufferAttributes`. The HTML overlay uses Framer Motion's `useTransform` to interpolate CSS properties directly on the DOM nodes, bypassing React reconciliation entirely.

## Overall development maturity
The codebase represents a highly mature, specialized approach to WebGL scrollytelling. It showcases an expert understanding of Three.js performance limitations, React's render lifecycle constraints, and advanced procedural math (custom vector fields, attractors, damping functions). It is tightly coupled to its specific narrative but architecturally sound.

---

# Document 2: Complete Folder Structure

```text
src/
├── components/
│   ├── Experience.tsx         // Main orchestrator mounting Canvas, Overlay, and scroll spacer.
│   ├── Overlay.tsx            // The DOM UI layer (captions, search bar, result cards).
│   ├── three/
│   │   ├── attractors.ts      // Procedural math functions defining 3D shapes for particles.
│   │   ├── CameraRig.tsx      // Timeline-driven cinematic camera interpolation.
│   │   ├── ParticleProtagonist.tsx // The core 22,000 point BufferGeometry and physics loop.
│   │   ├── Scene3D.tsx        // The root 3D component wrapping the stage and actors.
│   │   └── Stage.tsx          // Post-processing (Bloom, Vignette), Lights, and dynamic Fog.
│   └── ui/                    // shadcn/ui generic components (button, card, dialog, etc.)
├── hooks/
│   └── useScrollProgress.ts   // Framer Motion scroll tracker + spring damping + global MotionValue.
├── lib/
│   ├── easings.ts             // Math utilities (lerp, smoothstep, cubic easings).
│   └── timeline.ts            // The master narrative sequence (Acts and Beats mapping to scroll %).
├── routes/
│   ├── __root.tsx             // TanStack root route, error boundaries, layout wrapper.
│   └── index.tsx              // Landing page route, mounts <Experience />.
├── styles.css                 // Global CSS (Tailwind directives).
└── (router configuration files)
```

### File Responsibilities
*   **`components/Experience.tsx`**: Sets up the 2500vh scroll container. Lazy-loads the heavy 3D canvas so the initial HTML paint is instant. Mounts the HTML overlay.
*   **`lib/timeline.ts`**: The absolute source of truth for the narrative. It divides the experience into 5 "Acts" and 20 "Beats". Each beat corresponds to a scroll range, a caption, and a target 3D shape ("protagonist").
*   **`hooks/useScrollProgress.ts`**: Captures native `scrollYProgress`, applies a spring physics filter (`useSpring`) to remove jagged mouse-wheel steps, and exports a standalone `globalProgress` object that R3F can read without React Context.
*   **`components/three/ParticleProtagonist.tsx`**: The technical masterpiece of the app. It allocates memory for 22,000 points once. In `useFrame`, it calculates physics (velocity, damping, turbulence) and morphs the points toward the active attractor shape defined by the timeline.
*   **`components/three/attractors.ts`**: Contains pure math functions generating specific 3D point clouds (a phone, a building, a neural net, a logo, etc).
*   **`components/Overlay.tsx`**: The HTML counterpart to the 3D scene. Listens to `globalProgress` to crossfade captions and trigger specialized UI components (like the typing search bar) exactly when the 3D scene aligns.

---

# Document 3: Architecture Analysis

## Component Hierarchy
```mermaid
graph TD
    Root[index.tsx] --> Exp[Experience.tsx]
    Exp --> ScrollSpacer[2500vh Div]
    Exp --> Canvas[React Three Fiber Canvas]
    Exp --> Overlay[Overlay.tsx]
    
    Canvas --> Suspense --> Scene3D[Scene3D.tsx]
    Scene3D --> Stage[Stage.tsx]
    Stage --> CameraRig[CameraRig.tsx]
    Stage --> Particles[ParticleProtagonist.tsx]
    Stage --> PostProcessing[Bloom & Vignette]
    
    Overlay --> BeatUI[BeatUI (Search, Chips, Cards)]
    Overlay --> Captions[Framer Motion Text]
```

## State Management & Scroll Architecture
React state is deliberately avoided for continuous values. 
1. `useScroll()` tracks the raw DOM scroll.
2. `useSpring()` applies physics damping to the scroll.
3. `useMirrorProgressToGlobal()` syncs this to a non-React `MotionValue` called `globalProgress`.
4. R3F components (`ParticleProtagonist`, `CameraRig`) and Framer Motion DOM elements (`Overlay`) read `globalProgress.get()` inside their requestAnimationFrame loops.
5. React state is ONLY used in `Overlay.tsx` to detect when a discrete `BeatId` or `ActId` changes, triggering a CSS fade transition for text.

## Rendering Pipeline
1. **Clear & Background**: Driven by `Stage.tsx`, the clear color and exponential fog color dynamically shift based on the current Act's assigned HSL hue.
2. **Opaque/Transparent Pass**: The `ParticleProtagonist` renders a single `THREE.Points` object with `AdditiveBlending`, `depthWrite: false`, and `vertexColors: true`.
3. **Post-Processing**: `EffectComposer` applies a high-intensity threshold Bloom (to make the additive particles glow like neon) and a heavy Vignette.

## Particle Architecture
The system avoids instancing multiple geometries. Instead, there is one giant point cloud (22,000 vertices). When the timeline transitions from Beat A to Beat B, the target positions for all 22,000 points instantly update to the new shape. The physics loop (using velocity, acceleration, and damping) naturally handles the transition, causing the points to swarm and reform smoothly.

---

# Document 4: Scene Breakdown

The timeline is divided into 5 Acts and 20 Beats.

### Act I: Arrival (Beats: heroLogo, phoneRise, phoneDock, floorPlan)
*   **Purpose**: Establish the brand and the primary tool (the smartphone).
*   **Visuals**: Particles form the "DT" Logo, then morph into a 3D rectangular phone, then flatten into a 2D floor plan. Dark blue-black atmosphere.
*   **Camera**: Locked wide (35mm), slight breathing.
*   **DOM Overlay**: Anamorphic black bars (letterbox) are visible to create a cinematic intro. Minimal text.

### Act II: Perception (Beats: phoneScan, featureDetect, nnGenerate, nnToTwin)
*   **Purpose**: Explain how physical space becomes digital data.
*   **Visuals**: Particles form a sweeping scanner, then land on grid intersections, form a 3D neural network graph, and finally collapse into a dense building volume.
*   **Camera**: Orbital arc around the subject. Shallow depth feel.
*   **DOM Overlay**: Letterbox fades out. Captions explain "Light finds structure."

### Act III: Genesis (Beats: buildingReveal, peopleWalk)
*   **Purpose**: Show the generated Digital Twin and its live data.
*   **Visuals**: Particles arrange into multi-story building floors (voxels), then transition to a sparse, chaotic drifting volume simulating people moving through the space (motes).
*   **Camera**: Crane up-and-back reveal, widening to a 24mm FOV.

### Act IV: Intention (Beats: searchBar, queryType, scrollBridge, aiReason, nnActivate)
*   **Purpose**: Introduce the core UX — Natural Language Search.
*   **Visuals**: Particles string out into a horizontal reading line (tokens), then stack into capsules (chips) representing reasoning steps, then morph back into a neural graph (pulses).
*   **Camera**: Intimate dolly-in on the center (34mm to 38mm).
*   **DOM Overlay**: A massive glassmorphic search bar fades in, auto-typing: *"Find the person in the red jacket, floor 2, last hour."* Reasoning chips (steps like "Retrieve embeddings") cascade onto the screen.

### Act V: Revelation (Beats: vectorSearch, multiCam, reid, locateTarget, resultsUI)
*   **Purpose**: The AI delivers the final spatial intelligence result.
*   **Visuals**: Particles form high-dimensional vector clusters (cloud), then 4 converging camera frustums, then 3 vertical ID cards, and finally a drop-pin.
*   **Camera**: Fly-through the point cloud, rapid push-in on the frustums, ending in a calm top-down settle (34mm).
*   **DOM Overlay**: Re-ID camera match cards appear with percentage confidences, followed by the final "Subject Located" UI card prompting user action.

---

# Document 5: Animation System

## Motion & Interpolation
The entire application is driven by a single normalized scalar `[0,1]` representing scroll percentage.

## R3F useFrame Loop
Animations inside WebGL do not use Keyframe Tracks or Tweening libraries. They use continuous mathematical evaluation:
1. Every frame, read `globalProgress.get()`.
2. Find the current Beat from `timeline.ts`.
3. Set the `currentTarget` attractor.
4. Calculate a force vector `dx, dy, dz` pointing from the particle's current position to its target position.
5. Apply force to `velocity`, apply `damping` to velocity, apply `velocity` to `position`.
6. Apply a time-based sine wave turbulence `Math.sin(t + hue)` based on the `Act.hue`.

## Camera Interpolation
The `CameraRig.tsx` defines a `KEYS` array. Each key specifies a normalized time (`at`), `pos`, `look`, and `fov`. 
The `sample(p)` function iterates through the keys, finds the two keys wrapping the current progress `p`, remaps `p` to a local `0..1` value, applies an `easeInOutCubic` easing, and lerps the values. 
Finally, the camera applies a critically damped follow: `currentPos.lerp(tmpPos, k)` to smooth out instantaneous jumps and add cinematic weight.

---

# Document 6: Particle System

## Architecture
Located in `ParticleProtagonist.tsx` and `attractors.ts`.
*   **Memory**: A single `Float32Array` of size `22000 * 3` is created for positions, colors, and velocities.
*   **Cache**: `buildAttractorCache` pre-computes the target positions and colors for all 16 shapes (logo, phone, graph, etc) upon mount. This uses ~11MB of RAM but costs zero CPU during scroll.
*   **GPU Usage**: Rendering is extremely cheap because it's a single `gl.drawArrays(GL_POINTS)` call.
*   **Materials**: `THREE.PointsMaterial` with `additiveBlending`. The size of the points dynamically changes based on the active beat (e.g., smaller for 'voxels' to look like architecture, larger for 'logo' to look like a hologram).

## Data Flow & Physics
```math
\vec{F} = (\vec{P}_{target} - \vec{P}_{current}) \times attract
\vec{T} = \sin(t) \times turbulence
\vec{V}_{t+1} = (\vec{V}_{t} + \vec{F} + \vec{T}) \times (1 - damping)
\vec{P}_{t+1} = \vec{P}_{t} + \vec{V}_{t+1}
```
This pseudo-spring physics allows the particles to organically untangle themselves when transitioning between drastically different shapes (e.g., a phone to a neural network). 

---

# Document 7: Camera System

## Philosophy
The camera acts as a silent observer, mimicking real-world cinematic lenses and mounts (cranes, dollies).

## Keyframes & Movement
Defined in `CameraRig.tsx`:
*   **Act I**: `[0, 0, 4.2]`, 35mm. Slowly pushes in to `[0.2, 0.0, 3.4]`.
*   **Act II**: Orbital tracking. X coordinates move from `-1.8` to `1.8`, sweeping around the center.
*   **Act III**: Crane shot. Y coordinates increase to `2.0`, looking down (`-0.1`).
*   **Act V**: Fly-through. Z rapidly decreases to `1.6`, then settles back up to a top-down view.

The camera incorporates a continuous per-frame noise function (`Math.sin(t) * 0.05`) to simulate human handheld breathing.

---

# Document 8: Overlay/UI System

## Synchronization
The DOM Overlay uses Framer Motion components (`<motion.div>`). Because Framer Motion allows binding CSS properties directly to `MotionValues`, the HTML elements remain perfectly synced with the Three.js canvas without causing React renders.

## HTML Elements
*   **Captions**: Absolute positioned at bottom-left. React state tracks the active `BeatId`. When it changes, AnimatePresence crossfades the DOM nodes.
*   **BeatUI**: Renders specialized HTML components based on the beat:
    *   `SearchBarUI`: Uses a standard React `useEffect` interval to simulate typing "Find the person in the red jacket..."
    *   `ReasoningChips`: Staggered animation using Framer Motion `delay`.
    *   `ReidCards`: Progress bars simulating AI confidence loading.
    *   `ResultsCard`: A highly styled, glassmorphic UI card mimicking a premium enterprise dashboard.

---

# Document 9: Performance Analysis

## Optimization Techniques
1.  **State Bypassing**: `globalProgress` entirely bypasses the React reconciler.
2.  **Pre-computation**: All 16 complex 3D shapes are calculated once on mount and cached in memory.
3.  **Buffer Geometry**: Modifying raw `Float32Array` data and flagging `needsUpdate = true` is the fastest way to mutate vertices in Three.js.
4.  **No Frustum Culling**: `pts.frustumCulled = false` prevents the CPU from calculating bounding boxes for 22,000 moving points every frame.
5.  **Render Target limitations**: `EffectComposer` is configured with `multisampling={0}` to save GPU bandwidth, relying on high DPI displays instead of MSAA.

## Potential Bottlenecks
*   The `for` loop inside `ParticleProtagonist` iterates 22,000 times per frame on the main CPU thread. In JavaScript, this takes ~1-3ms, which is perfectly fine for 60FPS (budget 16ms), but could become a bottleneck on severely throttled mobile devices.
*   If the particle count is increased to >100,000, this CPU loop will drop frames. The solution would be to move the physics into a GLSL Vertex Shader (GPGPU) or Compute Shader.

---

# Document 10: Data Flow

```mermaid
graph TD
    User[User Scrolls] --> Window[window.scrollY]
    Window --> Framer[useScroll]
    Framer --> Spring[useSpring Damping]
    Spring --> Global[globalProgress MotionValue]
    
    Global --> Timeline[timeline.ts: findBeat]
    
    Timeline --> ReactState[Overlay React State]
    ReactState --> DOM[HTML Fade Animations]
    
    Global --> Cam[CameraRig useFrame]
    Cam --> CamMath[Interpolate Pos/Look/FOV]
    CamMath --> ThreeCam[Camera updates]
    
    Timeline --> Parts[ParticleProtagonist useFrame]
    Parts --> Physics[Calculate Forces]
    Physics --> Array[Float32Array Mutated]
    Array --> GPU[GPU Draw Call]
    
    GPU & DOM --> Final[Screen Render]
```

---

# Document 11: Design System

## Visual Language
The aesthetic is "Cinematic Dark Tech". It implies advanced intelligence, precision, and depth.
*   **Colors**: Deep near-black background (`HSL(hue, 0.35, 0.045)`). The hue shifts based on the narrative Act (Blue -> Teal -> Amber -> Magenta -> Cyan).
*   **Typography**: Clean sans-serif for body (`font-light`), and monospace (`font-mono`) with heavy tracking (`tracking-[0.3em]`) for technical labels, implying machine output.
*   **Materials**: The 3D world has no solid surfaces. Everything is composed of additive light points, representing data, embeddings, and intelligence rather than physical mass.
*   **Lighting & Post**: Intense neon glow achieved via thresholded Bloom. Vignette focuses the eye on the center. A motivated point light and two directional rim lights give the flat particles a subtle 3D volumetric shading.

---

# Document 12: Engineering Review

## Strengths
*   **Impeccable Performance Architecture**: The decision to separate continuous scroll data from React state demonstrates senior-level knowledge of browser rendering.
*   **Single-Canvas Design**: Prevents context-loss and heavy setup/teardown costs associated with multiple Three.js canvases.
*   **Modularity of Math**: The `attractors.ts` file acts as a clean library of pure math functions, making it trivial to add new shapes without touching the render loop.

## Weaknesses & Technical Debt
*   **Hardcoded Values**: `CameraRig.tsx` contains magic numbers for positions and FOV. `timeline.ts` contains hardcoded beat lengths. This makes the experience difficult to edit via a CMS or visual editor.
*   **CPU-Bound Particles**: As mentioned in Document 9, iterating 22,000 points on the CPU is a hard ceiling. GPGPU (FBOs) would be required for the next level of visual fidelity.
*   **Responsiveness**: The camera FOV and positions are optimized for widescreen/desktop ratios. On very narrow mobile screens, the 3D shapes might clip the edges since the camera distance isn't dynamically scaled based on aspect ratio.

## Maintainability
Very high for an engineer familiar with R3F. The separation of concerns between `timeline.ts` (what happens when), `attractors.ts` (what things look like), and `ParticleProtagonist.tsx` (how things move) is excellent.

---

# Document 13: Future Development Guide

## To any AI or Engineer continuing this project:

### 1. Modifying the Narrative (Safe)
To add a new scene or change the story, **do not touch the React components**. 
Go to `lib/timeline.ts`. Add a new `Beat` to the `raw` array. Assign it an existing `protagonist` shape. Adjust the `len` (length) property to control how much scroll distance it occupies.

### 2. Adding a New 3D Shape (Safe)
Go to `components/three/attractors.ts`. 
Create a new function matching the `Filler` signature. Write your procedural math to fill the `x,y,z` array. Add the function to the `ATTRACTORS` export object. Then, reference this new key in `timeline.ts`.

### 3. Modifying the Camera (Moderate)
Go to `components/three/CameraRig.tsx`. The `KEYS` array dictates the camera path. If you added a new Act in `timeline.ts`, you MUST add corresponding camera keys here, mapping to the new `ACT[x].start` and `ACT[x].end` values.

### 4. Dangerous Places to Modify
*   **DO NOT** convert `globalProgress` back into a React state variable (e.g., `useState`). You will destroy the 60FPS performance and cause thousands of unnecessary DOM reconciliations.
*   **DO NOT** try to use `<points>` declaratively mapping over an array in JSX (e.g. `array.map(p => <point position={p} />)`). Stick to the imperative `Float32Array` mutation inside `useFrame`.

### 5. Recommended Future Improvements
*   **Mobile Responsiveness**: Inside `CameraRig.tsx`, multiply the target `fov` or `pos.z` by a factor derived from `useThree((state) => state.viewport.aspect)`. If aspect < 1 (mobile), push the camera back so the shapes fit on screen.
*   **GPGPU Migration**: If the product team requests 100,000+ particles, migrate `ParticleProtagonist` to use `glsl` Compute Shaders or FBOs (Frame Buffer Objects) so the physics loop runs on the GPU.
*   **Dynamic Assets**: Currently, the floor plan and building are generated procedurally via math (`voxels`, `features`). For a production release, you might want to replace `features` with a function that parses a real JSON array of points exported from the company's backend.
