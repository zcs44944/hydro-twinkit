# 二创与跨项目集成指南

## 一、把组件放进另一个 Vue 3 项目

### 1. 复制可复用目录

将本仓库 `src/twin/`、`src/config/`、`src/domain/` 复制到目标项目（例如 `src/hydro/`），安装对等依赖：

```bash
npm install three@>=0.160.0
```

### 2. 挂载组件

```vue
<script setup>
import { ref } from 'vue';
import { HydroTwinViewer, createDemoScenario } from './hydro/twin/index.js';
// 组件自身已包含容器布局与浮动标注样式；若复用演示看板面板，再引入 styles/tokens.css 与 styles/dashboard.css

// 也可以直接构造自己的 scenario，不必使用示例数据
const scenario = createDemoScenario();
const condition = ref('normal');
const entityStates = ref({ 'pump-unit-3': { on: true }, 'pipe-overflow-a': { on: false } });
const selected = ref(null);
const stats = ref(null);

function handleMeasure(res) {
  if (res) console.log(res.mode, res.distance.toFixed(2), 'm');
}
</script>

<template>
  <!-- 容器需有明确高度；组件内部通过 ResizeObserver 自适应 -->
  <div style="height: 100vh">
    <HydroTwinViewer
      v-model:condition="condition"
      :scenario="scenario"
      :entity-states="entityStates"
      @select="(v) => selected = v"
      @stats="(v) => stats = v"
      @measure="handleMeasure"
    />
  </div>
</template>
```

若使用 `npm run build:lib` 生成的产物，改为：

```js
import { HydroTwinViewer, HydroTwinPlugin } from 'hydro-twinkit';
import 'hydro-twinkit/style.css';
```

### 3. 命令式控制（通过模板 ref）

```js
const viewer = ref(null);
viewer.value.setCondition('flood');
viewer.value.flyTo('pump');
viewer.value.focusEntity('transformer-1', 'facility'); // 按实体包围盒精准对焦
viewer.value.setLayerVisible('pipes', false);
viewer.value.setEntityVisible('pump-house', false);
viewer.value.select('sluice-gate', 'facility');
viewer.value.setMeasureMode('distance');
viewer.value.loadFacilityModel('pump-house', { baseUrl: '/models/' });
```

## 二、换成自己的工程场景（不碰渲染代码）

1. **改品牌与默认值**：`src/config/site.config.js`（名称、免责声明、导航）、`src/config/visual.config.js`（介质配色、图层、视角）。
2. **换设施与管线**：编辑 `src/domain/facilities.data.js` 与 `src/domain/pipelines.data.js`。`id` 需与三维构件 `userData.facilityId` / `userData.pipelineId` 对应；启动时 `assertDomainData()` 会提示格式错误。在管线上用 `flowGate` 声明依赖的构件与上游管段，即可复用整套水流联动（详见 [DATA_SCHEMA.md](DATA_SCHEMA.md)）。
3. **加工况**：在 `src/domain/conditions.data.js` 的 `CONDITIONS` 中追加一项，填齐库区/渠首/下游三级水位（`reservoir`、`upstream`、`downstream`）、流量、流速、闸门开度、运行机组数与 `alarm`，UI、地形湿岸带与三维水面会自动联动。
4. **改场地形状**：`src/domain/site.data.js` 的 `SITE_TOPOLOGY` 同时控制 JS 地形高程与 GLSL 三级水面裁切，其中 `dam` 段定义坝轴线、坝顶高程、库底与表孔参数，是替换岸线/水位/大坝/站区范围的统一入口。

## 三、接入自己的 glb/glTF 模型

1. 将轻量化模型放入 `public/models/`。
2. 在对应设施上声明：

```js
{
  id: 'pump-house', ...,
  modelUrl: './models/pump-house.glb',
  modelScale: 1.0,
  modelRotation: [0, Math.PI / 2, 0]
}
```

`GlbAssetLoader` 会动态加载 `GLTFLoader`（未配置 `modelUrl` 时不产生额外请求），自动定位、缩放、启用阴影、给所有网格打上 `facilityId` 拾取标记，并隐藏程序化占位几何。

> 资产建议：用 gltf-transform / Blender 做 Draco 压缩与冗余面清理，单模型控制在 1–3 MB 内，以适配 GitHub Pages 的加载体验。

## 四、替换渲染实现（高级）

`HydroTwinViewer` 支持传入 `builders` 覆盖任意构建器：

```js
const builders = {
  terrain: () => myTerrainGroup,
  dam: () => ({ group, pickables, update(dt, time, condition, states) {} }),
  structures: () => ({ group, pickables, update(dt, time, condition, states) {} }),
  pipelines: (pipelines) => ({ group, pickables, update() {} }),
  rain: () => ({ group, update(dt, intensity) {} })
};
```

只要满足 `{ group, pickables?, update?, dispose? }` 契约，即可接入 Cesium/Mars3D 适配层或真实 BIM/GIS 资产，同时继续复用图层管理、拾取、工况与面板体系。

## 五、新增页面

在 `src/config/site.config.js` 将对应导航项设为 `enabled: true`，新建 `src/views/XxxView.vue`，并在 `src/views/viewRegistry.js` 注册 `id → 组件` 即可；`App.vue` 外壳无需修改。
