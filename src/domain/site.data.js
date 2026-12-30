/**
 * 示例场地拓扑与三维浮动标注锚点（纯数据，无渲染依赖）。
 * twin/geometry/spatial.js 中 JS 高程函数与 GLSL 三级水面裁切均由此文件生成。
 *
 * 枢纽布置参照大型重力坝枢纽（三峡式）：上游调节库区 → 直线混凝土重力坝
 * （泄洪表孔 / 深孔 / 底孔 + 坝后式电站 + 右岸双线船闸与升船机）→ 渠首主河道
 * → 左岸高地泵站（从河道侧引水，地坪高于设计洪水位）→ 十孔节制泄水闸 → 下游河道。
 */

export const APRON_Y = 13.50;

export const SITE_TOPOLOGY = {
  /** 高程体系（米）：厂区地坪 13.50 高于渠首最高洪水位 9.20，坝顶 17.20 高于库区最高洪水位 12.60 */
  levels: {
    reservoir: 9.00,
    upstream: 5.60,
    downstream: 1.98,
    apron: 13.50
  },
  /** 库区右岸与下游河岸线：x = base + slope * z + amp * sin(freq * z) */
  shorelines: {
    reservoirRight: { base: 96, slope: 0.52, amp: 14, freq: 0.028 },
    downstreamLeft: { base: -24, slope: -0.45, amp: 0, freq: 0 },
    downstreamRight: { base: 106, slope: 0.22, amp: 10, freq: 0.025 }
  },
  /** 坝下游至泄水闸的连续主河槽（与十孔闸跨距完全重合） */
  headriver: {
    leftBase: -18, leftSlope: -0.06,
    rightBase: 82, rightSlope: 0.04,
    bed: -3.2
  },
  /** 左岸站区平台：高于渠首洪水位，与河道之间以防洪堤隔开 */
  platform: { outerX: [-96, -22], outerZ: [-60, 96], innerX: [-88, -26], innerZ: [-52, 90] },
  /** 泵站两条引水渠（自左岸渠首引水口分水，止于前池，堤顶与厂区地坪齐平） */
  channels: { centers: [-50, -30], halfWidth: 6.2, zRange: [-44, 0], bottom: 2.1 },
  /** 渠首引水喇叭口（连通主河道与进水渠） */
  intakeMouth: { xRange: [-56, -19], zRange: [-48, -36] },
  /** 前池位于进水渠末端、泵房上游侧，不与泵房及出水管道重叠 */
  forebay: { xRange: [-54, -26], zRange: [0, 4.5], bottom: 2.2 },

  /** 直线混凝土重力坝（三峡式分层泄洪 + 坝后电站 + 通航建筑物） */
  dam: {
    z: -112,
    arch: 0,
    xRange: [-120, 98],
    crestY: 17.2,
    baseY: -6.5,
    crestWidth: 8.0,
    baseWidth: 30.0,
    reservoirBed: -5.5,
    /** 泄洪坝段自上而下三层孔口 */
    spillway: {
      surface: { xStart: -8, count: 5, bayWidth: 8.6, weirY: 11.8 },
      deep: { xStart: -8, count: 6, bayWidth: 7.16, centerY: 6.2, height: 3.8 },
      bottom: { xStart: 2.25, count: 3, bayWidth: 7.5, centerY: -1.0, height: 3.0 }
    },
    /** 坝后式电站厂房（左岸 4 台 + 右岸 2 台机组） */
    powerhouse: {
      left: { xStart: -92, xEnd: -44 },
      right: { xStart: 50, xEnd: 82 },
      zStart: -102, zEnd: -80,
      deckY: 10.4
    },
    /** 右岸双线五级船闸与垂直升船机（与主坝平行） */
    navigation: {
      lockX: [104, 124],
      lockZStart: -150, lockZEnd: -66,
      stages: 5,
      liftX: 138, liftZ: -112
    }
  }
};

/** text(condition) 接收当前工况快照，返回标注文案 */
export const FLOAT_LABELS = [
  { id: 'lb-res', anchor: [-62, 15.8, -138], kind: 'level', layer: 'water', text: (c) => `库区水位 ${(c.reservoir ?? c.upstream + 3.4).toFixed(2)} m` },
  { id: 'lb-dam', anchor: [-8, 21.2, -112], kind: 'flow', layer: 'dam', text: (c) => `重力坝泄量 ${Math.round(c.flow * 0.6)} m³/s` },
  { id: 'lb-power', anchor: [-68, 13.5, -88], kind: 'pump', layer: 'dam', text: (c) => `坝后电站 ${Math.max(1, Math.round(c.flowSpeed * 4))}# 机组运行` },
  { id: 'lb-lock', anchor: [114, 15.0, -106], kind: 'station', layer: 'dam', text: () => '双线五级船闸 · 升船机' },
  { id: 'lb-up', anchor: [-6, 10.5, -24], kind: 'level', layer: 'water', text: (c) => `渠首水位 ${c.upstream.toFixed(2)} m` },
  { id: 'lb-gate', anchor: [28, 14.6, -3], kind: 'flow', layer: 'structures', text: (c) => `十孔节制闸  总流量 ${Math.round(c.flow)} m³/s` },
  { id: 'lb-down', anchor: [68, 7.6, 18], kind: 'level', layer: 'water', text: (c) => `下游水位 ${c.downstream.toFixed(2)} m` },
  { id: 'lb-pump', anchor: [-38, 22.0, 12], kind: 'pump', layer: 'structures', text: (c) => `泵站 ${c.runningPumps}# 机组  ${c.pumpPower.toFixed(2)} MW` },
  { id: 'lb-mgmt', anchor: [-76, 19.5, 76], kind: 'station', layer: 'structures', text: () => '管理站 · 配电房' },
  { id: 'lb-well', anchor: [-58, 17.0, 58], kind: 'node', layer: 'pipes', text: () => '2# 检查井  DN1000' }
];
