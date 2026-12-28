/**
 * 示例场地拓扑与三维浮动标注锚点（纯数据，无渲染依赖）。
 * engine/geometry/spatial.js 中 JS 高程函数与 GLSL 水面裁切均由 SITE_TOPOLOGY 生成。
 */

export const SITE_TOPOLOGY = {
  levels: { upstream: 5.60, downstream: 1.98, apron: 6.25 },
  /** 岸线参数：x = base + slope * z + amp * sin(freq * z) */
  shorelines: {
    upstreamRight: { base: 60, slope: 0.6, amp: 12, freq: 0.035 },
    downstreamLeft: { base: -20, slope: -0.45, amp: 0, freq: 0 },
    downstreamRight: { base: 108, slope: 0.22, amp: 10, freq: 0.025 }
  },
  platform: { outerX: [-96, 24], outerZ: [-60, 58], innerX: [-88, 16], innerZ: [-52, 50] },
  channels: { centers: [-50, -30], halfWidth: 6.2, zRange: [-44, 42], bottom: 2.1 },
  forebay: { xRange: [-50, -26], zRange: [2, 22], bottom: 2.2 }
};

/** text(condition) 接收当前工况快照，返回标注文案 */
export const FLOAT_LABELS = [
  { id: 'lb-up', anchor: [-6, 10.5, -24], kind: 'level', layer: 'water', text: (c) => `上游水位 ${c.upstream.toFixed(2)} m` },
  { id: 'lb-gate', anchor: [28, 11.2, -3], kind: 'flow', layer: 'structures', text: (c) => `2# 泄水闸  总流量 ${Math.round(c.flow)} m³/s` },
  { id: 'lb-down', anchor: [68, 5.6, 18], kind: 'level', layer: 'water', text: (c) => `下游水位 ${c.downstream.toFixed(2)} m` },
  { id: 'lb-pump', anchor: [-38, 15.2, 12], kind: 'pump', layer: 'structures', text: (c) => `泵站 ${c.runningPumps}# 机组  ${c.pumpPower.toFixed(2)} MW` },
  { id: 'lb-mgmt', anchor: [-76, 12.5, 76], kind: 'station', layer: 'structures', text: () => '管理站 · 配电房' },
  { id: 'lb-well', anchor: [-58, 10.5, 58], kind: 'node', layer: 'pipes', text: () => '2# 检查井  DN1000' }
];
