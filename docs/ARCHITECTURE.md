# 架构与模块边界

HydroTwinKit 按「默认配置 → 领域数据 → 可复用三维组件库 → 演示看板 → 应用外壳」单向分层，核心目标是**三维能力可脱离演示站独立复用**，且新增工况、设施或页面时改动面最小。

```mermaid
flowchart TD
  A["src/App.vue<br/>外壳：顶栏 / 导航 / 视图切换"] --> B["src/views/OperationDashboard.vue<br/>演示看板（消费方）"]
  B --> C["src/ui/useDashboardController.js<br/>看板状态 / 八幕演示 / 单体启停编排"]
  B --> D["src/twin/components/HydroTwinViewer.vue<br/>★ 可复用 Vue 组件"]
  C -->|props 下发| D
  D -->|events 上报| C
  D --> E["src/twin/TwinEngine.js<br/>引擎门面"]
  E --> F["core：SceneRuntime / LayerRegistry / Interactions"]
  E --> G["builders：terrain / water / dam / structures / pipelines / rain"]
  E --> H["geometry / materials / loaders"]
  F & G & H --> I["Three.js + WebGL"]
  D & E & F & G --> J["src/config 默认配置"]
  C & D & E --> K["src/domain 示例场景数据 + 校验"]
```

## 各层职责

| 目录 | 职责 | 是否依赖 Three.js | 是否依赖 Vue |
| --- | --- | :---: | :---: |
| `src/config` | 站点品牌、渲染/相机/光照参数、图层、视角、介质配色等默认值 | 否 | 否 |
| `src/domain` | 示例场景的设施、管线、工况、标注、场地拓扑数据与 Schema 校验 | 否 | 否 |
| `src/twin` | 可复用三维组件库：组件、引擎门面、运行时、构建器、材质与模型加载器 | 是 | 仅 `HydroTwinViewer.vue` 与 `index.js` |
| `src/ui` | 演示看板的状态控制器与通用面板组件 | 否 | 是 |
| `src/views` | 页面层与页面注册表 | 否 | 是 |

依赖方向严格单向：`config ← domain ← twin ← ui / views ← App.vue`。领域层永远不引入渲染对象，渲染层不直接读取演示 UI 状态。

## 可复用组件契约（`src/twin/components/HydroTwinViewer.vue`）

- **输入 props**：`scenario`（数据）、`config`（渲染参数覆盖）、`builders`（自定义构建器覆盖）、`condition`、`rainOverride`、`activeView`、`layerVisibility`、`entityVisibility`、`entityStates`（单体功能启停）、`measureMode`。
- **输出 events**：`ready`、`update:condition`、`select`、`stats`、`measure`、`measure-hint`、`error`。
- **暴露方法（defineExpose）**：`setCondition`、`setRainOverride`、`flyTo`、`focusEntity`、`resetCamera`、`setLayerVisible`、`setEntityVisible`、`setEntityState`、`setMeasureMode`、`select`、`clearSelection`、`loadFacilityModel`、`getEngine`、`getConditionSnapshot`。
- **布局自适应**：`SceneRuntime` 通过 `ResizeObserver` 监听组件根节点尺寸，而非写死 `window.innerWidth`；`FloatingLabels` 按容器矩形投影，因此组件可放在任意尺寸的 Vue 页面里。

## 关键设计说明

1. **单一数据源与声明式水流拓扑**：图层与实体可见性统一由 `LayerRegistry` 维护；`SceneInteractions` 射线拾取时按对象父链 `visible` 过滤，避免隐藏图层仍被点中。功能启停由 `TwinEngine.entityStates` 统一维护；每帧由纯函数 `resolvePipelineFlow()` 依据 `pipelines[].flowGate` 求解每条管段的实际过流状态，再传入 `structures.update` / `pipelines.update`，驱动机组转子、闸孔、大坝弧形闸门、蝶阀/拍门、阀门手轮与管段水流（均带平滑动画）。
2. **紧贴高亮**：`SceneInteractions.highlight()` 克隆被拾取构件的材质并叠加青色自发光与 `EdgesGeometry` 轮廓线，随构件一起变换，不使用外部包围盒；克隆材质缓存复用并在取消选中时恢复原材质。
3. **构建器契约**：`terrain` / `vegetation` 返回 `Object3D`（可在 Group 上挂载 `update` 钩子）；`water` / `dam` / `structures` / `pipelines` / `rain` 返回 `{ group, pickables?, update?, dispose? }`。`TwinEngine` 只依赖这个契约，外部项目可通过 `builders` prop 注入自定义实现。
4. **JS/GLSL 同源与枢纽自洽**：`domain/site.data.js` 的 `SITE_TOPOLOGY`（含 `dam` 与 `headriver` 拓扑）同时驱动 `geometry/spatial.js` 的 JS 高程函数与 GLSL 三级水面裁切函数；直线重力坝、连续主河槽、左岸防洪堤与高地泵站、坝后厂房、船闸共用同一坐标系。库区、渠首、下游水面与湿岸带共用同一组水位字段，厂区地坪 13.50 m 高于渠首设计洪水位 9.20 m，避免洪水淹没建筑；地形着色器根据当前水位计算湿岸带与高水位消落痕迹。
5. **按需加载**：`GlbAssetLoader` 动态 `import()` Three.js 的 `GLTFLoader`，仅在设施配置了 `modelUrl` 时产生网络请求与额外分包。
6. **完整销毁**：`onUnmounted` 中释放 `ResizeObserver`、事件监听、控制器循环、几何与材质、`WebGLRenderer`，适合在路由切换或条件渲染中反复挂载。
7. **按实体精准定位**：`TwinEngine.focusEntity(id, kind)` 遍历实体网格计算世界包围盒，结合相机垂直/水平视场角与 `OrbitControls.minDistance` 求取合适机位，沿当前方位以 30° 俯角弧线飞向目标；相机补间按真实时间推进，避免低帧率下飞行超时。
8. **八幕演示**：`config/site.config.js` 的 `NAV_ITEMS[].demo` 声明每个导航项对应的视角、工况与工具面板，`useDashboardController` 负责依次切换，无需为每幕新建页面组件。
9. **写实雨幕与氛围联动**：`builders/rain.js` 用 `InstancedMesh` 绘制随风倾斜的雨丝，实例数量与长度随 `condition.rain` 变化；`WATER_FRAG` 叠加双密度同心雨纹，`SceneRuntime.setAtmosphere()` 同步压暗天穹、加深雾浓度并降低日照，地形着色器同步呈现湿润反光。

## 构建产物

- `npm run build`：面向 GitHub Pages 的完整演示站（`dist/`，相对路径 `base: './'`）。
- `npm run build:lib`：面向其他 Vue 3 项目的 ESM 组件库（`dist-lib/hydro-twinkit.es.js` + `hydro-twinkit.css`），`vue`、`three` 作为 peer dependency 外置。
