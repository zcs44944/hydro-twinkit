/**
 * 示例管网拓扑数据（领域层，零渲染依赖）。
 * points 的坐标顺序即水流方向；type 对应 config/visual.config.js 中的介质样式。
 */

/** @type {Array<{id:string,name:string,code:string,type:string,diameter:string,material:string,designFlow:string,pressure:string,radius:number,points:number[][]}>} */
export const PIPELINES = [
  {
    id: 'pipe-supply-main', name: '输水干管', code: 'S-DN1000', type: 'supply',
    diameter: 'DN1000', material: '球墨铸铁管', designFlow: '3.20 m³/s', pressure: '0.42 MPa', radius: 0.62,
    points: [
      [-38, 7.6, 20], [-38, 7.6, 34], [-38, 7.6, 42],
      [-52, 7.6, 42], [-64, 7.6, 42], [-64, 7.6, 58], [-76, 7.6, 58]
    ]
  },
  {
    id: 'pipe-supply-branch', name: '泵站出水支管', code: 'S-DN800', type: 'supply',
    diameter: 'DN800', material: '钢管 Q235B', designFlow: '1.85 m³/s', pressure: '0.38 MPa', radius: 0.48,
    points: [[-50, 7.6, 12], [-46, 7.6, 12], [-46, 7.6, 26], [-38, 7.6, 26]]
  },
  {
    id: 'pipe-drain-main', name: '排水总管', code: 'D-DN1200', type: 'drain',
    diameter: 'DN1200', material: '钢筋混凝土管', designFlow: '4.60 m³/s', pressure: '0.18 MPa', radius: 0.72,
    points: [[-30, 7.6, 34], [-30, 7.6, 40], [-46, 7.6, 40], [-46, 7.6, 58], [-58, 7.6, 58]]
  },
  {
    id: 'pipe-overflow', name: '溢流管', code: 'O-DN600', type: 'overflow',
    diameter: 'DN600', material: 'HDPE 双壁波纹管', designFlow: '0.95 m³/s', pressure: '0.10 MPa', radius: 0.38,
    points: [[-62, 7.6, 10], [-74, 7.6, 10], [-74, 7.6, 48], [-62, 7.6, 48], [-62, 7.6, 64]]
  }
];
