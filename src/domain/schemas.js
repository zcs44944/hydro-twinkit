import { PIPE_MEDIUM_STYLES, LAYER_DEFINITIONS } from '../config/visual.config.js';

const VALID_CATEGORIES = [
  'pump', 'pumpUnit', 'outlet', 'basin', 'channel', 'intakeGate', 'rack',
  'gate', 'sluiceBay', 'valve', 'well', 'building', 'equipment', 'sensor',
  'dam', 'damBay', 'damDeep', 'damOutlet',
  'damPowerhouse', 'damTurbine', 'damIntake', 'damLock', 'damLockGate', 'damLift', 'damCrane', 'damGauge'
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

/** 校验管网端点是否与其它管段端点或设施对齐（排查断头管段） */
export function validateNetworkConnectivity(facilities = [], pipelines = []) {
  const planDist = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
  const endpoints = pipelines.flatMap((p) => [p.points[0], p.points[p.points.length - 1]]);
  const warnings = [];
  pipelines.forEach((p) => {
    [['起点', p.points[0]], ['终点', p.points[p.points.length - 1]]].forEach(([label, pt]) => {
      const pipeHit = endpoints.some((e) => e !== pt && planDist(pt, e) <= 0.6);
      const facilityHit = facilities.some((f) => (
        Math.abs(pt[0] - f.position[0]) <= (f.size?.[0] ?? 0) / 2 + 0.6 &&
        Math.abs(pt[2] - f.position[2]) <= (f.size?.[2] ?? 0) / 2 + 0.6
      ));
      if (!pipeHit && !facilityHit) {
        warnings.push(`管线[${p.id}]: ${label} (${pt.join(', ')}) 未与任何管段端点或设施对齐`);
      }
    });
  });
  return warnings;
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
  return [
    ...facilityErrors, ...pipelineErrors, ...labelErrors,
    ...validateNetworkConnectivity(facilities, pipelines)
  ];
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

/** 读取单个构件的功能启停状态（兼容 Map 与普通对象） */
export function isEntityOn(states, id) {
  if (!states) return true;
  if (states instanceof Map) return states.get(id)?.on !== false;
  return states[id] !== false;
}

/**
 * 求解每条管线的实际过流状态（纯函数，零渲染依赖）。
 * 依据 flowGate 中声明的构件开关与上游管段状态迭代求解，支持任意顺序与多级串联。
 * @returns {Map<string, boolean>} pipelineId -> 是否过流
 */
export function resolvePipelineFlow(pipelines, entityStates, valvesOpen = true) {
  const flow = new Map(pipelines.map((p) => [p.id, false]));
  if (!valvesOpen) return flow;

  const evaluate = (pipe) => {
    const gate = pipe.flowGate;
    if (!gate) return true;
    const terms = [
      ...(gate.entities || []).map((id) => isEntityOn(entityStates, id)),
      ...(gate.pipelines || []).map((id) => flow.get(id) === true)
    ];
    if (!terms.length) return true;
    return gate.mode === 'any' ? terms.some(Boolean) : terms.every(Boolean);
  };

  for (let pass = 0; pass <= pipelines.length; pass++) {
    let changed = false;
    pipelines.forEach((pipe) => {
      const next = isEntityOn(entityStates, pipe.id) && evaluate(pipe);
      if (flow.get(pipe.id) !== next) {
        flow.set(pipe.id, next);
        changed = true;
      }
    });
    if (!changed) break;
  }
  return flow;
}

/** 查询某构件/管段开合会直接或间接影响的管段 id 列表 */
export function getDependentPipelines(entityId, pipelines, includeIndirect = true) {
  let ids = new Set(
    pipelines
      .filter((p) => p.id === entityId || p.flowGate?.entities?.includes(entityId))
      .map((p) => p.id)
  );
  if (!includeIndirect) return [...ids];
  for (let pass = 0; pass < pipelines.length; pass++) {
    const next = new Set(ids);
    pipelines.forEach((p) => {
      if (p.flowGate?.pipelines?.some((up) => ids.has(up))) next.add(p.id);
    });
    if (next.size === ids.size) break;
    ids = next;
  }
  return [...ids];
}
