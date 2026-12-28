/**
 * 示例场景数据出口（可整体替换为外部项目自己的工况与资产数据）。
 * 纯数据 / 纯函数，不依赖 Three.js 或 Vue。
 */
import { FACILITIES } from './facilities.data.js';
import { PIPELINES } from './pipelines.data.js';
import { FLOAT_LABELS } from './site.data.js';
import { buildEntityIndex, validateDomainData } from './schemas.js';
import { LAYER_DEFINITIONS, VIEW_PRESETS, DEFAULT_VIEW_ID } from '../config/visual.config.js';
import { CONDITIONS, DEFAULT_CONDITION_ID } from './conditions.data.js';

export { FACILITIES } from './facilities.data.js';
export { PIPELINES } from './pipelines.data.js';
export { FLOAT_LABELS, SITE_TOPOLOGY } from './site.data.js';
export {
  CONDITIONS, DEFAULT_CONDITION_ID, createSimulationState,
  RAIN_PRESETS, WEATHER_PERIODS, rainRateFromIntensity, weatherLabelFromRate, createRainfallSeries
} from './conditions.data.js';
export {
  validateFacility, validatePipeline, validateDomainData, buildEntityIndex, lookupEntity,
  isEntityOn, resolvePipelineFlow, getDependentPipelines, validateNetworkConnectivity
} from './schemas.js';

export const ENTITY_INDEX = buildEntityIndex(FACILITIES, PIPELINES, FLOAT_LABELS);

/** 打包为 HydroTwinViewer 的 scenario prop 结构 */
export function createDemoScenario() {
  return {
    facilities: FACILITIES,
    pipelines: PIPELINES,
    conditions: CONDITIONS,
    labels: FLOAT_LABELS,
    layers: LAYER_DEFINITIONS,
    views: VIEW_PRESETS,
    defaultConditionId: DEFAULT_CONDITION_ID,
    defaultViewId: DEFAULT_VIEW_ID
  };
}

/** 启动期数据自检：二创时配置写错可在控制台第一时间定位 */
export function assertDomainData() {
  const errors = validateDomainData(FACILITIES, PIPELINES, FLOAT_LABELS);
  if (errors.length && import.meta.env?.DEV) {
    console.warn(`示例数据校验未通过：\n- ${errors.join('\n- ')}`);
  }
  return errors;
}
