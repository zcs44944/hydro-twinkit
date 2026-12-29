/**
 * 示例水工设施单体数据（领域层，零渲染依赖）。
 *
 * @typedef {Object} Facility
 * @property {string} id            唯一标识，与三维构件 userData.facilityId 对应
 * @property {string} name          设施名称
 * @property {string} code          设施编号
 * @property {string} category      构件类别（见 schemas.js VALID_CATEGORIES）
 * @property {string} layer         所属图层 id
 * @property {number[]} position    [x, y, z] 参考坐标（米）
 * @property {number[]} size        [w, h, d] 参考尺寸（米）
 * @property {string} status        静态状态描述
 * @property {Array<[string,string]>} params 参数表
 * @property {string} desc          工艺说明
 * @property {boolean} [switchable] 是否支持独立启停 / 开合
 * @property {string} [switchLabel] 开关按钮文案
 * @property {string} [viewId]      定位视角 id（见 config/visual.config.js VIEW_PRESETS）
 * @property {string} [modelUrl]    可选：外部 glb/glTF 模型路径
 * @property {number} [modelScale]  可选：外部模型缩放系数
 */

const sluiceBayParams = (i) => [
  ['孔号', `${i}# 孔`],
  ['单孔净宽', '6.5 m'],
  ['闸门形式', '平面钢闸门'],
  ['门叶尺寸', '6.6 × 6.2 m'],
  ['单孔设计泄量', '40.2 m³/s'],
  ['启闭机', 'QPQ-2×160 kN']
];

/** @type {Facility[]} */
export const FACILITIES = [
  // ── 主泵站与机组 ────────────────────────────────────────────
  {
    id: 'pump-house', name: '主泵站厂房', code: 'PS-01', category: 'pump', layer: 'structures',
    position: [-38, 6.25, 12], size: [23, 14, 15], status: '运行正常', viewId: 'pump',
    params: [
      ['装机容量', '3 × 1.83 MW'], ['设计流量', '62.0 m³/s'],
      ['设计扬程', '3.62 m'], ['机组形式', '立式轴流泵'], ['建成年份', '2018 年']
    ],
    desc: '厂房内设 3 台立式轴流泵机组，承担枢纽灌溉供水及排涝任务，配备屋顶检修行车。'
  },
  {
    id: 'pump-unit-1', name: '1# 水泵机组', code: 'PU-01', category: 'pumpUnit', layer: 'structures',
    position: [-44, 6.25, 12], size: [3.4, 4.5, 3.4], status: '运行', switchable: true,
    switchLabel: '机组启停', viewId: 'pump',
    params: [['额定功率', '1.83 MW'], ['额定流量', '20.7 m³/s'], ['转速', '245 r/min'], ['运行电流', '218 A']],
    desc: '1# 机组为主用机组，转子启停与工况联动，也可单独点击停机。'
  },
  {
    id: 'pump-unit-2', name: '2# 水泵机组', code: 'PU-02', category: 'pumpUnit', layer: 'structures',
    position: [-38, 6.25, 12], size: [3.4, 4.5, 3.4], status: '运行', switchable: true,
    switchLabel: '机组启停', viewId: 'pump',
    params: [['额定功率', '1.83 MW'], ['额定流量', '20.7 m³/s'], ['转速', '245 r/min'], ['运行电流', '214 A']],
    desc: '2# 机组为主用机组，与 1# 机组互为备用。'
  },
  {
    id: 'pump-unit-3', name: '3# 水泵机组', code: 'PU-03', category: 'pumpUnit', layer: 'structures',
    position: [-32, 6.25, 12], size: [3.4, 4.5, 3.4], status: '备用', switchable: true,
    switchLabel: '机组启停', viewId: 'pump',
    params: [['额定功率', '1.83 MW'], ['额定流量', '20.7 m³/s'], ['转速', '0 r/min'], ['运行电流', '0 A']],
    desc: '3# 机组为备用机组，泄洪工况或手动开启后投入运行。'
  },
  ...[-44, -38, -32].map((x, idx) => ({
    id: `pump-outlet-${idx + 1}`,
    name: `${idx + 1}# 泵站出水口`,
    code: `PO-0${idx + 1}`,
    category: 'outlet',
    layer: 'structures',
    position: [x, 6.25, 21],
    size: [2.6, 3.2, 4.0],
    status: '开启',
    switchable: true,
    switchLabel: '出水口开合',
    viewId: 'pump',
    params: [
      ['公称直径', 'DN800'], ['配套机组', `${idx + 1}# 立式轴流泵`],
      ['阀门形式', '液控蝶阀 + 拍门'], ['设计流量', '20.7 m³/s'],
      ['出口压力', '0.38 MPa'], ['流量计', '电磁流量计 DN800']
    ],
    desc: `连接 ${idx + 1}# 机组与出水汇流管的独立出水口，可单独开合并联动对应管段水流。`
  })),
  {
    id: 'forebay', name: '泵站进水前池', code: 'FB-01', category: 'basin', layer: 'structures',
    position: [-38, 6.25, 26], size: [24, 4, 12], status: '通水', viewId: 'pump',
    params: [['前池面积', '288 m²'], ['池底高程', '2.20 m'], ['设计流速', '0.85 m/s'], ['衬砌', 'C30 钢筋混凝土']],
    desc: '两条进水渠汇入前池后均匀分配至三台水泵，设导流墩防漩涡。'
  },

  // ── 进水渠与渠首设施 ────────────────────────────────────────
  {
    id: 'intake-1', name: '1# 进水渠', code: 'IC-01', category: 'channel', layer: 'structures',
    position: [-50, 6.25, 0], size: [10, 4, 84], status: '通水', viewId: 'pump',
    params: [['渠道长度', '84 m'], ['净宽', '9.2 m'], ['设计流速', '1.35 m/s'], ['衬砌形式', 'C30 钢筋混凝土']],
    desc: '1# 引水渠连接上游库区与泵站前池，渠首设独立检修闸门与拦污栅。'
  },
  {
    id: 'intake-2', name: '2# 进水渠', code: 'IC-02', category: 'channel', layer: 'structures',
    position: [-30, 6.25, 0], size: [10, 4, 84], status: '通水', viewId: 'pump',
    params: [['渠道长度', '84 m'], ['净宽', '9.2 m'], ['设计流速', '1.35 m/s'], ['衬砌形式', 'C30 钢筋混凝土']],
    desc: '2# 引水渠与 1# 进水渠并联运行，提高取水可靠性。'
  },
  ...[-50, -30].map((x, idx) => ({
    id: `intake-gate-${idx + 1}`,
    name: `${idx + 1}# 渠首检修闸门`,
    code: `IG-0${idx + 1}`,
    category: 'intakeGate',
    layer: 'structures',
    position: [x, 6.25, -40],
    size: [10, 3.4, 0.8],
    status: '开启',
    switchable: true,
    switchLabel: '闸门开合',
    viewId: 'pump',
    params: [
      ['孔口净宽', '9.2 m'], ['门叶高度', '3.4 m'],
      ['闸门形式', '平面滑动钢闸门'], ['启闭机', 'QPQ-2×100 kN'],
      ['检修条件', '静水启闭']
    ],
    desc: `${idx + 1}# 进水渠渠首控制门，关闭后该渠停止进水并隔离上游库水。`
  })),
  ...[-50, -30].map((x, idx) => ({
    id: `trash-rack-${idx + 1}`,
    name: `${idx + 1}# 拦污栅`,
    code: `TR-0${idx + 1}`,
    category: 'rack',
    layer: 'structures',
    position: [x, 6.25, -43],
    size: [9.2, 3.0, 0.2],
    status: '正常',
    viewId: 'pump',
    params: [['栅条间距', '80 mm'], ['栅条材质', 'Q235B 扁钢'], ['清污方式', '回转式清污机'], ['过栅流速', '≤ 1.0 m/s']],
    desc: '拦截上游漂浮物，保护水泵叶轮与流道安全。'
  })),

  // ── 十孔泄水闸（每孔独立可点、独立开合） ─────────────────────
  ...Array.from({ length: 10 }, (_, i) => ({
    id: `sluice-bay-${i + 1}`,
    name: `${i + 1}# 泄水闸孔`,
    code: `SB-${String(i + 1).padStart(2, '0')}`,
    category: 'sluiceBay',
    layer: 'structures',
    position: [-6 + 8.2 * i + 4.1, 6.25, 0.6],
    size: [6.65, 6.2, 0.65],
    status: '部分开启',
    switchable: true,
    switchLabel: '闸孔开合',
    viewId: 'sluice',
    params: sluiceBayParams(i + 1)
  })),
  {
    id: 'sluice-gate', name: '十孔泄水闸室', code: 'SG-01', category: 'gate', layer: 'structures',
    position: [36, 6.25, 0], size: [82, 11.6, 18], status: '部分开启', viewId: 'sluice',
    params: [
      ['闸门孔数', '10 孔'], ['单孔净宽', '6.5 m'], ['闸门形式', '平面钢闸门'],
      ['设计泄量', '402 m³/s'], ['启闭机', 'QPQ-2×160 kN'], ['闸顶高程', '9.25 m']
    ],
    desc: '十孔节制闸承担上游水位调控与泄洪任务；点击任意闸孔可单独开合。'
  },
  {
    id: 'hoist-room', name: '启闭机房与交通桥', code: 'HR-01', category: 'building', layer: 'structures',
    position: [35, 6.25, -4], size: [82, 3.6, 6], status: '正常', viewId: 'sluice',
    params: [['结构形式', '排架式启闭机房'], ['桥面宽', '6.0 m'], ['设计荷载', '公路-Ⅱ级'], ['启闭机台数', '10 台']],
    desc: '闸顶启闭机排架与交通桥，布置十台固定卷扬式启闭机及检修电源。'
  },
  {
    id: 'stilling-basin', name: '下游消力池', code: 'SB-00', category: 'basin', layer: 'structures',
    position: [36, 6.25, 11], size: [82, 2.4, 18], status: '正常', viewId: 'sluice',
    params: [['池长', '18 m'], ['池深', '1.6 m'], ['消能形式', '底流消能'], ['消力墩', '14 座']],
    desc: '通过消力墩与尾坎消减下泄水流动能，减轻下游河床冲刷。'
  },

  // ── 管网阀门与检查井 ────────────────────────────────────────
  {
    id: 'valve-a', name: '1# 检修阀', code: 'VL-01', category: 'valve', layer: 'pipes',
    position: [-50, 7.6, 42], size: [2.2, 2.2, 2.2], status: '开启', switchable: true,
    switchLabel: '阀门开合', viewId: 'pipes',
    params: [['公称直径', 'DN1000'], ['阀门形式', '电动蝶阀'], ['设计压力', '0.6 MPa'], ['启闭方式', '电动 / 手动']],
    desc: '输水干管分段检修控制阀，关闭后隔离下游管段。'
  },
  {
    id: 'valve-b', name: '2# 检修阀', code: 'VL-02', category: 'valve', layer: 'pipes',
    position: [-46, 7.6, 26], size: [2.0, 2.0, 2.0], status: '开启', switchable: true,
    switchLabel: '阀门开合', viewId: 'pipes',
    params: [['公称直径', 'DN800'], ['阀门形式', '电动蝶阀'], ['设计压力', '0.6 MPa'], ['启闭方式', '电动']],
    desc: '并联管路检修控制阀。'
  },
  {
    id: 'valve-c', name: '3# 排水控制阀', code: 'VL-03', category: 'valve', layer: 'pipes',
    position: [-46, 7.6, 40], size: [2.2, 2.2, 2.2], status: '开启', switchable: true,
    switchLabel: '阀门开合', viewId: 'pipes',
    params: [['公称直径', 'DN1200'], ['阀门形式', '液控蝶阀'], ['设计压力', '0.4 MPa'], ['启闭方式', '液动']],
    desc: '排水总管分段隔离阀，暴雨排涝工况全开。'
  },
  {
    id: 'valve-d', name: '4# 溢流控制阀', code: 'VL-04', category: 'valve', layer: 'pipes',
    position: [-74, 7.6, 30], size: [1.8, 1.8, 1.8], status: '开启', switchable: true,
    switchLabel: '阀门开合', viewId: 'pipes',
    params: [['公称直径', 'DN600'], ['阀门形式', '电动闸阀'], ['设计压力', '0.25 MPa'], ['启闭方式', '电动']],
    desc: '溢流旁通管控制阀，超标准来水时启用。'
  },
  {
    id: 'well-1', name: '1# 检查井', code: 'MH-01', category: 'well', layer: 'pipes',
    position: [-62, 6.25, 30], size: [3.2, 1.5, 3.2], status: '正常', viewId: 'pipes',
    params: [['井深', '4.5 m'], ['井径', '3.0 m'], ['井底高程', '1.70 m'], ['材质', '预制混凝土']],
    desc: '排水管网转角检查井，便于巡检与清淤。'
  },
  {
    id: 'well-2', name: '2# 检查井', code: 'MH-02', category: 'well', layer: 'pipes',
    position: [-58, 6.25, 58], size: [3.2, 1.5, 3.2], status: '正常', viewId: 'pipes',
    params: [['井深', '4.2 m'], ['井径', '3.0 m'], ['井底高程', '2.00 m'], ['材质', '预制混凝土']],
    desc: '输水干管分流节点检查井。'
  },
  {
    id: 'well-3', name: '3# 流量计井', code: 'MH-03', category: 'well', layer: 'pipes',
    position: [-38, 6.25, 34], size: [3.0, 1.5, 3.0], status: '正常', viewId: 'pipes',
    params: [['井深', '3.8 m'], ['井径', '2.8 m'], ['仪表', 'DN1000 电磁流量计'], ['材质', '预制混凝土']],
    desc: '内置输水干管电磁流量计与压力变送器。'
  },

  // ── 管理站、配电与感知设备 ──────────────────────────────────
  {
    id: 'management', name: '管理站 · 配电房', code: 'MS-01', category: 'building', layer: 'structures',
    position: [-76, 6.25, 76], size: [20, 8, 13], status: '正常', viewId: 'overview',
    params: [['建筑面积', '260 m²'], ['供电方式', '双回路 10 kV'], ['值班制度', '24 h 值守'], ['主要功能', '配电 / 中控 / 检修']],
    desc: '枢纽运行管理、配电与设备检修用房。'
  },
  {
    id: 'control-room', name: '中控值班室', code: 'CR-01', category: 'building', layer: 'structures',
    position: [-76, 6.25, 66], size: [14, 5, 8], status: '正常', viewId: 'overview',
    params: [['面积', '112 m²'], ['监控系统', 'SCADA 演示界面'], ['值班', '24 h'], ['UPS', '30 kVA']],
    desc: '集中监视水位、流量、机组与闸门运行状态（演示数据）。'
  },
  ...[-82, -70].map((x, idx) => ({
    id: `transformer-${idx + 1}`,
    name: `${idx + 1}# 主变压器`,
    code: `TM-0${idx + 1}`,
    category: 'equipment',
    layer: 'structures',
    position: [x, 6.25, 87],
    size: [2.4, 3.2, 2.0],
    status: '带电',
    viewId: 'overview',
    params: [['额定容量', '1250 kVA'], ['电压等级', '10 / 0.4 kV'], ['冷却方式', '油浸自冷'], ['投运年份', '2018 年']],
    desc: '为泵站机组与闸控系统提供双回路电源。'
  })),
  {
    id: 'sensor-level-up', name: '上游水位计', code: 'LS-01', category: 'sensor', layer: 'structures',
    position: [-6, 6.5, -24], size: [0.8, 3.0, 0.8], status: '在线', viewId: 'overview',
    params: [['测量原理', '雷达水位计'], ['量程', '0 ~ 15 m'], ['精度', '±3 mm'], ['采样周期', '1 s（模拟）']],
    desc: '实时反映上游库区水位，参与泄洪预警联动（演示模拟）。'
  },
  {
    id: 'sensor-flow-main', name: '输水干管流量计', code: 'FM-01', category: 'sensor', layer: 'pipes',
    position: [-38, 7.6, 34], size: [1.4, 1.4, 1.4], status: '在线', viewId: 'pipes',
    params: [['测量原理', '电磁流量计'], ['口径', 'DN1000'], ['量程', '0 ~ 8 m³/s'], ['精度', '±0.5%']],
    desc: '监测输水干管瞬时流量，数值随工况与管段开关联动（模拟）。'
  },

  // ── 上游拦河大坝（库区与渠首之间形成约 3.4 m 常态跌水） ──────
  {
    id: 'dam-main', name: '拦河重力拱坝', code: 'DM-01', category: 'dam', layer: 'dam',
    position: [-71, 17.2, -112], size: [194, 23.7, 15], status: '正常运行', viewId: 'dam',
    params: [
      ['坝型', '混凝土重力拱坝'], ['坝顶高程', '17.20 m'], ['最大坝高', '23.70 m'],
      ['坝顶长度', '194 m'], ['坝顶宽度', '6.5 m'], ['泄洪方式', '5 孔表孔 + 2 底孔'],
      ['正常蓄水位', '9.00 m'], ['设计洪水位', '12.60 m']
    ],
    desc: '坝体拦截上游来水形成调节库区，与下游渠首形成明显水头差；坝面设有水位标尺与廊道排水孔。'
  },
  ...[-82, -72, -62, -52, -42].map((x, idx) => ({
    id: `dam-bay-${idx + 1}`,
    name: `${idx + 1}# 坝顶溢流表孔`,
    code: `DB-0${idx + 1}`,
    category: 'damBay',
    layer: 'dam',
    position: [x, 11.8, -112],
    size: [10, 5.4, 14],
    status: '闸门启闭',
    switchable: true,
    switchLabel: '弧形闸门启闭',
    viewId: 'dam',
    params: [
      ['孔号', `${idx + 1}# 溢流表孔`], ['单孔净宽', '10.0 m'], ['堰顶高程', '11.80 m'],
      ['闸门形式', '弧形钢闸门'], ['启闭机', 'QPQ-2×400 kN'], ['单孔泄量', '96 m³/s']
    ],
    desc: '弧形闸门可逐孔启闭；库水位超过堰顶或开闸时，水流沿坝面台阶跌入坝趾消力池。'
  })),
  ...[-112, -12].map((x, idx) => ({
    id: `dam-outlet-${idx + 1}`,
    name: `${idx + 1}# 坝身底孔`,
    code: `DO-0${idx + 1}`,
    category: 'damOutlet',
    layer: 'dam',
    position: [x, 0.5, -112],
    size: [3.2, 3.2, 15],
    status: '可启闭',
    switchable: true,
    switchLabel: '底孔闸门启闭',
    viewId: 'dam',
    params: [
      ['孔口尺寸', '3.0 × 3.0 m'], ['孔底高程', '-1.0 m'], ['闸门形式', '平板事故闸门'],
      ['最大泄量', '58 m³/s'], ['功能', '排沙 / 放空 / 应急泄流']
    ],
    desc: '坝身底孔承担排沙、库区放空与应急泄流任务，水流经挑流鼻坎射入下游消力池。'
  }))
];
