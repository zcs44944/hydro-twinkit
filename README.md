# 水工数字孪生套件 · HydroTwinKit

[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-online-2ea043?logo=github)](https://zcs44944.github.io/hydro-twinkit/)
[![Vue 3](https://img.shields.io/badge/Vue-3.5-42b883?logo=vuedotjs)](https://vuejs.org/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL-000000)](https://threejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue)](LICENSE)

**在线演示 / Live Demo：** <https://zcs44944.github.io/hydro-twinkit/>  
**源码仓库 / Repository：** <https://github.com/zcs44944/hydro-twinkit>

---

## 中文介绍

### 项目定位

HydroTwinKit 是一套面向水利、排水与管网工程从业者的 **Vue 3 + Three.js 纯前端三维可视化套件**。它既是可直接部署到 GitHub Pages 的完整演示平台，也是一个可独立嵌入其他 Vue 3 项目的 `<HydroTwinViewer>` 组件。

项目演示了一座典型泵站枢纽：主泵房、3 台立式轴流泵机组与独立出水口、两条进水渠与渠首检修闸门、十孔泄水闸（每孔独立开合）、消力池、透明输水/排水/溢流管网、阀门与检查井、管理站与主变、水位计与流量计等 40+ 个可单独点击、单独启停的构件。

> **重要声明**：本项目为纯前端静态演示，无后端服务、无数据库、不接入实时采集数据；全部水位、流量、雨量、工况与设备状态均为前端模拟值，仅用于技术交流、方案演示与二次创作参考，**不可用于实际工程调度或安全校核**。

### 核心能力

| 模块 | 说明 |
| --- | --- |
| **可复用组件** | `src/twin/` 提供 `<HydroTwinViewer>`、`HydroTwinPlugin`、`TwinEngine`，采用 props / events / defineExpose 标准契约，容器自适应，可嵌入任意 Vue 3 页面 |
| **数据驱动场景** | `scenario` 注入设施、管线、工况、标注、图层与视角；启动期 Schema 校验；替换工程数据无需改渲染代码 |
| **细粒度构件** | 泵站分机组/出水口/前池，闸室分 10 个独立闸孔，管网分 11 段可独立启停的管段，并配阀门、检查井、流量计与监测点 |
| **紧贴模型高亮** | 点击后以表面自发光 + 几何轮廓线贴合高亮，不使用包裹整组的外接长方体 |
| **透明管段与水流** | 透明管壳内可见流动水芯、滚动箭头与流向粒子；管段/阀门/出水口关闭后水流停止并变为琥珀色隔离态 |
| **八幕演示导览** | 顶部 8 个导航项对应 8 段依次演示画面（总览、感知、供水、调度、运行、检修、管理站、运维），支持上一幕/下一幕 |
| **工况与交互** | 4 种工况联动水位、闸门、机组、雨幕与预警色；距离/高程量测；图层与单体显隐；左右侧栏可收起；5 组丝滑预设视角 |
| **零外部资源门槛** | 地形、水面、混凝土、护坡与流向纹理均由程序化 Canvas + GLSL 生成，免 Token、免外网瓦片，离线可跑 |

### 功能截图

**全局总览（正常输水工况）**

![全局总览](docs/assets/preview-overview.png)

**泄洪排涝工况（十孔闸全开、预警高亮、下游翻花）**

![泄洪排涝](docs/assets/preview-flood.png)

**设施与管段清单（支持逐项启停）**

![设施清单](docs/assets/preview-catalog.png)

**构件选中：紧贴高亮 + 实时模拟指标 + 独立开关**

![构件详情](docs/assets/preview-detail.png)

### 快速开始

```bash
npm install
npm run dev          # 本地开发 http://127.0.0.1:5173
npm run build        # 构建 GitHub Pages 静态站点到 dist/
npm run build:lib    # 构建可复用组件库到 dist-lib/
npm run preview      # 预览构建产物
```

生成 README 截图（需先启动 dev 服务）：

```bash
node scripts/capture-preview.mjs
```

### 在其他 Vue 3 项目中复用

```vue
<script setup>
import { ref } from 'vue';
import { HydroTwinViewer, createDemoScenario } from './twin/index.js';
import 'hydro-twinkit/style.css'; // 使用 build:lib 产物时引入

const scenario = createDemoScenario();
const condition = ref('normal');
const entityStates = ref({ 'pump-unit-3': { on: true }, 'pipe-overflow-a': { on: false } });

function onSelect(entity) { console.log('选中构件', entity); }
function onMeasure(res) { if (res) console.log(res.distance.toFixed(2), 'm'); }
</script>

<template>
  <div style="height: 600px">
    <HydroTwinViewer
      v-model:condition="condition"
      :scenario="scenario"
      :entity-states="entityStates"
      @select="onSelect"
      @measure="onMeasure"
    />
  </div>
</template>
```

也可通过 `app.use(HydroTwinPlugin)` 全局注册 `<HydroTwinViewer>`，或直接使用无框架依赖的 `TwinEngine`。完整参数与二创方式见 [跨项目集成指南](docs/SECOND_CREATION.md)。

### 目录结构

```text
src/
├── config/        默认配置（品牌、导航演示脚本、渲染参数、图层/视角/介质配色）
├── domain/        示例场景领域数据与 Schema 校验（零 Three/Vue 依赖）
├── twin/          ★ 可复用三维组件库（HydroTwinViewer + TwinEngine + core/builders/geometry/materials/loaders）
├── ui/            演示看板控制器与通用面板组件
├── views/         页面层与 viewRegistry
├── styles/        设计令牌与仪表盘样式
└── App.vue        应用外壳
docs/              ARCHITECTURE · DATA_SCHEMA · ROADMAP · SECOND_CREATION · assets/截图
scripts/           本地预览截图脚本
```

### 部署到 GitHub Pages

`vite.config.js` 使用 `base: './'`，`public/.nojekyll` 与 Actions 工作流确保仓库子路径下静态资源正常加载。推送到 `main` 后，`.github/workflows/deploy.yml` 自动执行 `npm ci && npm run build` 并发布 `dist/`。在仓库 **Settings → Pages → Source** 中选择 **GitHub Actions** 即可。

### 技术选型说明

渲染引擎采用 Three.js + 程序化几何/纹理，而非 Cesium/Mars3D，是为了免 Token、免外网瓦片、离线可跑且 GitHub Pages 国内访问稳定；`builders` 覆盖接口已预留，后续可接入 Cesium/Mars3D 适配层或真实 glb 模型。详见 [迭代路线规划](docs/ROADMAP.md)。

### 赞赏支持

如果这个项目对你的学习或二创有帮助，欢迎请作者喝杯咖啡：

<img src="public/reward-code.png" alt="赞赏码" width="240" />

### 相关文档

- [架构与模块边界](docs/ARCHITECTURE.md)
- [场景数据契约](docs/DATA_SCHEMA.md)
- [迭代路线规划（优化版）](docs/ROADMAP.md)
- [二创与跨项目集成指南](docs/SECOND_CREATION.md)

---

## English

### Overview

HydroTwinKit is a **Vue 3 + Three.js pure front-end 3D visualization kit** for water conservancy, drainage and pipe network engineering. It serves both as a complete GitHub Pages demo platform and as a reusable `<HydroTwinViewer>` component that can be embedded in any Vue 3 application.

The demo scene models a typical pumping station hub: a main pump house, 3 vertical axial-flow pump units with individual discharge outlets, two intake channels with independent head gates, a 10-bay sluice gate (each bay individually operable), a stilling basin, transparent supply/drain/overflow pipelines split into 11 switchable segments, valves, manholes, a management station, transformers, water-level and flow sensors — over 40 independently clickable and switchable entities.

> **Disclaimer**: This is a static front-end demonstration only. There is no backend, database or live telemetry. All water levels, flows, rainfall, operating conditions and device states are simulated on the client for learning and reference, and must **not** be used for real operation or safety verification.

### Key Features

- **Reusable Vue component**: `src/twin/` exports `<HydroTwinViewer>`, `HydroTwinPlugin` and `TwinEngine` with a standard props / events / defineExpose contract and container-aware sizing.
- **Data-driven scenario**: inject `facilities`, `pipelines`, `conditions`, `labels`, `layers` and `views` via `scenario`; schema validation at startup.
- **Fine-grained entities**: individual pump units, discharge outlets, sluice bays, pipe segments, valves and sensors — each selectable and switchable.
- **Tight surface highlight**: emissive tint plus edge outlines conform to the clicked geometry instead of a bounding box.
- **Transparent pipes & visible flow**: translucent shells reveal animated inner water cores, flowing arrows and particles; closed segments stop flow and turn amber.
- **Eight-step guided demo**: the top navigation walks through 8 curated scenes with camera presets, conditions and explanatory captions.
- **Rich interaction**: 4 operating conditions, distance/elevation measurement, layer & entity visibility, collapsible sidebars, and 5 smooth eased camera presets.
- **Zero external asset dependency**: procedural Canvas textures and GLSL shaders — no API token, no external basemap tiles, works offline.

### Quick Start

```bash
npm install
npm run dev          # http://127.0.0.1:5173
npm run build        # static site -> dist/
npm run build:lib    # reusable ESM library -> dist-lib/
npm run preview
```

**Live demo**: <https://zcs44944.github.io/hydro-twinkit/>  
**Source**: <https://github.com/zcs44944/hydro-twinkit>

### Reuse in Another Vue 3 Project

```vue
<script setup>
import { ref } from 'vue';
import { HydroTwinViewer, createDemoScenario } from './twin/index.js';
import 'hydro-twinkit/style.css';

const scenario = createDemoScenario();
const condition = ref('normal');
const entityStates = ref({ 'pump-unit-3': { on: true } });
</script>

<template>
  <div style="height: 600px">
    <HydroTwinViewer v-model:condition="condition" :scenario="scenario" :entity-states="entityStates" />
  </div>
</template>
```

Or register globally with `app.use(HydroTwinPlugin)`, or use `TwinEngine` directly without Vue. See [Second Creation Guide](docs/SECOND_CREATION.md) for details.

### Why Three.js Instead of Cesium / Mars3D?

Three.js with procedural geometry avoids API tokens, external basemap tiles and network dependency, making the demo reliable on GitHub Pages and easy for others to clone and run. The `builders` override interface leaves room for a Cesium/Mars3D adapter or real glTF/GLB assets later. See [ROADMAP.md](docs/ROADMAP.md).

### Support

If this project helps your learning or customization, you can buy the author a coffee:

<img src="public/reward-code.png" alt="Reward QR Code" width="240" />

### Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Scenario Data Schema](docs/DATA_SCHEMA.md)
- [Roadmap](docs/ROADMAP.md)
- [Second Creation & Integration](docs/SECOND_CREATION.md)

**License**: [MIT](LICENSE)
