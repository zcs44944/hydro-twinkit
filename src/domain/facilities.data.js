/**
 * 示例水工设施单体数据（领域层，零渲染依赖）。
 *
 * @typedef {Object} Facility
 * @property {string} id            唯一标识，与三维构件 userData.facilityId 对应
 * @property {string} name          设施名称
 * @property {string} code          设施编号
 * @property {'pump'|'pumpUnit'|'gate'|'channel'|'valve'|'well'|'building'} category
 * @property {string} layer         所属图层 id（见 config/visual.config.js）
 * @property {number[]} position    [x, y, z] 参考坐标（米）
 * @property {number[]} size        [w, h, d] 参考尺寸（米）
 * @property {string} status        静态状态描述
 * @property {Array<[string,string]>} params 参数表
 * @property {string} desc          工艺说明
 * @property {string} [modelUrl]    可选：外部 glb/glTF 模型路径，配置后替换程序化占位几何
 * @property {number} [modelScale]  可选：外部模型缩放系数
 * @property {number[]} [modelRotation] 可选：外部模型欧拉角 [x,y,z]（弧度）
 */

/** @type {Facility[]} */
export const FACILITIES = [
  {
    id: 'pump-house', name: '主泵站厂房', code: 'PS-01', category: 'pump', layer: 'structures',
    position: [-38, 6.25, 12], size: [23, 11, 15], status: '运行正常',
    params: [
      ['装机容量', '3 × 1.83 MW'], ['设计流量', '62.0 m³/s'],
      ['设计扬程', '3.62 m'], ['机组形式', '立式轴流泵'], ['建成年份', '2018 年']
    ],
    desc: '厂房内设 3 台立式轴流泵机组，承担枢纽灌溉供水及排涝任务。'
  },
  {
    id: 'pump-unit-1', name: '1# 水泵机组', code: 'PU-01', category: 'pumpUnit', layer: 'structures',
    position: [-44, 6.25, 12], size: [3.4, 4.5, 3.4], status: '运行',
    params: [['额定功率', '1.83 MW'], ['额定流量', '20.7 m³/s'], ['转速', '245 r/min'], ['运行电流', '218 A']],
    desc: '1# 机组为主用机组，启停状态随工况联动变化。'
  },
  {
    id: 'pump-unit-2', name: '2# 水泵机组', code: 'PU-02', category: 'pumpUnit', layer: 'structures',
    position: [-38, 6.25, 12], size: [3.4, 4.5, 3.4], status: '运行',
    params: [['额定功率', '1.83 MW'], ['额定流量', '20.7 m³/s'], ['转速', '245 r/min'], ['运行电流', '214 A']],
    desc: '2# 机组为主用机组，与 1# 机组互为备用。'
  },
  {
    id: 'pump-unit-3', name: '3# 水泵机组', code: 'PU-03', category: 'pumpUnit', layer: 'structures',
    position: [-32, 6.25, 12], size: [3.4, 4.5, 3.4], status: '备用',
    params: [['额定功率', '1.83 MW'], ['额定流量', '20.7 m³/s'], ['转速', '0 r/min'], ['运行电流', '0 A']],
    desc: '3# 机组为备用机组，小流量及检修工况下保持停机。'
  },
  {
    id: 'sluice-gate', name: '泄水闸室', code: 'SG-01', category: 'gate', layer: 'structures',
    position: [36, 6.25, 0], size: [82, 11.6, 18], status: '部分开启',
    params: [
      ['闸门孔数', '10 孔'], ['单孔净宽', '6.5 m'], ['闸门形式', '平面钢闸门'],
      ['设计泄量', '402 m³/s'], ['启闭机', 'QPQ-2×160 kN']
    ],
    desc: '十孔节制闸，承担上游水位调控与泄洪任务，闸门开度随工况联动。'
  },
  {
    id: 'intake-1', name: '1# 进水渠', code: 'IC-01', category: 'channel', layer: 'structures',
    position: [-50, 6.25, 0], size: [10, 4, 84], status: '通水',
    params: [['渠道长度', '84 m'], ['净宽', '9.2 m'], ['设计流速', '1.35 m/s'], ['衬砌形式', 'C30 钢筋混凝土']],
    desc: '1# 引水渠连接上游库区与泵站前池，渠首设检修闸门。'
  },
  {
    id: 'intake-2', name: '2# 进水渠', code: 'IC-02', category: 'channel', layer: 'structures',
    position: [-30, 6.25, 0], size: [10, 4, 84], status: '通水',
    params: [['渠道长度', '84 m'], ['净宽', '9.2 m'], ['设计流速', '1.35 m/s'], ['衬砌形式', 'C30 钢筋混凝土']],
    desc: '2# 引水渠与 1# 进水渠并联运行，提高取水可靠性。'
  },
  {
    id: 'valve-a', name: '1# 检修阀', code: 'VL-01', category: 'valve', layer: 'pipes',
    position: [-50, 6.25, -20], size: [3.2, 2.6, 3.2], status: '开启',
    params: [['公称直径', 'DN800'], ['阀门形式', '蝶阀'], ['设计压力', '0.6 MPa'], ['启闭方式', '电动']],
    desc: '渠首检修控制阀，检修工况下自动关闭并高亮提示。'
  },
  {
    id: 'valve-b', name: '2# 检修阀', code: 'VL-02', category: 'valve', layer: 'pipes',
    position: [-30, 6.25, -20], size: [3.2, 2.6, 3.2], status: '开启',
    params: [['公称直径', 'DN800'], ['阀门形式', '蝶阀'], ['设计压力', '0.6 MPa'], ['启闭方式', '电动']],
    desc: '并联管路检修控制阀。'
  },
  {
    id: 'well-1', name: '1# 检查井', code: 'MH-01', category: 'well', layer: 'pipes',
    position: [-62, 6.25, 30], size: [3.2, 1.5, 3.2], status: '正常',
    params: [['井深', '4.5 m'], ['井径', '3.0 m'], ['井底高程', '1.70 m'], ['材质', '预制混凝土']],
    desc: '排水管网转角检查井，便于巡检与清淤。'
  },
  {
    id: 'well-2', name: '2# 检查井', code: 'MH-02', category: 'well', layer: 'pipes',
    position: [-58, 6.25, 58], size: [3.2, 1.5, 3.2], status: '正常',
    params: [['井深', '4.2 m'], ['井径', '3.0 m'], ['井底高程', '2.00 m'], ['材质', '预制混凝土']],
    desc: '输水干管分流节点检查井。'
  },
  {
    id: 'management', name: '管理站 · 配电房', code: 'MS-01', category: 'building', layer: 'structures',
    position: [-76, 6.25, 76], size: [20, 8, 13], status: '正常',
    params: [['建筑面积', '260 m²'], ['供电方式', '双回路 10 kV'], ['值班制度', '24 h 值守'], ['主要功能', '配电 / 中控 / 检修']],
    desc: '枢纽运行管理、配电与设备检修用房。'
  }
];
