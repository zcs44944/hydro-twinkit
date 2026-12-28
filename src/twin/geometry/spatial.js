import { SITE_TOPOLOGY } from '../../domain/site.data.js';

/**
 * 空间分区与地形高程函数（纯数学，无渲染依赖）。
 * JS 高程函数与 GLSL 水面裁切函数由同一份 SITE_TOPOLOGY 生成，确保水陆边界严丝合缝。
 */

const { levels, shorelines } = SITE_TOPOLOGY;

export const UP_LEVEL = levels.upstream;
export const DOWN_LEVEL = levels.downstream;
export const APRON_Y = levels.apron;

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

/** 地形高程（确定性函数，单位：米） */
export function terrainHeight(x, z) {
  const n =
    Math.sin(x * 0.045) * Math.cos(z * 0.05) * 0.85 +
    Math.sin(x * 0.11 + z * 0.07) * 0.32 +
    Math.cos(x * 0.023 - z * 0.031) * 0.5;

  let h = 6.4 + n;
  h += smoothstep(45, 150, x) * smoothstep(-5, -115, z) * 12.5;
  h += smoothstep(-95, -185, x) * 4.5;
  h += smoothstep(105, 185, z) * 3.0;

  const { platform, channels, forebay } = SITE_TOPOLOGY;
  const platX = smoothstep(platform.outerX[0], platform.innerX[0], x) *
                (1 - smoothstep(platform.innerX[1], platform.outerX[1], x));
  const platZ = smoothstep(platform.outerZ[0], platform.innerZ[0], z) *
                (1 - smoothstep(platform.innerZ[1], platform.outerZ[1], z));
  h = lerp(h, APRON_Y, platX * platZ);

  if (z < -2 && x < upstreamShoreX(z)) {
    const depth =
      smoothstep(0, 11, -2 - z) *
      smoothstep(0, 14, upstreamShoreX(z) - x) *
      smoothstep(-520, -460, x);
    h = lerp(h, -1.8, depth);
  }

  if (z > 2 && x > downstreamLeftX(z) && x < downstreamRightX(z)) {
    const d = Math.min(x - downstreamLeftX(z), downstreamRightX(z) - x);
    const depth = smoothstep(0, 10, z - 2) * smoothstep(0, 15, d);
    h = lerp(h, -2.6, depth);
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
  h = lerp(h, -2.8, gateX * gateZ);

  return h;
}

/** 与 terrainHeight 一致的水面裁切 GLSL 片段（由 SITE_TOPOLOGY 生成） */
export const ZONE_GLSL = /* glsl */ `
  float upstreamShoreX(float z) { return ${shoreGLSL(shorelines.upstreamRight)}; }
  float downstreamLeftX(float z) { return ${shoreGLSL(shorelines.downstreamLeft)}; }
  float downstreamRightX(float z) { return ${shoreGLSL(shorelines.downstreamRight)}; }

  // 返回 >0 表示在水域内，值越大离岸越远
  float zoneMask(int zone, vec2 p) {
    float x = p.x, z = p.y;
    if (zone == 0) {
      float a = smoothstep(-2.0, -13.0, z);
      float b = smoothstep(0.0, 14.0, upstreamShoreX(z) - x);
      float c = smoothstep(-520.0, -460.0, x);
      return min(a, min(b, c));
    }
    if (zone == 1) {
      float a = smoothstep(2.0, 12.0, z);
      float b = smoothstep(0.0, 14.0, x - downstreamLeftX(z));
      float c = smoothstep(0.0, 14.0, downstreamRightX(z) - x);
      return min(a, min(b, c));
    }
    return 1.0;
  }
`;
