# 场景数据契约

`HydroTwinViewer` 的 `scenario` prop 是纯 JS 对象，可由本地模块、JSON 文件或远程静态文件提供。所有字段均有 `domain/schemas.js` 的启动期校验，配置错误会在控制台给出带实体 id 的定位信息。

## scenario 顶层结构

```js
{
  facilities: [],          // 设施单体（可选，便于详情卡与清单）
  pipelines: [],           // 管网拓扑（驱动管道渲染与声明式水流联动）
  conditions: {},          // 工况字典，key 为工况 id
  labels: [],              // 三维浮动标注锚点
  layers: [],              // 图层注册表
  views: {},               // 预设相机视角
  defaultConditionId: 'normal',
  defaultViewId: 'overview'
}
```

可通过 `createDemoScenario()`（`src/domain/index.js`）获取内置示例场景，再按需覆盖其中任意字段。

`HydroTwinViewer` 的 `entityStates` prop 单独控制构件功能启停，格式 `{ [id]: { on: boolean } }`；未声明的构件默认开启。例如：

```js
const entityStates = {
  'pump-unit-3': { on: true },
  'sluice-bay-7': { on: false },
  'pipe-overflow-a': { on: false }
};
```

## Facility（设施）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 唯一标识，与三维构件 `userData.facilityId` 对应 |
| `name` / `code` | string | 展示名称与编号 |
| `category` | `'dam' \| 'damBay' \| 'damDeep' \| 'damOutlet' \| 'damPowerhouse' \| 'damTurbine' \| 'damIntake' \| 'damLock' \| 'damLockGate' \| 'damLift' \| 'damCrane' \| 'damGauge' \| 'pump' \| 'pumpUnit' \| 'outlet' \| 'basin' \| 'channel' \| 'intakeGate' \| 'rack' \| 'gate' \| 'sluiceBay' \| 'valve' \| 'well' \| 'building' \| 'equipment' \| 'sensor'` | 构件类别 |
| `layer` | string | 所属图层 id，须在 `layers` 中注册 |
| `position` | `[x, y, z]` | 世界坐标（米） |
| `size` | `[w, h, d]` | 参考尺寸（米） |
| `status` | string | 静态状态文案 |
| `params` | `Array<[label, value]>` | 详情卡参数表 |
| `desc` | string | 工艺说明 |
| `switchable` | boolean（可选） | 是否支持独立启停，开启后详情卡与清单提供开关按钮 |
| `switchLabel` | string（可选） | 开关按钮文案 |
| `viewId` | string（可选） | 定位视角回退目标；优先由 `TwinEngine.focusEntity()` 按实体包围盒自动对焦 |
| `modelUrl` | string（可选） | 外部 glb/glTF 路径；设置后替换程序化占位几何并自动打拾取标记 |
| `modelScale` / `modelRotation` | number / `[x,y,z]`（可选） | 外部模型缩放与旋转 |

## Pipeline（管线）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` / `name` / `code` | string | 标识与展示文案 |
| `type` | `'supply' \| 'drain' \| 'overflow'`（或自定义后同步 `PIPE_MEDIUM_STYLES`） | 介质类型，决定颜色与流向样式 |
| `radius` | number > 0 | 三维管半径（米） |
| `points` | `number[][]`（至少 2 项，每项 `[x,y,z]`） | 折点序列，**顺序即流向** |
| `diameter` / `material` / `designFlow` / `pressure` | string | 详情卡展示参数 |
| `switchable` | boolean | 是否可在详情卡与清单单独开关本管段 |
| `flowGate` | object（可选） | 声明式过流前置条件，见下文 |

### 水流拓扑 `flowGate`

`flowGate` 描述某管段过流需要满足的条件，由 `domain/schemas.js` 的 `resolvePipelineFlow()` 在每帧求解：

```js
flowGate: {
  entities: ['pump-outlet-1', 'pump-unit-1'],  // 依赖的构件开关状态
  pipelines: ['pipe-supply-out-1'],            // 依赖的上游管段过流状态
  mode: 'all'                                  // 'all'（默认，全部满足）| 'any'（任一满足）
}
```

例如关闭 `pump-outlet-1` 后，`pipe-supply-out-1`、左翼汇流管与支管引水管立即断流，并进一步导致 `pipe-supply-branch-a/b` 断流；而 `pipe-supply-main-a` 声明为 `mode: 'any'` 并依赖 2# 出水连接管与左右汇流管，因此只要 2# 或 3# 出水口仍开启，输水干管继续过流。引擎将求解结果传给 `pipelines.update()`，管段水流、气泡与隔离色平滑过渡。`getDependentPipelines(id, PIPELINES)` 可查询某设备开关影响的全部管段，用于详情卡展示；`validateNetworkConnectivity()` 在启动期校验管段端点是否首尾对齐，避免断头管段。

## Condition（工况）

```js
normal: {
  id: 'normal', name: '正常输水', short: '正常', tag: '正常',
  reservoir: 9.00, upstream: 5.60, downstream: 1.98, head: 3.62, efficiency: 61.7,
  flow: 402, pumpPower: 1.83, rain: 0.15, flowSpeed: 1.0,
  gateOpen: 0.48, runningPumps: 2, valvesOpen: true, alarm: false,
  hint: ['提示一', '提示二'], statusText: '正常输水 · 机组稳定运行'
}
```

工况字段与三维联动关系：

| 字段 | 联动效果 |
| --- | --- |
| `reservoir` / `upstream` / `downstream` | 库区、渠首与下游三级水面升降（按真实时间平滑插值），并驱动地形湿岸带、高水位痕迹与坝面水尺读数 |
| `flowSpeed` | 水面风浪与渠道流速、管内湍流水芯流速与微气泡、机组转子转速 |
| `gateOpen` | 十孔闸门与大坝五孔弧形闸门开度、泄流水舌与翻花强度 |
| `runningPumps` | 运行机组数量（转子启停） |
| `valvesOpen` + `alarm` | 关阀隔离时管网琥珀色高亮；`alarm` 触发闸门与水体的预警色调 |
| `rain` | 斜向雨丝密度/长度、水面雨点涟漪、天空阴云与雾光联动、24h 雨量过程图 |

## Label / Layer / View

- **Label**：`{ id, anchor: [x,y,z], kind, layer, text(condition) => string }`。`layer` 控制它随哪个图层显隐。
- **Layer**：`{ id, name, defaultOn, desc }`，`id` 须与引擎注册的图层一致：`terrain`、`water`、`dam`、`structures`、`pipes`、`vegetation`、`labels`。
- **场地拓扑 `SITE_TOPOLOGY`**：`src/domain/site.data.js` 中的 `levels`、`shorelines`、`headriver`、`platform`、`channels`、`intakeMouth`、`forebay`、`dam` 同时驱动 `terrainHeight()` 与 `ZONE_GLSL` 三级水面裁切；`dam` 段声明坝轴、堰顶、三层孔口、坝后厂房与通航建筑物参数。厂区地坪 `levels.apron = 13.50 m` 高于渠首设计洪水位 `9.20 m`，保证泵站与管网不被淹没；修改任一拓扑参数时 JS 地形与 GLSL 水面自动保持同源。
- **View**：`{ name, shortcut, position: [x,y,z], target: [x,y,z] }`。

## 自定义介质配色

在 `src/config/visual.config.js` 的 `PIPE_MEDIUM_STYLES` 中按 `type` 增加条目即可（或复制该项目并重定义样式映射后传给自定义 `builders.pipelines`）：

```js
reclaimed: { name: '再生水管', color: '#a78bfa', flow: '#ddd6fe', desc: '中水回用' }
```

校验规则详见 `src/domain/schemas.js` 中的 `validateFacility` / `validatePipeline` / `validateDomainData`。
