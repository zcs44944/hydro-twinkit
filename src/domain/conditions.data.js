/**
 * 工况定义（纯前端模拟，不接入实时采集）。
 * 新增工况只需在 CONDITIONS 中追加一项，UI 与三维引擎会自动联动。
 *
 * @typedef {Object} Condition
 * @property {string} id
 * @property {string} name         工况全称
 * @property {string} short        简称
 * @property {string} tag          状态标签
 * @property {number} reservoir    库区水位 (m，大坝上游)
 * @property {number} upstream     渠首水位 (m，大坝下游 / 进水渠)
 * @property {number} downstream   下游河道水位 (m)
 * @property {number} head         扬程 (m)
 * @property {number} efficiency   机组效率 (%)
 * @property {number} flow         总流量 (m³/s)
 * @property {number} pumpPower    单机组功率 (MW)
 * @property {number} rain         降雨强度系数 [0, 1]
 * @property {number} flowSpeed    管网/水面流速系数
 * @property {number} gateOpen     闸门平均开度 [0, 1]
 * @property {number} runningPumps 运行机组台数
 * @property {boolean} valvesOpen  进水检修阀是否开启
 * @property {boolean} alarm       是否触发预警视觉
 * @property {string[]} hint       运行提示条目
 * @property {string} statusText   状态描述
 */

/** @type {Record<string, Condition>} */
export const CONDITIONS = {
  normal: {
    id: 'normal', name: '正常输水', short: '正常', tag: '正常',
    reservoir: 9.00, upstream: 5.60, downstream: 1.98, head: 3.62, efficiency: 61.7,
    flow: 402, pumpPower: 1.83, rain: 0.15, flowSpeed: 1.0,
    gateOpen: 0.48, runningPumps: 2, valvesOpen: true, alarm: false,
    hint: [
      '当前枢纽处于正常供水工况，机组与闸门按调度曲线运行。',
      '库区水位 9.00 m，渠首 5.60 m，下游 1.98 m，两级跌水清晰可见。',
      '2#、1# 水泵机组并网运行，3# 机组热备用。'
    ],
    statusText: '正常输水 · 机组稳定运行'
  },
  low: {
    id: 'low', name: '小流量供水', short: '小流量', tag: '节能',
    reservoir: 9.70, upstream: 6.30, downstream: 1.42, head: 4.88, efficiency: 54.2,
    flow: 168, pumpPower: 0.92, rain: 0.0, flowSpeed: 0.42,
    gateOpen: 0.18, runningPumps: 1, valvesOpen: true, alarm: false,
    hint: [
      '夜间低负荷工况：仅 1# 机组低频运行，闸门保持小开度。',
      '下泄流量减小，库区与渠首水位分别抬升至 9.70 m / 6.30 m。',
      '建议关注渠道淤积与取水口漂浮物情况。'
    ],
    statusText: '小流量运行 · 单机组节能模式'
  },
  flood: {
    id: 'flood', name: '泄洪排涝', short: '泄水', tag: '预警',
    reservoir: 12.60, upstream: 9.20, downstream: 4.55, head: 4.65, efficiency: 72.4,
    flow: 826, pumpPower: 1.83, rain: 1.0, flowSpeed: 2.2,
    gateOpen: 1.0, runningPumps: 3, valvesOpen: true, alarm: true,
    hint: [
      '强降雨工况：库区水位 12.60 m 超汛限，大坝溢流表孔与十孔闸全开。',
      '三台机组全部投入运行，下游河道水位涨至 4.55 m，流速显著增大。',
      '注意坝趾消力池与下游消力池冲刷，加强沿岸防汛巡查。'
    ],
    statusText: '泄洪排涝 · 高水位预警'
  },
  maintenance: {
    id: 'maintenance', name: '检修关阀', short: '检修', tag: '停运',
    reservoir: 8.50, upstream: 5.10, downstream: 1.20, head: 3.90, efficiency: 0,
    flow: 0, pumpPower: 0, rain: 0.0, flowSpeed: 0.0,
    gateOpen: 0.0, runningPumps: 0, valvesOpen: false, alarm: true,
    hint: [
      '计划检修工况：进水检修阀关闭，闸门落底，机组全部停机。',
      '输水干管停止流动，管网以琥珀色高亮标识隔离段。',
      '上游来水经溢流管旁通，保障渠系安全。'
    ],
    statusText: '检修关阀 · 设备隔离中'
  }
};

export const DEFAULT_CONDITION_ID = 'normal';

/**
 * 创建可变工况状态（避免直接修改静态定义）。
 * 提供快照、切换工况与降雨覆盖三类操作，供控制器和引擎共同消费。
 */
export function createSimulationState(initialId = DEFAULT_CONDITION_ID) {
  const state = { ...(CONDITIONS[initialId] || CONDITIONS[DEFAULT_CONDITION_ID]) };

  return {
    snapshot: () => ({ ...state }),
    conditionId: () => state.id,
    setCondition(id) {
      if (!CONDITIONS[id]) return false;
      Object.assign(state, CONDITIONS[id]);
      return true;
    },
    setRainOverride(intensity) {
      state.rain = intensity === null ? CONDITIONS[state.id].rain : intensity;
    },
    withRainOverride(intensity) {
      return intensity === null ? { ...state } : { ...state, rain: intensity };
    }
  };
}

/** 降雨档位与 24 小时雨量过程模拟（纯前端演示数据） */
export const RAIN_PRESETS = [
  { label: '晴', intensity: 0.0 },
  { label: '小雨 10', intensity: 0.35 },
  { label: '中雨 25', intensity: 0.65 },
  { label: '暴雨 60', intensity: 1.0 }
];

export const WEATHER_PERIODS = [
  { id: 'today', label: '今天' },
  { id: 'month', label: '本月' },
  { id: 'year', label: '本年' }
];

export const rainRateFromIntensity = (intensity) => Math.round(intensity * 60);

export function weatherLabelFromRate(rate) {
  if (rate < 5) return '晴';
  if (rate < 20) return '小雨';
  if (rate < 40) return '中雨';
  return '暴雨';
}

/** 生成 24 小时雨量过程柱状数据（确定性波形） */
export function createRainfallSeries(intensity, period = 'today') {
  const base = period === 'month'
    ? Math.min(1, intensity + 0.22)
    : period === 'year' ? Math.max(0, intensity - 0.08) : intensity;
  return Array.from({ length: 24 }, (_, i) => {
    const wave = Math.sin(i * 0.55 + 1.2) * 0.35 + Math.sin(i * 1.3) * 0.2 + 0.55;
    return Math.max(0.03, Math.min(1, wave * (0.15 + base * 0.95)));
  });
}
