/**
 * 示例管网拓扑数据（领域层，零渲染依赖）。
 * 每条管线拆分为可独立点击、独立启停的管段；points 顺序即水流方向。
 * type 对应 config/visual.config.js 中的介质样式。
 *
 * flowGate：声明式过流前置条件（水流拓扑），由 domain/schemas.js 的 resolvePipelineFlow 求解：
 *   - entities   : 依赖的构件开关状态（出水口、机组、阀门等）
 *   - pipelines  : 依赖的上游管段是否过流
 *   - mode       : 'all'（全部满足，默认）或 'any'（任一满足）
 * 二创项目只需修改此字段即可重新定义水流联动，无需改动三维引擎。
 */

/** @type {Array<{id:string,name:string,code:string,type:string,diameter:string,material:string,designFlow:string,pressure:string,radius:number,switchable:boolean,flowGate?:object,points:number[][]}>} */
export const PIPELINES = [
  {
    id: 'pipe-supply-out-1', name: '1# 出水口连接管', code: 'SO-DN800-1', type: 'supply',
    diameter: 'DN800', material: '钢管 Q235B', designFlow: '20.7 m³/s', pressure: '0.38 MPa', radius: 0.48,
    switchable: true,
    flowGate: { entities: ['pump-outlet-1', 'pump-unit-1'], mode: 'all' },
    points: [[-44, 7.6, 21], [-44, 7.6, 26]]
  },
  {
    id: 'pipe-supply-out-2', name: '2# 出水口连接管', code: 'SO-DN800-2', type: 'supply',
    diameter: 'DN800', material: '钢管 Q235B', designFlow: '20.7 m³/s', pressure: '0.38 MPa', radius: 0.48,
    switchable: true,
    flowGate: { entities: ['pump-outlet-2', 'pump-unit-2'], mode: 'all' },
    points: [[-38, 7.6, 21], [-38, 7.6, 26]]
  },
  {
    id: 'pipe-supply-out-3', name: '3# 出水口连接管', code: 'SO-DN800-3', type: 'supply',
    diameter: 'DN800', material: '钢管 Q235B', designFlow: '20.7 m³/s', pressure: '0.38 MPa', radius: 0.48,
    switchable: true,
    flowGate: { entities: ['pump-outlet-3', 'pump-unit-3'], mode: 'all' },
    points: [[-32, 7.6, 21], [-32, 7.6, 26]]
  },
  {
    id: 'pipe-supply-main-a', name: '输水干管 · 前段', code: 'S-DN1000-A', type: 'supply',
    diameter: 'DN1000', material: '球墨铸铁管', designFlow: '3.20 m³/s', pressure: '0.42 MPa', radius: 0.62,
    switchable: true,
    flowGate: {
      pipelines: ['pipe-supply-out-1', 'pipe-supply-out-2', 'pipe-supply-out-3'],
      mode: 'any'
    },
    points: [[-38, 7.6, 26], [-38, 7.6, 42], [-52, 7.6, 42]]
  },
  {
    id: 'pipe-supply-main-b', name: '输水干管 · 后段', code: 'S-DN1000-B', type: 'supply',
    diameter: 'DN1000', material: '球墨铸铁管', designFlow: '3.20 m³/s', pressure: '0.40 MPa', radius: 0.62,
    switchable: true,
    flowGate: { entities: ['valve-a'], pipelines: ['pipe-supply-main-a'], mode: 'all' },
    points: [[-52, 7.6, 42], [-64, 7.6, 42], [-64, 7.6, 58], [-76, 7.6, 58]]
  },
  {
    id: 'pipe-supply-branch-a', name: '泵站出水支管 · 前段', code: 'S-DN800-A', type: 'supply',
    diameter: 'DN800', material: '钢管 Q235B', designFlow: '1.85 m³/s', pressure: '0.38 MPa', radius: 0.48,
    switchable: true,
    flowGate: { entities: ['valve-b'], pipelines: ['pipe-supply-out-1'], mode: 'all' },
    points: [[-50, 7.6, 12], [-46, 7.6, 12], [-46, 7.6, 26]]
  },
  {
    id: 'pipe-supply-branch-b', name: '泵站出水支管 · 后段', code: 'S-DN800-B', type: 'supply',
    diameter: 'DN800', material: '钢管 Q235B', designFlow: '1.85 m³/s', pressure: '0.36 MPa', radius: 0.48,
    switchable: true,
    flowGate: { entities: ['valve-b'], pipelines: ['pipe-supply-branch-a'], mode: 'all' },
    points: [[-46, 7.6, 26], [-38, 7.6, 26]]
  },
  {
    id: 'pipe-drain-main-a', name: '排水总管 · 前段', code: 'D-DN1200-A', type: 'drain',
    diameter: 'DN1200', material: '钢筋混凝土管', designFlow: '4.60 m³/s', pressure: '0.18 MPa', radius: 0.72,
    switchable: true,
    flowGate: { entities: ['valve-c'], mode: 'all' },
    points: [[-30, 7.6, 34], [-30, 7.6, 40], [-46, 7.6, 40]]
  },
  {
    id: 'pipe-drain-main-b', name: '排水总管 · 后段', code: 'D-DN1200-B', type: 'drain',
    diameter: 'DN1200', material: '钢筋混凝土管', designFlow: '4.60 m³/s', pressure: '0.16 MPa', radius: 0.72,
    switchable: true,
    flowGate: { entities: ['valve-c'], pipelines: ['pipe-drain-main-a'], mode: 'all' },
    points: [[-46, 7.6, 40], [-46, 7.6, 58], [-58, 7.6, 58]]
  },
  {
    id: 'pipe-overflow-a', name: '溢流管 · 前段', code: 'O-DN600-A', type: 'overflow',
    diameter: 'DN600', material: 'HDPE 双壁波纹管', designFlow: '0.95 m³/s', pressure: '0.10 MPa', radius: 0.38,
    switchable: true,
    flowGate: { entities: ['valve-d'], mode: 'all' },
    points: [[-62, 7.6, 10], [-74, 7.6, 10], [-74, 7.6, 48]]
  },
  {
    id: 'pipe-overflow-b', name: '溢流管 · 后段', code: 'O-DN600-B', type: 'overflow',
    diameter: 'DN600', material: 'HDPE 双壁波纹管', designFlow: '0.95 m³/s', pressure: '0.10 MPa', radius: 0.38,
    switchable: true,
    flowGate: { entities: ['valve-d'], pipelines: ['pipe-overflow-a'], mode: 'all' },
    points: [[-74, 7.6, 48], [-62, 7.6, 48], [-62, 7.6, 64]]
  }
];
