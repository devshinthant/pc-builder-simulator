# PC Build Lab: 3D PC Building Simulator

An interactive 3D trainer for assembling a desktop PC: prep the board on an
anti-static mat, seat the CPU, RAM and M.2 drive, mount everything in an ATX case,
route the power cables, then power on and read the POST result.

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck
npm run build
```

Stack: React 19 · TypeScript · Vite · Tailwind v4 · three.js · @react-three/fiber 9 ·
@react-three/drei 10 · @react-spring/three 10 · Zustand 5. All dependencies are pinned to exact versions.

## Folder structure

```
src/
├── types/schema.ts        # The data contract: parts, sockets, ports, rules, presets, steps
├── data/                  # Pure metadata. Adding content usually means editing only these files.
│   ├── dimensions.ts      # Shared physical dimensions (metres)
│   ├── parts.ts           # Inventory: PartDef per component (+ model source)
│   ├── sockets.ts         # Snap targets, their host, mechanism and placement rules
│   ├── ports.ts           # Cable ports + connector specs (colour, radius, plug size)
│   ├── cameraPresets.ts   # Fixed and anchor-relative camera presets
│   └── steps.ts           # Guided-build steps (done = declarative Conditions)
├── logic/                 # Framework-free, unit-testable rules engine
│   ├── rules.ts           # holds(), assessInstall/Remove/Connect, topology helpers
│   └── post.ts            # runPost(): PWR → CPU → DRAM → VGA → BOOT diagnostics
├── store/                 # Zustand, one store composed from slices
│   ├── buildSlice.ts      # installed parts, selection, drag, install/move/remove
│   ├── cableSlice.ts      # connections, held cable, pick/connect/unplug
│   ├── uiSlice.ts         # toasts, camera requests, inspect, labels, power/POST
│   └── index.ts           # useStore, buildState(), useBuildState()
├── scene/                 # Everything inside <Canvas>
│   ├── Scene.tsx          # Shadow-casting key light, root composition
│   ├── Studio.tsx         # Shared studio environment + Neutral tone mapping (scene and Inspect)
│   ├── textures.ts        # Procedural canvas textures: PCB, brushed metal, wood, mesh, braid, labels
│   ├── shapes.ts          # Cached geometry: bevelled boxes, extrusions, bent pipes
│   ├── Hierarchy.tsx      # host → sockets → installed part → its sockets (recursive)
│   ├── Case.tsx · Workbench.tsx · CameraRig.tsx · Fan.tsx · Label.tsx
│   ├── anchors.ts         # Registry of live socket/port/part nodes (camera + cables)
│   ├── materials.tsx      # <Mat>/<RgbMat>/<Box>/<Shaped>/<Face>: one switch for ghost/hover/selected
│   ├── power.ts           # useFansOn / useRgbOn derived from POST state
│   ├── parts/             # PartModel (procedural | glTF), PartPreview, procedural meshes
│   ├── sockets/Fixture.tsx# Slot hardware + mechanism animations
│   └── cables/            # PortNode (headers, hit-boxes, plugs) + bezier TubeGeometry cables
└── hud/                   # 2D overlays: TopBar, Inventory, StepGuide, PowerPanel, ActionBar, InspectModal
```

**Dependency direction:** `types` ← `data` ← `logic` ← `store` ← `scene`/`hud`.
`logic/` never imports React or three, so the rules and POST can be tested in isolation.

## Core ideas

- **Hierarchical sockets.** Every socket and port has a `host` (`world`, `case`, or a part id).
  An installed part renders *inside* its socket's group, so moving the motherboard from the
  mat to the tray carries the CPU, RAM, cooler and SSD with it, and cables follow.
- **Declarative rules.** Sockets and ports carry `Rule[]` (`block` | `warn`) over `Condition`s,
  for example "PCIe needs the board in the case" (block) or "mounted before the CPU" (warn).
  The same `Condition` type drives guide-step completion.
- **Three highlight levels.** Green = recommended, amber = allowed with a caveat
  (e.g. RAM in A1/B1), red = blocked (the reason shows on click).
- **Mechanisms are socket-owned.** The CPU retention lever and load plate, DIMM latches, PCIe
  latch and M.2 screw animate from socket state: `open` while a fitting part is selected or
  seating, closed once the part's install spring reports `locked`.

## Dropping in real models (.glb / .gltf)

1. Put the file in `public/models/`, e.g. `public/models/gpu.glb`.
2. In `src/data/parts.ts`, change the part's model source:
   ```ts
   model: { type: 'gltf', url: '/models/gpu.glb', scale: 1, offset: [0, 0, 0], rotation: [0, 0, 0] },
   ```
3. **Origin convention:** the model's origin must be its mating point with the socket
   (bottom-centre of a CPU, centre of a GPU's gold fingers, back face of the motherboard).
   Units are metres. Fix any mismatch with `offset`/`rotation`; nothing else needs to change.

Ghost previews automatically swap glTF materials for the translucent ghost material.
If a real motherboard model already includes its slots, you can skip the procedural
fixtures by setting those sockets' `mechanism` to `'none'`. To animate the model's own
latches, drive its named nodes from the socket state the same way `Fixture.tsx` does.

## How to use

- **Place a part:** click it in the drawer (or drag it into the scene), then click a glowing target.
  Hovering a target shows a ghost silhouette.
- **Move or remove:** click an installed part, then pick a new target (or Remove). Parts with
  things installed on them, or cables plugged in, must be cleared first.
- **Cables:** click a glowing PSU socket (or the case's front-panel leads), then the matching
  header. Click a connected port to unplug the cable and pick it up again. `Esc` cancels.
- **Inspect:** a 360° close-up with an explanation of what the part does.
- **Power On:** runs POST. Fans spin if the board gets power; the debug LED for the first failing
  stage stays lit, with a fix for each issue. RGB lights up on success.

Dev only: `window.__store` exposes the Zustand store in the browser console.

## Phase roadmap

- **Phase 1 (this build):** case, bench, all 8 parts as procedural meshes, snap-to-socket with
  ghosts and mechanisms, 4 cable types, inspect mode, guided steps, POST.
- **Phase 2:** real glTF models; cables routed behind the tray through grommets (waypoints on
  `PortDef`); EPS/PCIe cable management scoring; thermal paste step; GPU support bracket.
- **Phase 3:** physics-feel drag (pointer-follow with snap radius in screen space), touch
  drag support, free-build mode with part choices and a compatibility checker (socket, wattage, clearance).
