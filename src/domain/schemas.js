import { PIPE_MEDIUM_STYLES, LAYER_DEFINITIONS } from '../config/visual.config.js';

const VALID_CATEGORIES = [
  'pump', 'pumpUnit', 'outlet', 'basin', 'channel', 'intakeGate', 'rack',
  'gate', 'sluiceBay', 'valve', 'well', 'building', 'equipment', 'sensor'
];
const VALID_LAYERS = new Set(LAYER_DEFINITIONS.map((l) => l.id));

/** 校验单条设施数据，返回错误信息数组（空数组表示通过） */
export function validateFacility(facility) {
  const errors = [];
  if (!facility?.id) errors.push('缺少 id');
  if (!facility?.name) errors.push('缺少 name');
  if (!VALID_CATEGORIES.includes(facility?.category)) errors.push(`category 必须是 ${VALID_CATEGORIES.join(' / ')}`);
  if (!VALID_LAYERS.has(facility?.layer)) errors.push(`layer 未注册：${facility?.layer}`);
  if (!Array.isArray(facility?.position) || facility.position.length !== 3) errors.push('position 必须为 [x,y,z]');
  if (!Array.isArray(facility?.size) || facility.size.length !== 3) errors.push('size 必须为 [w,h,d]');
  if (!Array.isArray(facility?.params)) errors.push('params 必须为 [名称, 值] 数组');
  if (facility?.modelScale !== undefined && !(facility.modelScale > 0)) errors.push('modelScale 必须大于 0');
  return errors;
}

/** 校验单条管线数据，返回错误信息数组 */
export function validatePipeline(pipeline) {
  const errors = [];
  if (!pipeline?.id) errors.push('缺少 id');
  if (!PIPE_MEDIUM_STYLES[pipeline?.type]) {
    errors.push(`type 必须在 ${Object.keys(PIPE_MEDIUM_STYLES).join(' / ')} 中`);
  }
  if (!Array.isArray(pipeline?.points) || pipeline.points.length < 2) errors.push('points 至少需要 2 个坐标点');
  if (pipeline?.points?.some((p) => !Array.isArray(p) || p.length !== 3)) errors.push('points 每一项必须为 [x,y,z]');
  if (!(pipeline?.radius > 0)) errors.push('radius 必须大于 0');
  return errors;
}

/** 校验整套领域数据，返回带实体 id 前缀的错误列表 */
export function validateDomainData(facilities, pipelines, labels = []) {
  const facilityErrors = facilities.flatMap((f) =>
    validateFacility(f).map((e) => `设施[${f.id || '?'}]: ${e}`)
  );
  const pipelineErrors = pipelines.flatMap((p) =>
    validatePipeline(p).map((e) => `管线[${p.id || '?'}]: ${e}`)
  );
  const labelErrors = labels
    .filter((l) => !VALID_LAYERS.has(l.layer))
    .map((l) => `标注[${l.id || '?'}]: layer 未注册：${l.layer}`);
  return [...facilityErrors, ...pipelineErrors, ...labelErrors];
}

/** 构建 id → 实体 索引，供详情卡、拾取、标注与显隐控制复用 */
export function buildEntityIndex(facilities, pipelines, labels = []) {
  return {
    facilities: Object.fromEntries(facilities.map((f) => [f.id, f])),
    pipelines: Object.fromEntries(pipelines.map((p) => [p.id, p])),
    labels
  };
}

/** 按 id 与类别查询实体 */
export function lookupEntity(id, kind, index) {
  return kind === 'pipeline' ? index.pipelines[id] : index.facilities[id];
}
