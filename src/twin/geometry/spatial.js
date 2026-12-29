import { SITE_TOPOLOGY } from '../../domain/site.data.js';

/**
 * 空间分区与地形高程函数（纯数学，无渲染依赖）。
 * JS 高程函数与 GLSL 水面裁切函数由同一份 SITE_TOPOLOGY 生成，确保水陆边界严丝合缝。
 */

const { levels, shorelines, dam } = SITE_TOPOLOGY;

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

/** 上游右岸线：z 越靠北（负），岸线越向西 */
export function upstreamShoreX(z) {
  const s = shorelines.upstreamRight;
  return s.base + s.slope * z + Math.sin(z * s.freq) * s.amp;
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

/** 大坝上游坝轴弧线 z（拱坝向上游微拱，用于坝体建模） */
export function damAxisZ(x) {
  const [x0, x1] = dam.xRange;
  const u = (x - x0) / (x1 - x0);
  return dam.z - Math.sin(Math.max(0, Math.min(1, u)) * Math.PI) * dam.arch;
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
  h += smoothstep(28, 160, x) * smoothstep(-10, -140, z) * 24.0;
  h += smoothstep(-100, -230, x) * 17.0;
  h += smoothstep(105, 220, z) * 6.0;

  // 大坝左右坝肩隆起，使坝端嵌入山体
  const damShoulder = Math.exp(-(((z - dam.z) / 40) ** 2));
  h += damShoulder * smoothstep(-118, -168, x) * 14.0;
  h += damShoulder * smoothstep(-4, 34, x) * 13.0;

  const { platform, channels, forebay } = SITE_TOPOLOGY;
  const platX = smoothstep(platform.outerX[0], platform.innerX[0], x) *
                (1 - smoothstep(platform.innerX[1], platform.outerX[1], x));
  const platZ = smoothstep(platform.outerZ[0], platform.innerZ[0], z) *
                (1 - smoothstep(platform.innerZ[1], platform.outerZ[1], z));
  h = lerp(h, APRON_Y, platX * platZ);

  // 上游库区（坝上游）：河床深切至库底，两岸形成陡峭峡谷
  if (z < dam.z + 6 && x < upstreamShoreX(z) + 8) {
    const depth =
      smoothstep(dam.z + 6, dam.z - 18, z) *
      smoothstep(upstreamShoreX(z) + 8, upstreamShoreX(z) - 14, x) *
      smoothstep(-520, -460, x);
    h = lerp(h, dam.reservoirBed, depth);
  }

  // 渠首引水段（坝下游至泄水闸前）：较库区低 3.4 m 的引水河槽
  if (z < -2 && x < upstreamShoreX(z)) {
    const depth =
      smoothstep(0, 11, -2 - z) *
      smoothstep(0, 14, upstreamShoreX(z) - x) *
      smoothstep(-520, -460, x) *
      smoothstep(dam.z - 6, dam.z + 10, z);
    h = lerp(h, -3.2, depth);
  }

  // 下游深切河槽（比渠首再低约 3.6 m，两级跌水形成显著高差）
  if (z > 2) {
    const dl = x - downstreamLeftX(z);
    const dr = downstreamRightX(z) - x;
    const d = Math.min(dl, dr);
    const along = smoothstep(2, 12, z);
    if (d > 0) {
      const depth = along * smoothstep(0, 12, d);
      h = lerp(h, -6.4, depth);
    }
    // 河岸外侧两级阶地：洪水漫滩与巡河通道，水位涨落肉眼可见
    const terrace = along * smoothstep(-8, -14, d) * smoothstep(-30, -23, d);
    h = lerp(h, Math.min(h, 2.25), terrace * 0.92);
    const upperBench = along * smoothstep(-30, -36, d) * smoothstep(-54, -46, d);
    h = lerp(h, Math.min(h, 5.6), upperBench * 0.72);
  }

  const cx = x < -40 ? channels.centers[0] : x < -22 ? channels.centers[1] : 999;
  if (z > channels.zRange[0] && z < channels.zRange[1] && Math.abs(x - cx) < channels.halfWidth) {
    const m = smoothstep(channels.halfWidth, channels.halfWidth - 1.6, Math.abs(x - cx)) *
              smoothstep(channels.zRange[0], channels.zRange[0] + 3, z) *
              smoothstep(channels.zRange[1], channels.zRange[1] - 3, z);
    h = lerp(h, channels.bottom, m);
  }
  if (x > forebay.xRange[0] && x < forebay.xRange[1] &&
      z > forebay.zRange[0] && z < forebay.zRange[1]) {
    const m = smoothstep(forebay.xRange[0], forebay.xRange[0] + 3, x) *
              smoothstep(forebay.xRange[1], forebay.xRange[1] - 3, x) *
              smoothstep(forebay.zRange[0], forebay.zRange[0] + 3, z) *
              smoothstep(forebay.zRange[1], forebay.zRange[1] - 3, z);
    h = lerp(h, forebay.bottom, m * 0.85);
  }

  // 闸室与消力池河槽开挖至底板以下，避免地形穿入闸孔、遮挡泄流水舌
  const gateX = smoothstep(-16, -6, x) * (1 - smoothstep(78, 90, x));
  const gateZ = smoothstep(-12, -6, z) * (1 - smoothstep(20, 30, z));
  h = lerp(h, -6.4, gateX * gateZ);

  return h;
}

/** 与 terrainHeight 一致的水面裁切 GLSL 片段（由 SITE_TOPOLOGY 生成） */
export const ZONE_GLSL = /* glsl */ `
  float upstreamShoreX(float z) { return ${shoreGLSL(shorelines.upstreamRight)}; }
  float downstreamLeftX(float z) { return ${shoreGLSL(shorelines.downstreamLeft)}; }
  float downstreamRightX(float z) { return ${shoreGLSL(shorelines.downstreamRight)}; }

  // 返回 >0 表示在水域内，值越大离岸越远
  // zone 0 = 渠首引水段，zone 1 = 下游河道，zone 2 = 坝上游库区
  float zoneMask(int zone, vec2 p) {
    float x = p.x, z = p.y;
    if (zone == 0) {
      float a = smoothstep(-2.0, -13.0, z);
      float b = smoothstep(0.0, 14.0, upstreamShoreX(z) - x);
      float c = smoothstep(-520.0, -460.0, x);
      float d = smoothstep(${glslFloat(dam.z - 3)}, ${glslFloat(dam.z + 3)}, z);
      return min(min(a, min(b, c)), d);
    }
    if (zone == 1) {
      float a = smoothstep(2.0, 12.0, z);
      float b = smoothstep(0.0, 14.0, x - downstreamLeftX(z));
      float c = smoothstep(0.0, 14.0, downstreamRightX(z) - x);
      return min(a, min(b, c));
    }
    if (zone == 2) {
      float a = smoothstep(${glslFloat(dam.z + 3)}, ${glslFloat(dam.z - 3)}, z);
      float b = smoothstep(0.0, 14.0, upstreamShoreX(z) - x);
      float c = smoothstep(-520.0, -460.0, x);
      return min(a, min(b, c));
    }
    return 1.0;
  }
`;
