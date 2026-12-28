import { ZONE_GLSL } from './spatial.js';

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

/** 库区 / 河道水面着色器（含岸线泡沫、闸前翻花与流向流线） */
export const WATER_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uFlowSpeed;
  uniform float uWaveAmp;
  varying vec3 vWorld;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vec2 wp2 = wp.xz;
    float w1 = sin(dot(wp2, vec2(0.13, 0.09)) + uTime * 1.0 * max(uFlowSpeed, 0.12));
    float w2 = sin(dot(wp2, vec2(-0.08, 0.16)) - uTime * 0.75 * max(uFlowSpeed, 0.12));
    wp.y += (w1 * 0.055 + w2 * 0.035) * uWaveAmp;
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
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

  ${ZONE_GLSL}

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    float mask = zoneMask(uZone, vWorld.xz);
    if (mask <= 0.015) discard;

    vec2 p = vWorld.xz;
    float t = uTime * (0.35 + uFlowSpeed * 0.55);
    vec2 flow = normalize(uFlowDir + vec2(0.0001));

    float n1 = noise(p * 0.075 - flow * t * 1.25);
    float n2 = noise(p * 0.19 - flow * t * 2.1 + vec2(4.3, 1.7));
    float n3 = noise(p * 0.42 - flow * t * 3.0);
    float ripple = n1 * 0.5 + n2 * 0.32 + n3 * 0.18;

    float along = dot(p, flow);
    float across = dot(p, vec2(-flow.y, flow.x));
    float streak = pow(0.5 + 0.5 * sin(across * 0.55 + n2 * 4.0), 3.0)
                 * (0.5 + 0.5 * sin(along * 0.28 - t * 3.6));

    vec3 col = mix(uColorDeep, uColorShallow, clamp(ripple * 0.62 + streak * 0.16, 0.0, 1.0));
    float glint = pow(max(0.0, n2 * 0.65 + n3 * 0.45 - 0.62), 2.5);
    col += vec3(0.10, 0.16, 0.15) * glint;

    float shoreFoam = (1.0 - smoothstep(0.02, 0.24, mask)) * (0.45 + 0.55 * n2);
    float gateZone = (1.0 - smoothstep(0.0, 18.0, abs(vWorld.z - 3.0)))
                   * smoothstep(-14.0, -4.0, vWorld.x) * (1.0 - smoothstep(76.0, 88.0, vWorld.x));
    float gateFoam = gateZone * uGateFoam * (0.45 + 0.55 * n3)
                   * (0.6 + 0.4 * sin(along * 0.9 - t * 6.0));

    float foam = clamp(shoreFoam * 0.55 + gateFoam * 1.15, 0.0, 1.0);
    col = mix(col, uFoamColor, foam);
    col = mix(col, vec3(0.55, 0.42, 0.22), uAlarm * 0.28);
    col = mix(col, vec3(0.68, 0.76, 0.80), smoothstep(140.0, 460.0, length(vWorld.xz)) * 0.9);

    float alpha = uOpacity * smoothstep(0.015, 0.16, mask);
    alpha = max(alpha, foam * 0.75);
    gl_FragColor = vec4(col, alpha);
  }
`;

/** 进水渠定向流动水面着色器 */
export const CHANNEL_WATER_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    p.y += sin(p.z * 0.6 + uTime * 3.0 * max(uSpeed, 0.05)) * 0.06;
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
  void main() {
    float t = uTime * (0.25 + uSpeed * 1.3);
    float w1 = sin(vUv.y * 48.0 - t * 5.0 + sin(vUv.x * 12.0) * 1.4);
    float w2 = sin(vUv.x * 22.0 + vUv.y * 14.0 - t * 2.4);
    float streak = pow(max(0.0, 0.5 + 0.5 * w1), 4.0) * (0.4 + 0.6 * uSpeed);
    float ripple = 0.5 + 0.5 * w2;
    vec3 col = mix(uColorA, uColorB, ripple * 0.45 + streak * 0.6);
    col = mix(col, vec3(0.72, 0.48, 0.2), uAlarm * 0.3);
    float edge = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
    col = mix(col, vec3(0.85, 0.97, 0.96), (1.0 - edge) * 0.45);
    gl_FragColor = vec4(col, 0.88);
  }
`;
