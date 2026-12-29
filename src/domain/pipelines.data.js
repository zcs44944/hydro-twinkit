/**
 * 示例管网拓扑数据（领域层，零渲染依赖）。
 * 每条管线拆分为可独立点击、独立启停的管段；points 顺序即水流方向。
 * type 对应 config/visual.config.js 中的介质样式。
 *
 * 所有管段首尾相接构成闭合拓扑：
 *   出水汇流链  out-1/2/3 → header-l/r → main-a → main-b（至管理站）
 *   支管旁通链  out-1 → branch-feed → branch-a → branch-b（汇入干管）
 *   排水链      前池立管 → drain-main-a → drain-main-b（至 2# 检查井）
 *   溢流旁通链  drain-main-a → overflow-collector → well-1 → overflow-a → overflow-b（至 2# 检查井）
 *
 * flowGate：声明式过流前置条件（水流拓扑），由 domain/schemas.js 的 resolvePipelineFlow 求解：
 *   - entities   : 依赖的构件开关状态（出水口、机组、阀门等）
 *   - pipelines  : 依赖的上游管段是否过流
 *   - mode       : 'all'（全部满足，默认）或 'any'（任一满足）
 * 二创项目只需修改此字段即可重新定义水流联动，无需改动三维引擎。
 */

import { APRON_Y } from './site.data.js';

const PIPE_Y = APRON_Y + 1.35;

/** @type {Array<{id:string,name:string,code:string,type:string,diameter:string,material:string,designFlow:string,pressure:string,radius:number,switchable:boolean,flowGate?:object,points:number[][]}>} */
export const PIPELINES = [
  // ── 三台机组独立出水连接管 ───────────────────────────────
  {
    id: 'pipe-supply-out-1', name: '1# 出水口连接管', code: 'SO-DN800-1', type: 'supply',
    diameter: 'DN800', material: '钢管 Q235B', designFlow: '20.7 m³/s', pressure: '0.38 MPa', radius: 0.48,
    switchable: true,
    flowGate: { entities: ['pump-outlet-1', 'pump-unit-1'], mode: 'all' },
    points: [[-44, PIPE_Y, 21], [-44, PIPE_Y, 26]]
  },
  {
    id: 'pipe-supply-out-2', name: '2# 出水口连接管', code: 'SO-DN800-2', type: 'supply',
    diameter: 'DN800', material: '钢管 Q235B', designFlow: '20.7 m³/s', pressure: '0.38 MPa', radius: 0.48,
    switchable: true,
    flowGate: { entities: ['pump-outlet-2', 'pump-unit-2'], mode: 'all' },
    points: [[-38, PIPE_Y, 21], [-38, PIPE_Y, 26]]
  },
  {
    id: 'pipe-supply-out-3', name: '3# 出水口连接管', code: 'SO-DN800-3', type: 'supply',
    diameter: 'DN800', material: '钢管 Q235B', designFlow: '20.7 m³/s', pressure: '0.38 MPa', radius: 0.48,
    switchable: true,
    flowGate: { entities: ['pump-outlet-3', 'pump-unit-3'], mode: 'all' },
    points: [[-32, PIPE_Y, 21], [-32, PIPE_Y, 26]]
  },

  // ── 出水汇流总管（左右两翼均向 2# 汇流中心流动） ──────────
  {
    id: 'pipe-supply-header-l', name: '出水汇流管 · 左翼', code: 'H-DN1000-L', type: 'supply',
    diameter: 'DN1000', material: '球墨铸铁管', designFlow: '20.7 m³/s', pressure: '0.41 MPa', radius: 0.62,
    switchable: true,
    flowGate: { pipelines: ['pipe-supply-out-1'], mode: 'all' },
    points: [[-44, PIPE_Y, 26], [-38, PIPE_Y, 26]]
  },
  {
    id: 'pipe-supply-header-r', name: '出水汇流管 · 右翼', code: 'H-DN1000-R', type: 'supply',
    diameter: 'DN1000', material: '球墨铸铁管', designFlow: '20.7 m³/s', pressure: '0.41 MPa', radius: 0.62,
    switchable: true,
    flowGate: { pipelines: ['pipe-supply-out-3'], mode: 'all' },
    points: [[-32, PIPE_Y, 26], [-38, PIPE_Y, 26]]
  },

  // ── 输水干管 ─────────────────────────────────────────────
  {
    id: 'pipe-supply-main-a', name: '输水干管 · 前段', code: 'S-DN1000-A', type: 'supply',
    diameter: 'DN1000', material: '球墨铸铁管', designFlow: '62.0 m³/s', pressure: '0.42 MPa', radius: 0.62,
    switchable: true,
    flowGate: {
      pipelines: ['pipe-supply-out-2', 'pipe-supply-header-l', 'pipe-supply-header-r'],
      mode: 'any'
    },
    points: [[-38, PIPE_Y, 26], [-38, PIPE_Y, 42], [-52, PIPE_Y, 42]]
  },
  {
    id: 'pipe-supply-main-b', name: '输水干管 · 后段', code: 'S-DN1000-B', type: 'supply',
    diameter: 'DN1000', material: '球墨铸铁管', designFlow: '3.20 m³/s', pressure: '0.40 MPa', radius: 0.62,
    switchable: true,
    flowGate: { entities: ['valve-a'], pipelines: ['pipe-supply-main-a'], mode: 'all' },
    points: [[-52, PIPE_Y, 42], [-64, PIPE_Y, 42], [-64, PIPE_Y, 58], [-76, PIPE_Y, 58], [-76, PIPE_Y, 66]]
  },

  // ── 泵站支管（自 1# 出水口引至泵房西侧，回接汇流中心） ────
  {
    id: 'pipe-supply-branch-feed', name: '支管引水管', code: 'B-DN800-0', type: 'supply',
    diameter: 'DN800', material: '钢管 Q235B', designFlow: '1.85 m³/s', pressure: '0.38 MPa', radius: 0.48,
    switchable: true,
    flowGate: { entities: ['pump-outlet-1', 'pump-unit-1'], mode: 'all' },
    points: [[-44, PIPE_Y, 21], [-51.2, PIPE_Y, 21], [-51.2, PIPE_Y, 12]]
  },
  {
    id: 'pipe-supply-branch-a', name: '泵站出水支管 · 前段', code: 'S-DN800-A', type: 'supply',
    diameter: 'DN800', material: '钢管 Q235B', designFlow: '1.85 m³/s', pressure: '0.38 MPa', radius: 0.48,
    switchable: true,
    flowGate: { entities: ['valve-b'], pipelines: ['pipe-supply-branch-feed'], mode: 'all' },
    points: [[-51.2, PIPE_Y, 12], [-46, PIPE_Y, 12], [-46, PIPE_Y, 26]]
  },
  {
    id: 'pipe-supply-branch-b', name: '泵站出水支管 · 后段', code: 'S-DN800-B', type: 'supply',
    diameter: 'DN800', material: '钢管 Q235B', designFlow: '1.85 m³/s', pressure: '0.36 MPa', radius: 0.48,
    switchable: true,
    flowGate: { entities: ['valve-b'], pipelines: ['pipe-supply-branch-a'], mode: 'all' },
    points: [[-46, PIPE_Y, 26], [-38, PIPE_Y, 26]]
  },

  // ── 排水总管（前池立管起，汇入 2# 检查井） ────────────────
  {
    id: 'pipe-drain-main-a', name: '排水总管 · 前段', code: 'D-DN1200-A', type: 'drain',
    diameter: 'DN1200', material: '钢筋混凝土管', designFlow: '4.60 m³/s', pressure: '0.18 MPa', radius: 0.72,
    switchable: true,
    flowGate: { entities: ['valve-c'], mode: 'all' },
    points: [[-30, 5.1, 32], [-30, PIPE_Y, 32], [-30, PIPE_Y, 40], [-46, PIPE_Y, 40]]
  },
  {
    id: 'pipe-drain-main-b', name: '排水总管 · 后段', code: 'D-DN1200-B', type: 'drain',
    diameter: 'DN1200', material: '钢筋混凝土管', designFlow: '4.60 m³/s', pressure: '0.16 MPa', radius: 0.72,
    switchable: true,
    flowGate: { entities: ['valve-c'], pipelines: ['pipe-drain-main-a'], mode: 'all' },
    points: [[-46, PIPE_Y, 40], [-46, PIPE_Y, 58], [-58, PIPE_Y, 58]]
  },

  // ── 溢流旁通（自排水干管分流，经 1# 井与 4# 阀，回接 2# 井） ──
  {
    id: 'pipe-overflow-collector', name: '溢流分流管', code: 'O-DN600-0', type: 'overflow',
    diameter: 'DN600', material: 'HDPE 双壁波纹管', designFlow: '0.95 m³/s', pressure: '0.10 MPa', radius: 0.38,
    switchable: true,
    flowGate: { entities: ['valve-c'], pipelines: ['pipe-drain-main-a'], mode: 'all' },
    points: [[-46, PIPE_Y, 40], [-62, PIPE_Y, 40], [-62, PIPE_Y, 30]]
  },
  {
    id: 'pipe-overflow-a', name: '溢流管 · 前段', code: 'O-DN600-A', type: 'overflow',
    diameter: 'DN600', material: 'HDPE 双壁波纹管', designFlow: '0.95 m³/s', pressure: '0.10 MPa', radius: 0.38,
    switchable: true,
    flowGate: { entities: ['valve-d'], pipelines: ['pipe-overflow-collector'], mode: 'all' },
    points: [[-62, PIPE_Y, 30], [-74, PIPE_Y, 30], [-74, PIPE_Y, 48]]
  },
  {
    id: 'pipe-overflow-b', name: '溢流管 · 后段', code: 'O-DN600-B', type: 'overflow',
    diameter: 'DN600', material: 'HDPE 双壁波纹管', designFlow: '0.95 m³/s', pressure: '0.10 MPa', radius: 0.38,
    switchable: true,
    flowGate: { entities: ['valve-d'], pipelines: ['pipe-overflow-a'], mode: 'all' },
    points: [[-74, PIPE_Y, 48], [-62, PIPE_Y, 48], [-58, PIPE_Y, 58]]
  }
];
