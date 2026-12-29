/**
 * 站点与品牌配置 —— 二创时最先修改的文件。
 * 此处只放展示文案、导航与演示导览脚本，不放业务数据或渲染参数。
 */
export const SITE_CONFIG = {
  name: '水工数字孪生套件',
  cnName: '水工数字孪生套件',
  brandLogo: 'H',
  title: '大坝 · 泵站 · 闸室 · 管网三维可视化',
  enName: '开源可复用 · 泵站闸室管网三维演示',
  version: 'v0.1.0',
  disclaimer: '纯前端静态演示 · 全部数据为模拟值 · 不接入业务系统',
  repoBase: './'
};

/**
 * 顶部导航注册表：每一项对应一段可依次播放的演示画面。
 * demo 字段指定切换的视角、工况、工具面板与导览说明。
 */
export const NAV_ITEMS = [
  {
    id: 'home', label: '平台首页', enabled: true,
    demo: {
      view: 'overview', condition: 'normal', popover: null,
      title: '枢纽总览',
      desc: '拦河重力拱坝、库区、泵站、十孔泄水闸与输水/排水/溢流管网构成完整高差场景。全部数据与动画均为前端模拟。'
    }
  },
  {
    id: 'iot', label: '物联感知', enabled: true,
    demo: {
      view: 'overview', condition: 'normal', popover: null,
      title: '感知点位',
      desc: '上游水位计、干管电磁流量计、压力变送器等监测点随工况输出模拟读数，点击任意构件可查看详细参数。'
    }
  },
  {
    id: 'supply', label: '供水调度与配水', enabled: true,
    demo: {
      view: 'pipes', condition: 'normal', popover: 'catalog',
      title: '供水与配水管网',
      desc: '透明管壁内可见湍流水芯与微气泡；点击任一管段、阀门可单独启停，相连管段按水流拓扑自动断流。'
    }
  },
  {
    id: 'resource', label: '水资源监测与调度', enabled: true,
    demo: {
      view: 'dam', condition: 'flood', popover: null,
      title: '大坝蓄泄与水位涨落',
      desc: '库区、渠首与下游三级水面形成明显高差；暴雨工况下库水位涨至 12.60 m，五孔弧形闸门逐孔泄流，坝趾水雾翻腾。'
    }
  },
  {
    id: 'operation', label: '水工程运行调度', enabled: true,
    demo: {
      view: 'sluice', condition: 'flood', popover: null,
      title: '泄洪排涝运行',
      desc: '强降雨预警工况：十孔闸门全开、三台机组投入、下游消力池翻花增强；每孔闸门均可单独开合。'
    }
  },
  {
    id: 'dispatch', label: '工程调度', enabled: true,
    demo: {
      view: 'pump', condition: 'maintenance', popover: 'layers',
      title: '检修隔离调度',
      desc: '检修关阀工况：机组停机、闸孔落底、相关管段隔离并变为琥珀色；可在图层面板单独控制构件显隐。'
    }
  },
  {
    id: 'culture', label: '水文化宣传', enabled: true,
    demo: {
      view: 'station', condition: 'normal', popover: null,
      title: '管理站与工程规模',
      desc: '管理站、配电房、双回路主变与中控值班室构成枢纽运行保障体系；点击各建筑查看设计参数。'
    }
  },
  {
    id: 'maintenance', label: '运维管理', enabled: true,
    demo: {
      view: 'pipes', condition: 'normal', popover: 'measure',
      title: '巡检与量测',
      desc: '支持距离与高程测量、图层开关与设施清单检索，便于开展巡检路径与设备状态演示。'
    }
  }
];

export const DEFAULT_NAV_ID = 'home';
