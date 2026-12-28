import { ZONE_GLSL } from './spatial.js';

/** 通用 2D 噪声与 fBm（水体、管道湍流共用） */
const NOISE_GLSL = /* glsl */ `
  float hash21(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += a * vnoise(p);
      p = rot * p * 2.03 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }
`;

/** 天空穹顶着色器 */
export const SKY_VERT = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;

export const SKY_FRAG = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    float h = normalize(vWorld).y;
    vec3 horizon = vec3(0.72, 0.80, 0.83);
    vec3 mid = vec3(0.44, 0.62, 0.76);
    vec3 top = vec3(0.18, 0.34, 0.54);
    vec3 col = mix(horizon, mid, smoothstep(0.0, 0.28, h));
    col = mix(col, top, smoothstep(0.25, 0.85, h));
    gl_FragColor = vec4(col, 1.0);
  }
`;

/** 地形着色器（草地 / 砂土 / 淤泥 / 混凝土平台 + 远景空气透视） */
export const TERRAIN_VERT = /* glsl */ `
  attribute float aSurface;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vSurface;
  void main() {
    vSurface = aSurface;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const TERRAIN_FRAG = /* glsl */ `
  uniform sampler2D uGrass;
  uniform sampler2D uConcrete;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vSurface;

  void main() {
    vec2 uvG = vWorld.xz * 0.022;
    vec2 uvC = vWorld.xz * 0.035;
    vec3 grass = texture2D(uGrass, uvG).rgb * 0.82;
    vec3 concrete = texture2D(uConcrete, uvC).rgb * 0.94;

    vec3 mud = vec3(0.33, 0.35, 0.27);
    vec3 sand = vec3(0.66, 0.61, 0.47);

    vec3 col = grass;
    col = mix(col, sand, smoothstep(4.6, 2.6, vWorld.y) * 0.75);
    col = mix(col, mud, smoothstep(2.4, -1.0, vWorld.y));
    col = mix(col, concrete, smoothstep(0.45, 0.85, vSurface));

    float slope = 1.0 - clamp(vNormal.y, 0.0, 1.0);
    col *= 1.0 - slope * 0.28;

    vec3 sun = normalize(vec3(0.45, 0.82, 0.36));
    float diff = max(dot(normalize(vNormal), sun), 0.0);
    col *= 0.56 + diff * 0.52;

    float dist = length(vWorld.xz);
    col = mix(col, vec3(0.68, 0.76, 0.80), smoothstep(130.0, 460.0, dist) * 0.92);
    gl_FragColor = vec4(col, 1.0);
  }
`;

/** 库区 / 河道水面着色器（自然风浪、流线、岸线与闸下翻花） */
export const WATER_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uFlowSpeed;
  uniform float uWaveAmp;
  varying vec3 vWorld;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vec2 wp2 = wp.xz;
    float s = max(uFlowSpeed, 0.08);
    float w1 = sin(dot(wp2, vec2(0.11, 0.08)) + uTime * 0.9 * s);
    float w2 = sin(dot(wp2, vec2(-0.09, 0.15)) - uTime * 0.7 * s);
    float w3 = sin(dot(wp2, vec2(0.24, -0.21)) + uTime * 1.4 * s);
    wp.y += (w1 * 0.055 + w2 * 0.035 + w3 * 0.018) * uWaveAmp;
    vWorld = wp.xyz;
    vec4 mv = viewMatrix * wp;
    vNormalView = normalize(normalMatrix * vec3(
      cos(dot(wp2, vec2(0.11, 0.08)) + uTime * 0.9 * s) * 0.06,
      1.0,
      cos(dot(wp2, vec2(-0.09, 0.15)) - uTime * 0.7 * s) * 0.05
    ));
    vViewDir = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

export const WATER_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uFlowSpeed;
  uniform float uOpacity;
  uniform float uAlarm;
  uniform float uGateFoam;
  uniform int uZone;
  uniform vec2 uFlowDir;
  uniform vec3 uColorDeep;
  uniform vec3 uColorShallow;
  uniform vec3 uFoamColor;
  varying vec3 vWorld;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  ${ZONE_GLSL}
  ${NOISE_GLSL}

  void main() {
    float mask = zoneMask(uZone, vWorld.xz);
    if (mask <= 0.015) discard;

    vec2 p = vWorld.xz;
    float t = uTime * (0.15 + uFlowSpeed * 0.42);
    vec2 flow = normalize(uFlowDir + vec2(0.0001));

    // 多尺度风浪 + 顺流拉伸的湍流纹理（避免规则条纹）
    vec2 fp = vec2(dot(p, vec2(-flow.y, flow.x)), dot(p, flow)) * vec2(0.16, 0.055);
    float n1 = fbm(fp - flow * t * 0.45);
    float n2 = fbm(fp * 2.3 - flow * t * 1.1 + vec2(4.3, 1.7));
    float n3 = vnoise(p * 0.65 - flow * t * 2.6);
    float ripple = n1 * 0.56 + n2 * 0.32 + n3 * 0.12;

    float streak = smoothstep(0.58, 0.92, n2) * (0.35 + 0.65 * uFlowSpeed);
    vec3 col = mix(uColorDeep, uColorShallow, clamp(ripple * 0.85 + streak * 0.18, 0.0, 1.0));

    // 天光菲涅尔与细碎日斑
    float fresnel = pow(1.0 - clamp(dot(normalize(vNormalView), normalize(vViewDir)), 0.0, 1.0), 2.4);
    col = mix(col, vec3(0.62, 0.74, 0.78), fresnel * 0.34);
    float glint = smoothstep(0.77, 0.95, n2 * 0.6 + n3 * 0.5) * (0.4 + 0.6 * uFlowSpeed);
    col += vec3(0.14, 0.19, 0.20) * glint;

    // 岸线白沫（由噪声打散，自然过渡）
    float shoreFoam = (1.0 - smoothstep(0.02, 0.22, mask)) * smoothstep(0.38, 0.78, n2 + n3 * 0.25);
    // 闸下泄流翻花
    float gateZone = (1.0 - smoothstep(0.0, 18.0, abs(vWorld.z - 3.0)))
                   * smoothstep(-14.0, -4.0, vWorld.x) * (1.0 - smoothstep(76.0, 88.0, vWorld.x));
    float gateFoam = gateZone * uGateFoam * smoothstep(0.32, 0.82, fbm(fp * 3.4 - flow * t * 2.2)) * (0.4 + 0.6 * uFlowSpeed);

    float foam = clamp(shoreFoam * 0.62 + gateFoam * 1.25, 0.0, 1.0);
    col = mix(col, uFoamColor, foam);
    col = mix(col, vec3(0.52, 0.40, 0.24), uAlarm * 0.22);
    col = mix(col, vec3(0.68, 0.76, 0.80), smoothstep(140.0, 460.0, length(vWorld.xz)) * 0.9);

    float alpha = uOpacity * smoothstep(0.015, 0.16, mask);
    alpha = max(alpha, foam * 0.72);
    gl_FragColor = vec4(col, alpha);
  }
`;

/** 进水渠定向流动水面着色器（湍流 + 岸沫，无规则亮条） */
export const CHANNEL_WATER_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    p.y += sin(p.z * 0.55 + uTime * 2.4 * max(uSpeed, 0.02)) * 0.045 * (0.3 + uSpeed);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

export const CHANNEL_WATER_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uAlarm;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec2 vUv;

  ${NOISE_GLSL}

  void main() {
    float t = uTime * (0.04 + uSpeed * 0.78);
    vec2 p = vec2(vUv.x * 5.0, vUv.y * 18.0);
    float n1 = fbm(p * vec2(1.0, 0.72) - vec2(0.0, t * 1.8));
    float n2 = fbm(p * vec2(2.4, 1.9) - vec2(0.15, t * 3.2));
    float flowLine = smoothstep(0.62, 0.92, n2) * (0.25 + 0.75 * uSpeed);

    vec3 col = mix(uColorA, uColorB, clamp(n1 * 0.72 + flowLine * 0.38, 0.0, 1.0));
    float edge = min(vUv.x, 1.0 - vUv.x);
    float foam = (1.0 - smoothstep(0.0, 0.085, edge)) * smoothstep(0.34, 0.76, n2 + n1 * 0.22)
               * (0.35 + 0.65 * uSpeed);
    col = mix(col, vec3(0.78, 0.90, 0.91), foam * 0.68);
    col += vec3(0.07, 0.11, 0.12) * pow(n2, 3.0) * (0.25 + 0.75 * uSpeed);
    col = mix(col, vec3(0.54, 0.42, 0.24), uAlarm * 0.22);
    gl_FragColor = vec4(col, 0.92);
  }
`;

/** 闸孔泄流水舌着色器（随闸门开度形成抛物水舌与翻花白沫） */
export const SPILLWAY_VERT = /* glsl */ `
  uniform float uOpen;
  uniform float uWidth;
  uniform float uUpLevel;
  uniform float uDownLevel;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    float t = uv.y; // 0 = 闸门底缘，1 = 下游消力池
    // 水舌起点与闸门底缘同步（门底 = -0.7 + uOpen * 6.6）
    float startY = max(uDownLevel + 0.25, -0.7 + uOpen * 6.6 + 0.35);
    float endY = uDownLevel + 0.05;
    float x = (uv.x - 0.5) * uWidth * (0.85 + uOpen * 0.15);
    float y = mix(startY, endY, t * t * 0.72 + t * 0.28);
    float z = mix(1.0, 11.2, pow(t, 0.85));
    vec3 pos = vec3(x, y, z);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

export const SPILLWAY_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uFlowSpeed;
  uniform float uOpen;
  varying vec2 vUv;

  ${NOISE_GLSL}

  void main() {
    if (uOpen < 0.04) discard;
    float t = uTime * (0.2 + uFlowSpeed * 0.9);
    vec2 p = vec2(vUv.x * 7.0, vUv.y * 9.0);
    float n1 = fbm(p - vec2(0.0, t * 2.8));
    float n2 = fbm(p * 2.1 - vec2(0.2, t * 4.6));
    float streak = smoothstep(0.42, 0.86, n1 * 0.6 + n2 * 0.5);
    float foam = smoothstep(0.55, 0.92, n2) * (0.35 + 0.65 * vUv.y);

    vec3 deep = vec3(0.16, 0.48, 0.55);
    vec3 bright = vec3(0.74, 0.92, 0.93);
    vec3 col = mix(deep, bright, clamp(streak * 0.72 + foam * 0.55, 0.0, 1.0));

    float edge = smoothstep(0.0, 0.13, vUv.x) * smoothstep(1.0, 0.87, vUv.x);
    float topFade = smoothstep(0.0, 0.12, vUv.y);
    float alpha = (0.42 + streak * 0.36 + foam * 0.22) * edge * topFade * smoothstep(0.04, 0.2, uOpen);
    alpha *= (1.0 - smoothstep(0.92, 1.0, vUv.y) * 0.35);
    gl_FragColor = vec4(col, alpha);
  }
`;

/** 透明管道内部水芯着色器（湍流、涡旋、微气泡与菲涅尔水柱感） */
export const PIPE_WATER_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

export const PIPE_WATER_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uFlow;
  uniform float uRepeat;
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  uniform vec3 uIsolate;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  ${NOISE_GLSL}

  void main() {
    float along = vUv.x * uRepeat;
    float around = vUv.y * 6.28318;
    float t = uTime * (0.04 + uFlow * 1.05);

    // 顺管轴滚动的双层湍流；周向扭曲模拟旋流
    float twist = sin(along * 1.6 - t * 2.2 + around) * 0.32;
    float n1 = fbm(vec2(along * 1.7 - t * 1.5, around * 0.55 + twist));
    float n2 = fbm(vec2(along * 5.0 - t * 3.0, around * 1.25 - twist));
    float streak = smoothstep(0.54, 0.88, n2) * uFlow;

    float fresnel = pow(1.0 - abs(dot(normalize(vNormalView), normalize(vViewDir))), 1.45);
    vec3 col = mix(uDeep, uShallow, clamp(n1 * 0.7 + streak * 0.42, 0.0, 1.0));
    col = mix(col, uDeep * 0.62, fresnel * 0.5);
    col += uShallow * streak * 0.22;

    // 细微气泡高光（非箭头、非锥形粒子）
    float bubble = smoothstep(0.86, 0.96, fbm(vec2(along * 8.5 - t * 4.0, around * 2.8 + 1.3)));
    col += vec3(0.55, 0.76, 0.80) * bubble * 0.32 * uFlow;

    // 断流/隔离：残留静水转为暗琥珀色
    vec3 stagnant = mix(uDeep * 0.42, uIsolate, 0.68);
    col = mix(stagnant, col, uFlow);
    float alpha = mix(0.28, 0.90 - fresnel * 0.24, uFlow);
    gl_FragColor = vec4(col, alpha);
  }
`;
