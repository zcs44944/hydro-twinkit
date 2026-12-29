/**
 * 视觉与交互配置：介质配色、图层清单、预设视角与图例。
 * 作为 HydroTwinViewer 的默认配置，外部项目可通过 config / scenario props 覆盖。
 */

export const PIPE_MEDIUM_STYLES = {
  supply: { name: '输水管', color: '#3fb8ff', flow: '#9ce8ff', desc: '清水输送 / 供水干管' },
  drain: { name: '排水管', color: '#25d6b8', flow: '#a4fff0', desc: '雨污水 / 排涝通道' },
  overflow: { name: '溢流管', color: '#f5a623', flow: '#ffe0a3', desc: '超标准溢流 / 应急泄流' }
};

export const VISUAL_SEMANTICS = {
  selection: '#3fe0ff',
  alarm: '#f59e0b',
  water: '#2d98a0',
  measurement: '#38f0ff'
};

export const EXTRA_LEGEND_ITEMS = [
  { color: VISUAL_SEMANTICS.selection, name: '选中高亮', desc: '点击设施或管线后的选中框' },
  { color: VISUAL_SEMANTICS.alarm, name: '预警 / 隔离', desc: '异常工况、关阀隔离段' },
  { color: VISUAL_SEMANTICS.water, name: '水体', desc: '上游库区 / 下游河道流动水面' }
];

/** 场景图层注册表（id 与 LayerRegistry 一一对应） */
export const LAYER_DEFINITIONS = [
  { id: 'terrain', name: '地形与道路', defaultOn: true, desc: '高差地形、岩层护坡、场区道路与照明' },
  { id: 'water', name: '河湖水面', defaultOn: true, desc: '库区 / 渠首 / 下游三级水面与雨纹联动' },
  { id: 'dam', name: '拦河大坝', defaultOn: true, desc: '重力坝、表孔/深孔/底孔、坝后电站与船闸升船机' },
  { id: 'structures', name: '水工建筑物', defaultOn: true, desc: '泵站、进水渠、泄水闸、阀门与检查井' },
  { id: 'pipes', name: '管网与节点', defaultOn: true, desc: '输水 / 排水 / 溢流管线与湍流水流' },
  { id: 'vegetation', name: '绿化植被', defaultOn: true, desc: '多层树冠林木、灌木草丛与坡面绿化' },
  { id: 'labels', name: '三维标注', defaultOn: true, desc: 'DOM 投影浮动数据标签' }
];

/** 预设相机视角：position / target 均为世界坐标 [x, y, z]（米） */
export const VIEW_PRESETS = {
  overview: { name: '全局总览', shortcut: '全', icon: '◎', position: [156, 112, 188], target: [-6, 8, -34] },
  dam: { name: '拦河大坝', shortcut: '坝', icon: '◭', position: [-98, 62, -26], target: [-2, 10, -108] },
  pump: { name: '泵站特写', shortcut: '泵', icon: '⚙', position: [-4, 42, 66], target: [-40, 14, 14] },
  pipes: { name: '管网细节', shortcut: '网', icon: '⛓', position: [8, 48, 96], target: [-50, 15, 42] },
  sluice: { name: '闸室近景', shortcut: '闸', icon: '▤', position: [68, 38, 48], target: [34, 6, 0] },
  station: { name: '管理站', shortcut: '站', icon: '⌂', position: [-24, 36, 114], target: [-76, 14, 76] }
};

export const DEFAULT_VIEW_ID = 'overview';

/** 图层面板中的单体快捷显隐项 */
export const QUICK_FACILITY_TOGGLES = [
  { id: 'dam-main', name: '拦河重力拱坝' },
  { id: 'pump-house', name: '主泵站厂房' },
  { id: 'sluice-gate', name: '泄水闸室' },
  { id: 'intake-1', name: '1# 进水渠' },
  { id: 'intake-2', name: '2# 进水渠' },
  { id: 'management', name: '管理站' },
  { id: 'valve-a', name: '检修阀门' }
];
