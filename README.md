# HydroTwinKit · 水工数字孪生套件

面向水利、排水、管网工程从业者的 **Vue 3 + Three.js 纯前端三维可视化组件与演示平台**。
项目既是一套可直接部署到 GitHub Pages 的完整演示站，也是一个可拆出来嵌入其他 Vue 3 项目的 `<HydroTwinViewer>` 组件。

> **定位说明**：纯静态前端实现，无后端、无数据库、无实时采集接口；全部水位、流量、降雨和工况均为可配置的前端模拟数据，用于技术交流、原型验证与二次创作参考。

## 核心特性

- **组件化复用**：三维能力封装在 `src/twin/`，对外暴露 `<HydroTwinViewer>`、`HydroTwinPlugin` 与 `TwinEngine`，通过 `scenario` / `config` / `builders` 三个 props 驱动；不依赖全屏布局，可嵌入任意 Vue 容器。
- **数据驱动**：设施、管线、工况、标注、图层与相机视角均为独立数据模块，启动期自动做 Schema 校验；替换场景不必改渲染代码。
- **零外部贴图依赖**：地形、水面、混凝土、护坡与流向箭头均由程序化 Canvas 纹理与 GLSL 生成，GitHub Pages 离线可加载；可选按需加载外部 glb/glTF 模型。
- **完整演示交互**：相机漫游与预设视角、设施/管线拾取与详情卡、单体与图层显隐、流向动画、工况联动（阀门/闸门/水泵/水位/雨幕/预警高亮）、距离与高程测量、FPS/DrawCalls 监控。

## 快速开始

```bash
npm install
npm run dev        # 本地开发 http://127.0.0.1:5173
npm run build      # 构建 GitHub Pages 静态站点到 dist/
npm run build:lib  # 构建可复用组件库到 dist-lib/
npm run preview    # 预览构建产物
```

## 在其他 Vue 3 项目中复用

方式一：直接引入本仓库的 `src/twin`（适合同仓库或 Git Submodule）：

```vue
<script setup>
import { HydroTwinViewer, createDemoScenario } from './twin/index.js';
import 'hydro-twinkit/style.css'; // 若使用构建产物 dist-lib/hydro-twinkit.css
import { ref } from 'vue';

const scenario = createDemoScenario();
const conditionId = ref('normal');
function onSelect(entity) { console.log('选中', entity); }
</script>

<template>
  <div style="height: 600px">
    <HydroTwinViewer
      v-model:condition="conditionId"
      :scenario="scenario"
      @select="onSelect"
    />
  </div>
</template>
```

方式二：全局注册插件或直接使用无框架依赖的 `TwinEngine`：

```js
import { createApp } from 'vue';
import { HydroTwinPlugin, TwinEngine } from './twin/index.js';
createApp(App).use(HydroTwinPlugin).mount('#app');
```

完整 props / events / expose 列表与自定义场景示例见 [docs/SECOND_CREATION.md](docs/SECOND_CREATION.md)。

## 目录速览

```text
src/
├── config/       默认配置（站点品牌、渲染参数、图层/视角/介质视觉）——二创入口
├── domain/       示例场景领域数据与 Schema 校验（零 Three/Vue 依赖）
├── twin/         ★ 可复用三维组件库（HydroTwinViewer + TwinEngine + core/builders/...）
├── ui/           演示看板的状态控制器与通用面板组件
├── views/        页面层（viewRegistry 注册，新增页面无需改 App.vue）
├── styles/       设计令牌与仪表盘样式
└── App.vue       应用外壳（顶栏 / 导航 / 视图切换）
docs/             ARCHITECTURE · DATA_SCHEMA · ROADMAP · SECOND_CREATION
```

分层依赖：`config ← domain ← twin ← ui / views ← App.vue`。详见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)。

## GitHub Pages 部署

`vite.config.js` 使用 `base: './'`，`public/.nojekyll` 与工作流中的 `touch dist/.nojekyll` 确保静态资源在仓库子路径下正常加载。推送到 `main` 或 `master` 时，`.github/workflows/deploy.yml` 会自动执行 `npm ci && npm run build` 并发布 `dist/`。也可在 Actions 页面手动触发 `workflow_dispatch`。

自定义域名或仓库名无需修改构建配置；如需调整站点标题与免责声明，修改 `src/config/site.config.js`。

## 项目限制

- 演示数据不代表任何真实枢纽工程，不可用于调度决策或安全校核。
- 当前几何为程序化示例枢纽（泵站、十孔闸、两孔进水渠与四条管线）；替换真实工程时可通过 `scenario.facilities[].modelUrl` 接入轻量化 glb，或实现 `builders` 覆盖接口。
- 仅验证桌面浏览器 WebGL 环境；无移动端专项适配。

## 文档

- [架构与模块边界](docs/ARCHITECTURE.md)
- [场景数据契约](docs/DATA_SCHEMA.md)
- [迭代路线规划（优化版）](docs/ROADMAP.md)
- [二创与跨项目集成指南](docs/SECOND_CREATION.md)
