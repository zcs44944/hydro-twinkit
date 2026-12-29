# 水工数字孪生套件 · HydroTwinKit

[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-online-2ea043?logo=github)](https://zcs44944.github.io/hydro-twinkit/)
[![Vue 3](https://img.shields.io/badge/Vue-3.5-42b883?logo=vuedotjs)](https://vuejs.org/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL-000000)](https://threejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue)](LICENSE)

> **语言 / Language：** [简体中文](README.md) · [English](README.en.md)

**在线演示 / Live Demo：** <https://zcs44944.github.io/hydro-twinkit/>  
**源码仓库 / Repository：** <https://github.com/zcs44944/hydro-twinkit>

---

## 功能演示

![HydroTwinKit 七幕功能轮播](docs/assets/v2/preview-carousel.gif)

*以上动图自动轮播 7 个典型画面（[轻量 WebP 版](docs/assets/v2/preview-carousel.webp)）；展开下方折叠项可逐张对比静态截图与文字说明。*

<details>
<summary>📷 展开静态截图对比与文字说明（7 张）</summary>

**1. 全局总览 · 正常输水工况**

![全局总览](docs/assets/v2/preview-overview.png)

拦河重力拱坝、库区、渠首、两条进水渠、主泵房、十孔泄水闸、下游深切河槽与输水/排水/溢流管网完整呈现；三级水面形成真实高差，水位、闸门开度、机组启停与雨量随工况联动，所有指标均为前端模拟值。

**2. 拦河大坝 · 三峡式分层泄洪与坝后电站**

![拦河大坝](docs/assets/v2/preview-dam.png)

23.7 m 直线混凝土重力坝拦截形成调节库区，坝顶设溢流堰口与启闭闸桥；可交互构件覆盖 5 孔表孔弧形闸门、6 孔泄洪深孔、3 孔导流底孔、坝后式厂房与 6 台水轮机组、6 处进水口、右岸双线五级船闸与升船机、坝顶门机及水尺。暴雨工况下库水位由 9.00 m 涨至 12.60 m，三层孔口协同泄流。

**3. 构件详情 · 紧贴高亮与实时指标**

![构件详情](docs/assets/v2/preview-detail.png)

点击泵站出水口、闸孔、机组或管段后，以表面自发光 + 几何边缘轮廓紧贴高亮（不使用外接长方体），详情卡展示分类徽标、实时模拟指标、设计参数、工艺说明、独立开关、联动管段状态与精准定位按钮。

**4. 按实体精准定位 · 主变压器特写**

![主变定位](docs/assets/v2/preview-locate-transformer.png)

点详情卡「定位到此构件」时，引擎按该构件真实包围盒与相机视场角计算机位，主变、水位计、流量计等小型设备也能准确对焦，不再依赖粗略的预设视角。

**5. 设备启停与管网水流联动**

![出水口关阀断流](docs/assets/v2/preview-outlet-off.png)

关闭 1# 泵站出水口后，液控蝶阀阀板旋转、拍门下落，连接管及受影响支管渐变为暗琥珀色并平滑停止水流；透明管壳内可清晰观察湍流水芯与微气泡，无夸张箭头贴图。

**6. 泄洪排涝工况 · 闸门与翻花动画**

![泄洪排涝](docs/assets/v2/preview-flood.png)

强降雨预警下十孔闸门逐孔缓动全开、启闭机丝杆同步伸缩、闸孔泄流水舌随开度倾泻而下、三台机组投入、下游水位由 1.98 m 涨至 4.55 m 并漫上河岸阶地，湿岸带与高水位痕迹清晰可见；任一闸孔仍可单独开合，关闭后该孔水舌立即消失。

**7. 设施与管段清单 · 逐项启停**

![设施清单](docs/assets/v2/preview-catalog.png)

集中检索全部 79 个水工构件与 15 段首尾相连的管线（含大坝三层泄洪孔、机组、进水口、船闸门与门机），支持逐项查看详情、单独启停与一键复位设备状态。

</details>

---

## 项目定位

HydroTwinKit 是一套面向水利、排水与管网工程从业者的 **Vue 3 + Three.js 纯前端三维可视化套件**。它既是可直接部署到 GitHub Pages 的完整演示平台，也是一个可独立嵌入其他 Vue 3 项目的 `<HydroTwinViewer>` 组件。

项目按真实枢纽逻辑演示了一座具有三级水位落差的水利枢纽：上游 **23.7 m 直线混凝土重力坝**（参照三峡枢纽组成，含 5 表孔 + 6 深孔 + 3 底孔分层泄洪、左/右岸坝后式厂房与 6 台水轮发电机组、6 处坝身进水口、双线五级船闸、垂直升船机、坝顶门机、坝面水尺与消力池，共 39 个可交互构件）、连续主河道、左岸高地泵站（地坪 13.50 m 高于渠首设计洪水位 9.20 m，从河道侧分水取水，含 3 台机组与独立出水口、两条高堤进水渠）、十孔节制泄水闸、下游深切峡谷与漫滩阶地、透明输水/排水/溢流管网、阀门与检查井、管理站与主变、水位计与流量计，共 **79 个可单独点击、多数可单独启停的构件**。

> **重要声明**：本项目为纯前端静态演示，无后端服务、无数据库、不接入实时采集数据；全部水位、流量、雨量、工况与设备状态均为前端模拟值，仅用于技术交流、方案演示与二次创作参考，**不可用于实际工程调度或安全校核**。

## 核心能力

| 模块 | 说明 |
| --- | --- |
| **可复用组件** | `src/twin/` 提供 `<HydroTwinViewer>`、`HydroTwinPlugin`、`TwinEngine`，采用 props / events / defineExpose 标准契约，容器自适应，可嵌入任意 Vue 3 页面 |
| **数据驱动场景** | `scenario` 注入设施、管线、工况、标注、图层与视角；启动期 Schema 校验；替换工程数据无需改渲染代码 |
| **细粒度构件** | 大坝 39 个可交互单体（坝体、5 表孔、6 深孔、3 底孔、双岸坝后厂房与 6 机组、6 进水口、双线船闸与 4 组人字门、升船机、2 门机、水尺），泵站分机组/出水口/前池，闸室分 10 个独立闸孔，管网 15 段首尾闭合、可独立启停的管段 |
| **真实枢纽布置** | 直线重力坝横跨连续主河道；左岸站区地坪 13.50 m 高于渠首设计洪水位 9.20 m，以防洪堤隔开河道并从渠首引水；坝后厂房尾水直排主河道，闸室横跨主河槽，各级建筑物水力关系自洽 |
| **声明式水流拓扑** | 管线通过 `flowGate` 声明依赖的构件与上游管段，关闭出水口、机组或阀门后，相连及下游管段按拓扑自动断流 |
| **真实感水流与高差** | 库区 / 渠首 / 下游三级水面形成 3~10 m 落差；GLSL 湍流水芯 + 半透明管壁 + 微气泡；fBm 风浪、噪声岸沫与坝面/闸孔泄流水舌；工况切换时水位按帧率无关插值明显涨落，并在岸坡留下湿岸带与高水位痕迹 |
| **设备开合动画** | 弧形闸门与平面闸门升降、启闭机丝杆伸缩、出水口蝶阀旋转与拍门抬起、底孔事故闸门提升、阀门手轮随动、机组转子惯性启停 |
| **写实雨幕与地形植被** | 斜向实例化雨丝随风偏移、密度/长度随雨强变化；水面雨点涟漪、天空阴云与雾光同步压暗；高差山脊、岩层护坡、河岸块石、路灯与多层树冠/灌木实例化渲染 |
| **紧贴模型高亮** | 点击后以表面自发光 + 几何轮廓线贴合高亮，不使用包裹整组的外接长方体 |
| **按实体精准定位** | 依据构件实际包围盒与视场角自动计算相机机位，所有设施与管段均可准确对焦 |
| **八幕演示导览** | 顶部 8 个导航项对应 8 段依次演示画面（总览、感知、供水、调度、运行、检修、管理站、运维），支持上一幕/下一幕 |
| **工况与交互** | 4 种工况联动三级水位、闸门、机组、雨幕与预警色；距离/高程量测；图层与单体显隐；左右侧栏可收起；6 组丝滑预设视角 |
| **零外部资源门槛** | 地形、水面、混凝土、护坡与建筑纹理均由程序化 Canvas + GLSL 生成，免 Token、免外网瓦片，离线可跑 |

## 快速开始

```bash
npm install
npm run dev          # 本地开发 http://127.0.0.1:5173
npm run build        # 构建 GitHub Pages 静态站点到 dist/
npm run build:lib    # 构建可复用组件库到 dist-lib/
npm run preview      # 预览构建产物
```

重新生成 README 轮播图与运行截图（需先启动 dev 服务）：

```bash
node scripts/capture-preview.mjs
python scripts/build-carousel.py
```

## 在其他 Vue 3 项目中复用

```vue
<script setup>
import { ref } from 'vue';
import { HydroTwinViewer, createDemoScenario } from './twin/index.js';
import 'hydro-twinkit/style.css'; // 使用 build:lib 产物时引入

const scenario = createDemoScenario();
const condition = ref('normal');
const entityStates = ref({ 'pump-outlet-1': false });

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

也可通过 `app.use(HydroTwinPlugin)` 全局注册 `<HydroTwinViewer>`，或直接使用无框架依赖的 `TwinEngine`；通过 `focusEntity(id, kind)` 可按构件实际包围盒精准定位。完整参数与二创方式见 [跨项目集成指南](docs/SECOND_CREATION.md)。

## 目录结构

```text
src/
├── config/        默认配置（品牌、导航演示脚本、渲染参数、图层/视角/介质配色）
├── domain/        示例场景领域数据与 Schema 校验、水流拓扑求解（零 Three/Vue 依赖）
├── twin/          ★ 可复用三维组件库（HydroTwinViewer + TwinEngine + core/builders/geometry/materials/loaders）
├── ui/            演示看板控制器与通用面板组件
├── views/         页面层与 viewRegistry
├── styles/        设计令牌与仪表盘样式
└── App.vue        应用外壳
docs/              ARCHITECTURE · DATA_SCHEMA · ROADMAP · SECOND_CREATION · assets/截图与轮播图
scripts/           运行截图与轮播图生成脚本
```

## 部署到 GitHub Pages

`vite.config.js` 使用 `base: './'`，`public/.nojekyll` 与 Actions 工作流确保仓库子路径下静态资源正常加载。推送到 `main` 后，`.github/workflows/deploy.yml` 自动执行 `npm ci && npm run build` 并发布 `dist/`。在仓库 **Settings → Pages → Source** 中选择 **GitHub Actions** 即可。

## 技术选型说明

渲染引擎采用 Three.js + 程序化几何/纹理，而非 Cesium/Mars3D，是为了免 Token、免外网瓦片、离线可跑且 GitHub Pages 国内访问稳定；`builders` 覆盖接口已预留，后续可接入 Cesium/Mars3D 适配层或真实 glb 模型。详见 [迭代路线规划](docs/ROADMAP.md)。

## 赞赏支持

如果这个项目对你的学习或二创有帮助，欢迎请作者喝杯咖啡：

<img src="public/reward-code.png" alt="赞赏码" width="240" />

## 相关文档

- [架构与模块边界](docs/ARCHITECTURE.md)
- [场景数据契约](docs/DATA_SCHEMA.md)
- [迭代路线规划（优化版）](docs/ROADMAP.md)
- [二创与跨项目集成指南](docs/SECOND_CREATION.md)

** License：** [MIT](LICENSE)
