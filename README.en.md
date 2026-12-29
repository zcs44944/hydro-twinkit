# HydroTwinKit · Water Engineering Digital Twin Kit

[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-online-2ea043?logo=github)](https://zcs44944.github.io/hydro-twinkit/)
[![Vue 3](https://img.shields.io/badge/Vue-3.5-42b883?logo=vuedotjs)](https://vuejs.org/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL-000000)](https://threejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue)](LICENSE)

> **语言 / Language：** [简体中文](README.md) · [English](README.en.md)

**Live Demo:** <https://zcs44944.github.io/hydro-twinkit/>  
**Source:** <https://github.com/zcs44944/hydro-twinkit>

---

## Feature Showcase

![HydroTwinKit seven-scene carousel](docs/assets/v2/preview-carousel.gif)

*The animated carousel cycles through 7 representative scenes ([lightweight WebP version](docs/assets/v2/preview-carousel.webp)). Expand the section below for still screenshots and captions.*

<details>
<summary>📷 Expand still screenshots & captions (7 scenes)</summary>

**1. Site Overview · Normal Water Supply**

![Overview](docs/assets/v2/preview-overview.png)

The 23.7 m concrete arch-gravity dam, regulating reservoir, headrace, two intake channels, main pump house, 10-bay sluice gate, deeply incised downstream channel, and supply/drain/overflow networks are shown together. Three water levels create visible elevation drops; levels, gate openings, pump status and rainfall respond to the selected scenario — all simulated client-side.

**2. Main Dam · Three Gorges-Style Layered Spillway & Powerhouse**

![Main dam](docs/assets/v2/preview-dam.png)

The 23.7 m straight gravity dam has a lowered overflow crest connecting the crest road bridge. Interactive components cover 5 radial surface gates, 6 deep outlets, 3 bottom outlets, both dam-toe powerhouses and 6 turbine-generator sets, 6 intake structures, twin five-stage ship locks with miter gates, a vertical ship lift, crest cranes and a staff gauge. In the heavy-rain scenario the reservoir rises from 9.00 m to 12.60 m and all three outlet tiers discharge together.

**3. Entity Details · Tight Highlight & Live Metrics**

![Entity details](docs/assets/v2/preview-detail.png)

Clicking a discharge outlet, sluice bay, pump unit or pipe segment applies surface emissive tint plus tight edge outlines (no bounding-box helper). The detail card shows category, live simulated metrics, design parameters, process notes, an independent on/off switch, linked pipe status and a focus button.

**4. Entity-Aware Camera Focus · Main Transformer**

![Transformer focus](docs/assets/v2/preview-locate-transformer.png)

"Focus on this entity" computes the camera position from the object's actual bounding box and camera FOV, so even small assets such as transformers, level gauges and flow meters frame accurately instead of relying on coarse presets.

**5. Equipment Switching & Pipe Flow Topology**

![Outlet closed](docs/assets/v2/preview-outlet-off.png)

Closing outlet #1 rotates its butterfly valve disc, drops the flap gate, and smoothly stops flow in the connected and affected downstream segments (turning them stagnant amber). Translucent pipe shells reveal turbulent water cores and fine bubbles — no oversized arrow decals.

**6. Flood Discharge · Gate & Turbulence Animation**

![Flood discharge](docs/assets/v2/preview-flood.png)

Under heavy-rain alert conditions, all ten gate bays ease open with synchronized hoist stems, spillway jets pour through each opening, all three pumps engage, and the downstream level rises from 1.98 m to 4.55 m, spilling onto the riverbank terrace with visible wet-shore and high-water marks. Every bay can still be operated individually — closing a bay removes its jet immediately.

**7. Facility & Pipe Catalog · Per-Item Switching**

![Catalog](docs/assets/v2/preview-catalog.png)

Browse all 79 hydraulic entities and 15 interconnected pipe segments (including all dam spillway tiers, turbines, intakes, ship-lock gates and cranes) in one list, inspect details, toggle each item independently, or reset all device states.

</details>

---

## Overview

HydroTwinKit is a **Vue 3 + Three.js pure front-end 3D visualization kit** for water conservancy, drainage and pipe network engineering. It serves both as a complete GitHub Pages demo platform and as a reusable `<HydroTwinViewer>` component that can be embedded in any Vue 3 application.

The scene follows a realistic Three Gorges-style hydraulic hub with three water-level drops: an upstream 23.7 m straight concrete gravity dam and regulating reservoir (5 surface bays, 6 deep outlets, 3 bottom outlets, left/right dam-toe powerhouses with 6 turbine-generator units, 6 intake structures, twin five-stage ship locks, a vertical ship lift, crest gantry cranes and a staff gauge — 39 interactive dam entities); a continuous headrace channel; an elevated left-bank pumping station (apron 13.50 m, above the 9.20 m design flood level, protected by a floodwall and fed from the headrace via two embanked intake channels) with 3 axial-flow units and individual discharge outlets; a 10-bay regulating sluice; a deeply incised downstream channel with floodplain terraces; transparent supply/drain/overflow networks, valves, manholes, a management station, transformers and sensors — 79 independently clickable entities, most of them switchable.

> **Disclaimer**: This is a static front-end demonstration only. There is no backend, database or live telemetry. All water levels, flows, rainfall, operating conditions and device states are simulated on the client for learning and reference, and must **not** be used for real operation or safety verification.

## Key Features

| Module | Description |
| --- | --- |
| **Reusable Vue component** | `src/twin/` exports `<HydroTwinViewer>`, `HydroTwinPlugin` and `TwinEngine` with a standard props / events / defineExpose contract and container-aware sizing |
| **Data-driven scenario** | Inject `facilities`, `pipelines`, `conditions`, `labels`, `layers` and `views` via `scenario`; schema validation at startup |
| **Fine-grained entities** | 39 interactive dam entities (dam body, 5 surface bays, 6 deep outlets, 3 bottom outlets, two dam-toe powerhouses with 6 turbine units, 6 intakes, twin ship locks with 4 miter-gate sets, ship lift, 2 crest cranes, staff gauge), individual pump units, discharge outlets, 10 sluice bays, 15 connected pipe segments, valves and sensors |
| **Realistic hub layout** | Straight gravity dam spans a continuous headrace; left-bank station apron at 13.50 m sits above the 9.20 m design flood level behind a floodwall, drawing water through embanked intakes; dam-toe powerhouses discharge into the headrace; the sluice spans the same main channel |
| **Declarative flow topology** | Pipes declare `flowGate` dependencies on devices and upstream segments; closing an outlet, pump or valve automatically stops connected and downstream flow |
| **Realistic water & elevation drops** | Reservoir / headrace / downstream surfaces form 3–10 m drops; GLSL turbulent pipe cores with fine bubbles; fBm wind waves, shore foam and dam/sluice spillway jets; frame-rate-independent level easing with wet-shore and high-water marks |
| **Equipment animation** | Eased radial and vertical gate lifting with hoist stems, butterfly valve rotation and flap gates, bottom-outlet gate travel, handwheel motion, and inertial pump rotor spin-up/down |
| **Realistic rain & detailed landscape** | Slanted instanced rain streaks driven by wind with intensity-scaled density and length; water-surface rain ripples, overcast sky and fog/sunshift; high-relief ridges, stratified rock slopes, bank boulders, road lighting, multi-tier tree crowns and shrubs |
| **Tight surface highlight** | Emissive tint plus edge outlines conform to the clicked geometry instead of a bounding box |
| **Entity-aware camera focus** | Computes camera position from the entity's bounding box and FOV for accurate framing of any asset |
| **Eight-step guided demo** | Top navigation walks through 8 curated scenes with camera presets, conditions and explanatory captions |
| **Rich interaction** | 4 operating conditions driving three water levels, gates, pumps, rain and alarms; distance/elevation measurement, layer & entity visibility, collapsible sidebars, 6 smooth eased camera presets |
| **Zero external asset dependency** | Procedural Canvas textures and GLSL shaders — no API token, no external basemap tiles, works offline |

## Quick Start

```bash
npm install
npm run dev          # http://127.0.0.1:5173
npm run build        # static site -> dist/
npm run build:lib    # reusable ESM library -> dist-lib/
npm run preview      # preview production build
```

Regenerate the README carousel and screenshots (start the dev server first):

```bash
node scripts/capture-preview.mjs
python scripts/build-carousel.py
```

## Reuse in Another Vue 3 Project

```vue
<script setup>
import { ref } from 'vue';
import { HydroTwinViewer, createDemoScenario } from './twin/index.js';
import 'hydro-twinkit/style.css';

const scenario = createDemoScenario();
const condition = ref('normal');
const entityStates = ref({ 'pump-outlet-1': false });
</script>

<template>
  <div style="height: 600px">
    <HydroTwinViewer
      v-model:condition="condition"
      :scenario="scenario"
      :entity-states="entityStates"
    />
  </div>
</template>
```

Or register globally with `app.use(HydroTwinPlugin)`, or use `TwinEngine` directly without Vue. Call `focusEntity(id, kind)` to frame any entity by its bounding box. See the [Second Creation Guide](docs/SECOND_CREATION.md) for details.

## Project Structure

```text
src/
├── config/        Default configuration (branding, tour script, rendering, layers/views/styles)
├── domain/        Scenario data, schema validation & flow topology solver (no Three/Vue dependency)
├── twin/          ★ Reusable 3D library (HydroTwinViewer + TwinEngine + core/builders/geometry/materials/loaders)
├── ui/            Dashboard controller and shared UI panels
├── views/         Page layer and viewRegistry
├── styles/        Design tokens and dashboard styles
└── App.vue        Application shell
docs/              ARCHITECTURE · DATA_SCHEMA · ROADMAP · SECOND_CREATION · assets/ screenshots & carousel
scripts/           Preview capture and carousel generation
```

## GitHub Pages Deployment

`vite.config.js` uses `base: './'`, and `public/.nojekyll` plus the Actions workflow ensure static assets load correctly under a repository subpath. Pushing to `main` triggers `.github/workflows/deploy.yml` (`npm ci && npm run build`) to publish `dist/`. Select **GitHub Actions** under **Settings → Pages → Source**.

## Why Three.js Instead of Cesium / Mars3D?

Three.js with procedural geometry avoids API tokens, external basemap tiles and network dependency, making the demo reliable on GitHub Pages and easy for others to clone and run. The `builders` override interface leaves room for a Cesium/Mars3D adapter or real glTF/GLB assets later. See [ROADMAP.md](docs/ROADMAP.md).

## Support

If this project helps your learning or customization, you can buy the author a coffee:

<img src="public/reward-code.png" alt="Reward QR Code" width="240" />

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Scenario Data Schema](docs/DATA_SCHEMA.md)
- [Roadmap](docs/ROADMAP.md)
- [Second Creation & Integration](docs/SECOND_CREATION.md)

**License:** [MIT](LICENSE)
