/**
 * 站点与品牌配置 —— 二创时最先修改的文件。
 * 此处只放展示文案与导航开关，不放业务数据或渲染参数。
 */
export const SITE_CONFIG = {
  name: '水工数字孪生套件',
  cnName: '水工数字孪生套件',
  brandLogo: 'H',
  title: '泵站 · 闸室 · 管网三维可视化',
  enName: '开源可复用 · 泵站闸室管网三维演示',
  version: 'v0.1.0',
  disclaimer: '纯前端静态演示 · 全部数据为模拟值 · 不接入业务系统',
  repoBase: './'
};

/**
 * 顶部导航注册表。
 * enabled: true 的页面才会开放；其余作为后续迭代占位，点击时给出提示。
 */
export const NAV_ITEMS = [
  { id: 'home', label: '平台首页', enabled: false },
  { id: 'iot', label: '物联感知', enabled: false },
  { id: 'supply', label: '供水调度与配水', enabled: false },
  { id: 'resource', label: '水资源监测与调度', enabled: false },
  { id: 'operation', label: '水工程运行调度', enabled: true },
  { id: 'dispatch', label: '工程调度', enabled: false },
  { id: 'culture', label: '水文化宣传', enabled: false },
  { id: 'maintenance', label: '运维管理', enabled: false }
];

export const DEFAULT_NAV_ID = 'operation';
