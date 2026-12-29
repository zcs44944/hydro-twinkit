# 迭代路线规划（优化版）

对原始六阶段规划做了三处关键修正：

1. **品牌与命名具体化**：项目定名 `HydroTwinKit（水工数字孪生套件）`，演示场景为「泵站 + 十孔泄水闸 + 进出水渠 + 管网」，避免「水利枢纽数字孪生信息化平台」这类通用名不利于传播与二创。
2. **技术路线落地化**：原规划写「Cesium / Mars3D + Vite」，但真实 GIS 底图通常依赖 Ion Token 或外网瓦片，不利于国内 GitHub Pages 演示与零门槛复用。本版采用 **Vue 3 + Vite + Three.js + 程序化几何/纹理**，免密钥、零外部贴图即可跑通；需要真实地理底图时，可通过 `builders` 覆盖接口接入 Cesium/Mars3D 适配层，而不推翻现有业务面板。
3. **目标可验收化**：每个阶段都落到具体文件与验收标准，并明确「组件库能力」与「演示站内容」的边界。

---

## 阶段一 · 工程底座与组件契约（已完成）

| 项 | 内容 |
| --- | --- |
| 交付 | `vite.config.js`（`base: './'`）、`public/.nojekyll`、`.github/workflows/deploy.yml`、`src/twin/core/SceneRuntime.js`、`src/twin/components/HydroTwinViewer.vue` |
| 能力 | 容器自适应画布、相机轨道漫游/缩放/平移/复位、光照与天空、ResizeObserver、FPS/DrawCalls 监控 |
| 验收 | `npm run build` 产物在 GitHub Pages 仓库子路径可正常加载；`npm run build:lib` 产出独立 ESM 组件库 |

## 阶段二 · 水工构件与拾取（已完成初始版）

| 项 | 内容 |
| --- | --- |
| 交付 | `src/twin/builders/structures.js`、`src/twin/builders/dam.js`、`src/twin/core/Interactions.js`、`src/twin/core/LayerRegistry.js`、`src/domain/facilities.data.js` |
| 能力 | 79 个细粒度程序化构件（三峡式 23.7 m 直线重力坝含 39 个可交互单体，泵房、3 台机组与独立出水口、前池、两条高堤进水渠与渠首闸门、十孔独立闸孔、消力池、管理站、主变、监测点等）；射线拾取、**表面自发光+轮廓线紧贴高亮**、实时指标详情卡、单体显隐与独立启停 |
| 验收 | 点击任一单体显示编号、实时模拟指标与设计参数；可单独开关机组/出水口/闸孔/阀门/管段并联动动画；隐藏对象不再被点中 |
| 扩展点 | 在设施数据中设置 `modelUrl` 由 `GlbAssetLoader` 按需加载 glb/glTF 替换程序化占位几何 |

## 阶段三 · 管网拓扑与流向（已完成初始版）

| 项 | 内容 |
| --- | --- |
| 交付 | `src/twin/builders/pipelines.js`、`src/domain/pipelines.data.js`、`src/config/visual.config.js` |
| 能力 | 15 段首尾闭合、可独立启停的管段、半透明管壁 + GLSL 湍流水芯 + 微气泡、声明式 `flowGate` 水流拓扑、圆角弯管/支墩/法兰、三类介质配色、阀门/检查井/流量计单体 |
| 验收 | 不同介质与管径视觉可区分；出水口、机组或阀门关闭后相连及下游管段自动断流并渐变为琥珀色隔离态；工况流速变化时水流平滑增减速 |

## 阶段四 · 工况模拟与指标联动（已完成初始版）

| 项 | 内容 |
| --- | --- |
| 交付 | `src/domain/conditions.data.js`、`src/ui/useDashboardController.js`、`src/views/OperationDashboard.vue` |
| 能力 | 正常输水 / 小流量 / 泄洪排涝 / 检修关阀四种工况；库区 / 渠首 / 下游三级水位（落差 3~10 m）按真实时间平滑涨落、湿岸带与高水位痕迹、坝面水尺、弧形闸门与十孔闸泄流水舌、机组启停、阀门隔离、斜向雨丝与水面雨纹、预警色的联动；上下游水位、扬程、效率、流量、机组状态与运行提示面板 |
| 验收 | 切换工况后三维与指标面板同步变化；雨量档位可覆盖工况默认降雨；所有数据均标为前端模拟 |

## 阶段五 · 体验优化与测量工具（已完成初始版，持续迭代）

| 项 | 内容 |
| --- | --- |
| 交付 | `src/twin/core/Interactions.js`（测量）、`src/config/visual.config.js`（视角与图例）、`src/ui/components/ToolPopover.vue` |
| 能力 | 距离与高程测量、6 组预设视角平滑飞行、按实体包围盒精准定位、图层管理、图例、设施与管线清单、可折叠左右侧栏 |
| 待迭代 | 大量 glb 资产的 Draco/Meshopt 压缩与合批；地形 DEM / 真实影像瓦片适配器；移动端交互适配 |

## 阶段六 · 文档、复用与开源发布（已完成）

| 项 | 内容 |
| --- | --- |
| 交付 | `README.md`、`docs/ARCHITECTURE.md`、`docs/DATA_SCHEMA.md`、`docs/SECOND_CREATION.md`、本规划文档、`vite.lib.config.js` |
| 能力 | 其他 Vue 3 项目可直接引入 `<HydroTwinViewer>` 或插件；Schema 校验与二创指南降低上手成本；Actions 自动部署 Pages |
| 验收 | 仅修改 `src/config` 与 `src/domain` 即可换成另一套工程场景，无需改动 `src/twin` |

## 阶段七 · 大坝高差与写实环境（已完成初始版，持续迭代）

| 项 | 内容 |
| --- | --- |
| 交付 | `src/twin/builders/dam.js`、`src/twin/builders/terrain.js`、`src/twin/builders/rain.js`、`src/domain/site.data.js`、`src/twin/geometry/spatial.js` |
| 能力 | 三峡式直线重力坝：溢流堰口与闸桥、5 表孔弧形闸门 + 6 深孔 + 3 底孔三层泄洪、左右岸坝后式厂房与 6 台机组、6 处进水口、右岸双线五级船闸与 4 组人字门、垂直升船机、2 台坝顶门机、水尺与消力池；连续主河道、左岸高地泵站（13.50 m 地坪 + 防洪堤，高于渠首洪水位）、库区深切峡谷、下游漫滩阶地与 30~40 m 山脊；多层树冠林木、灌木草丛、河岸块石与道路照明；斜向实例化雨丝、水面雨点涟漪与阴云雾光联动；地形湿岸带与高水位消落痕迹 |
| 验收 | 工况切换时三级水位明显涨落且岸线留下水痕；任一表孔/深孔/底孔/机组/船闸门/升船机可单独点击、高亮与启停；厂区地坪不被洪水淹没；泄流水舌全部落入主河槽；暴雨时雨丝、涟漪与天空同步变化；全场景无控制台报错 |

---

## 后续可拓展方向（按价值排序）

1. **真实工程数据导入**：把 `scenario` 改为从静态 JSON / GeoJSON 加载，配一份字段映射脚本，复用同一渲染器展示实际泵站与管网。
2. **GIS 底图适配**：新增 `builders.terrain` 的 Cesium/Mars3D 实现，保留 `LayerRegistry` 与交互契约。
3. **水力计算解耦**：在 `domain` 层引入轻量水力学公式（如泵站扬程-流量曲线、管网水头损失），由纯前端模拟升级为前端可解释计算，仍不接后端。
4. **多视图页面**：在 `config/site.config.js` 启用新导航项，并在 `views/viewRegistry.js` 注册新视图，复用同一 `HydroTwinViewer` 实例或独立场景。
