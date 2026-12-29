import { SITE_TOPOLOGY } from '../../domain/site.data.js';

/**
 * 空间分区与地形高程函数（纯数学，无渲染依赖）。
 * JS 高程函数与 GLSL 三级水面裁切函数由同一份 SITE_TOPOLOGY 生成，确保水陆边界严丝合缝。
 */

const { levels, shorelines, headriver, dam } = SITE_TOPOLOGY;

export const UP_LEVEL = levels.upstream;
export const DOWN_LEVEL = levels.downstream;
export const RES_LEVEL = levels.reservoir;
export const APRON_Y = levels.apron;
export const DAM_CONFIG = dam;

export const smoothstep = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

export const lerp = (a, b, t) => a + (b - a) * t;

const glslFloat = (v) => (Number.isInteger(v) ? `${v}.0` : `${v}`);
const shoreGLSL = (s) => `${glslFloat(s.base)} + ${glslFloat(s.slope)} * z + sin(z * ${glslFloat(s.freq)}) * ${glslFloat(s.amp)}`;

/** 库区右岸线 */
export function reservoirRightX(z) {
  const s = shorelines.reservoirRight;
  return s.base + s.slope * z + Math.sin(z * s.freq) * s.amp;
}

/** 坝下游主河道左岸线 */
export function headLeftX(z) {
  return headriver.leftBase + headriver.leftSlope * (z + 60);
}

/** 坝下游主河道右岸线 */
export function headRightX(z) {
  return headriver.rightBase + headriver.rightSlope * (z + 60);
}

/** 下游河槽左岸线 */
export function downstreamLeftX(z) {
  const s = shorelines.downstreamLeft;
  return s.base + s.slope * z;
}

/** 下游河槽右岸线 */
export function downstreamRightX(z) {
  const s = shorelines.downstreamRight;
  return s.base + s.slope * z + Math.sin(z * s.freq) * s.amp;
}

/** 大坝坝轴 z（三峡式直线重力坝） */
export function damAxisZ() {
  return dam.z;
}

/** 地形高程（确定性函数，单位：米） */
export function terrainHeight(x, z) {
  const n =
    Math.sin(x * 0.045) * Math.cos(z * 0.05) * 0.85 +
    Math.sin(x * 0.11 + z * 0.07) * 0.32 +
    Math.cos(x * 0.023 - z * 0.031) * 0.5 +
    Math.sin(x * 0.19 - z * 0.13) * 0.14;

  let h = 6.4 + n;
  // 背景山脊：东北、西侧与南侧抬升，形成 30~40 m 真实高差
  h += smoothstep(40, 170, x) * smoothstep(-10, -150, z) * 24.0;
  h += smoothstep(-110, -240, x) * 17.0;
  h += smoothstep(115, 230, z) * 6.0;

  // 大坝左右坝肩隆起，使重力坝两端嵌入山体
  const damShoulder = Math.exp(-(((z - dam.z) / 42) ** 2));
  h += damShoulder * smoothstep(-88, -140, x) * 14.0;
  h += damShoulder * smoothstep(78, 128, x) * 15.0;

  const { platform, channels, forebay, intakeMouth } = SITE_TOPOLOGY;

  // 库区（大坝上游）：河床深切至库底，两岸为峡谷山坡
  if (z < dam.z + 4 && x < reservoirRightX(z) + 10) {
    const depth =
      smoothstep(dam.z + 4, dam.z - 18, z) *
      smoothstep(reservoirRightX(z) + 10, reservoirRightX(z) - 14, x) *
      smoothstep(-460, -420, x);
    h = lerp(h, dam.reservoirBed, depth);
  }

  // 坝下游连续主河槽：穿过渠首直抵十孔节制闸，保证泄流与取水同河连贯
  if (z > dam.z - 4 && z < 4) {
    const dl = x - headLeftX(z);
    const dr = headRightX(z) - x;
    const d = Math.min(dl, dr);
    const along = smoothstep(dam.z - 4, dam.z + 12, z) * smoothstep(4, -6, z);
    if (d > 0) {
      h = lerp(h, headriver.bed, along * smoothstep(0, 11, d));
    }
    // 主河道两岸堤坡过渡到场地高程
    const bank = along * smoothstep(-2, -12, d) * smoothstep(-24, -16, d);
    h = lerp(h, Math.min(h, 8.2), bank * 0.65);
  }

  // 下游深切河槽（比渠首再低约 3.6 m，形成两级跌水）与漫滩阶地
  if (z > 2) {
    const dl = x - downstreamLeftX(z);
    const dr = downstreamRightX(z) - x;
    const d = Math.min(dl, dr);
    const along = smoothstep(2, 12, z);
    if (d > 0) {
      h = lerp(h, -6.4, along * smoothstep(0, 12, d));
    }
    const terrace = along * smoothstep(-8, -14, d) * smoothstep(-30, -23, d);
    h = lerp(h, Math.min(h, 2.25), terrace * 0.92);
    const upperBench = along * smoothstep(-30, -36, d) * smoothstep(-54, -46, d);
    h = lerp(h, Math.min(h, 5.6), upperBench * 0.72);
  }

  // 闸室与消力池河槽开挖至底板以下，避免地形穿入闸孔、遮挡泄流水舌
  const gateX = smoothstep(-12, -4, x) * (1 - smoothstep(80, 92, x));
  const gateZ = smoothstep(-12, -6, z) * (1 - smoothstep(20, 30, z));
  h = lerp(h, -6.4, gateX * gateZ);

  // 左岸站区平台：最后抬平，确保厂房/管理站/管网全部落于 13.50 m 实地上；
  // 西、北、南三侧为宽缓边坡，东缘临河由防洪墙垂直挡水。
  const platX = smoothstep(platform.outerX[0] - 34, platform.innerX[0] - 6, x) *
                (1 - smoothstep(platform.innerX[1], platform.outerX[1] + 3.5, x));
  const platZ = smoothstep(platform.outerZ[0] - 32, platform.innerZ[0] - 4, z) *
                (1 - smoothstep(platform.innerZ[1], platform.outerZ[1] + 28, z));
  h = lerp(h, APRON_Y, platX * platZ);

  // 仅在平台内开挖引水渠、引水喇叭口与前池，堤顶与厂区地坪齐平
  const cx = x < -40 ? channels.centers[0] : x < -22 ? channels.centers[1] : 999;
  if (z > channels.zRange[0] - 2 && z < channels.zRange[1] + 2 && Math.abs(x - cx) < channels.halfWidth) {
    const m = smoothstep(channels.halfWidth, channels.halfWidth - 1.6, Math.abs(x - cx)) *
              smoothstep(channels.zRange[0] - 2, channels.zRange[0] + 2, z) *
              smoothstep(channels.zRange[1] + 2, channels.zRange[1] - 2, z);
    h = lerp(h, channels.bottom, m);
  }
  if (x > intakeMouth.xRange[0] - 2 && x < intakeMouth.xRange[1] + 2 &&
      z > intakeMouth.zRange[0] - 2 && z < intakeMouth.zRange[1] + 2) {
    const m = smoothstep(intakeMouth.xRange[0] - 2, intakeMouth.xRange[0] + 2, x) *
              (1 - smoothstep(intakeMouth.xRange[1] - 2, intakeMouth.xRange[1] + 2, x)) *
              smoothstep(intakeMouth.zRange[0] - 2, intakeMouth.zRange[0] + 2, z) *
              (1 - smoothstep(intakeMouth.zRange[1] - 2, intakeMouth.zRange[1] + 2, z));
    h = lerp(h, channels.bottom, m);
  }
  if (x > forebay.xRange[0] && x < forebay.xRange[1] &&
      z > forebay.zRange[0] && z < forebay.zRange[1]) {
    const m = smoothstep(forebay.xRange[0], forebay.xRange[0] + 1.6, x) *
              (1 - smoothstep(forebay.xRange[1] - 1.6, forebay.xRange[1], x)) *
              smoothstep(forebay.zRange[0], forebay.zRange[0] + 1.2, z) *
              (1 - smoothstep(forebay.zRange[1] - 1.2, forebay.zRange[1], z));
    h = lerp(h, forebay.bottom, m);
  }

  return h;
}

/** 与 terrainHeight 一致的水面裁切 GLSL 片段（由 SITE_TOPOLOGY 生成） */
export const ZONE_GLSL = /* glsl */ `
  float reservoirRightX(float z) { return ${shoreGLSL(shorelines.reservoirRight)}; }
  float headLeftX(float z) { return ${glslFloat(headriver.leftBase)} + ${glslFloat(headriver.leftSlope)} * (z + 60.0); }
  float headRightX(float z) { return ${glslFloat(headriver.rightBase)} + ${glslFloat(headriver.rightSlope)} * (z + 60.0); }
  float downstreamLeftX(float z) { return ${shoreGLSL(shorelines.downstreamLeft)}; }
  float downstreamRightX(float z) { return ${shoreGLSL(shorelines.downstreamRight)}; }

  // 返回 >0 表示在水域内，值越大离岸越远
  // zone 0 = 坝下游渠首主河道 + 引水喇叭口，zone 1 = 下游河道，zone 2 = 坝上游库区
  float zoneMask(int zone, vec2 p) {
    float x = p.x, z = p.y;
    if (zone == 0) {
      float a = smoothstep(-2.0, -13.0, z);
      float d = smoothstep(${glslFloat(dam.z - 2)}, ${glslFloat(dam.z + 2)}, z);
      float l = smoothstep(headLeftX(z) - 2.0, headLeftX(z) + 12.0, x);
      float r = smoothstep(headRightX(z) + 2.0, headRightX(z) - 12.0, x);
      float river = min(min(a, d), min(l, r));
      float mouth = smoothstep(-50.0, -46.0, z) * smoothstep(-34.0, -38.0, z)
                  * smoothstep(-58.0, -54.0, x) * smoothstep(-17.0, -21.0, x);
      return max(river, mouth * 0.95);
    }
    if (zone == 1) {
      float a = smoothstep(2.0, 12.0, z);
      float b = smoothstep(0.0, 14.0, x - downstreamLeftX(z));
      float c = smoothstep(0.0, 14.0, downstreamRightX(z) - x);
      return min(a, min(b, c));
    }
    if (zone == 2) {
      float a = smoothstep(${glslFloat(dam.z + 2)}, ${glslFloat(dam.z - 2)}, z);
      float b = smoothstep(0.0, 14.0, reservoirRightX(z) - x);
      float c = smoothstep(-520.0, -460.0, x);
      return min(a, min(b, c));
    }
    return 1.0;
  }
`;
