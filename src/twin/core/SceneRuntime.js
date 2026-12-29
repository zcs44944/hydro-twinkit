import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SCENE_CONFIG } from '../../config/scene.config.js';
import { SKY_VERT, SKY_FRAG } from '../geometry/shaders.js';

/**
 * 渲染运行时：渲染器、场景、光照、相机轨道、容器自适应、主循环与性能统计。
 * 以容器 canvas.parentElement 为尺寸基准（而非 window），因此可嵌入任意 Vue 页面布局。
 */
export class SceneRuntime {
  constructor(canvas, { config = SCENE_CONFIG, onStats, onFrame } = {}) {
    this.canvas = canvas;
    this.container = canvas.parentElement || document.body;
    this.config = {
      renderer: { ...SCENE_CONFIG.renderer, ...config.renderer },
      camera: { ...SCENE_CONFIG.camera, ...config.camera },
      lighting: { ...SCENE_CONFIG.lighting, ...config.lighting },
      stats: { ...SCENE_CONFIG.stats, ...config.stats }
    };
    this.onStats = onStats;
    this.onFrame = onFrame;
    this.running = false;
    this.elapsed = 0;
    this.lastTime = performance.now();
    this.frames = 0;
    this.fpsElapsed = 0;
    this.updateCallback = null;

    this._initRenderer();
    this._initScene();
    this._initCamera();
    this._initLighting();
    this._observeResize();
  }

  get size() {
    return {
      width: this.container.clientWidth || window.innerWidth,
      height: this.container.clientHeight || window.innerHeight
    };
  }

  _initRenderer() {
    const cfg = this.config.renderer;
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: cfg.antialias,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cfg.maxPixelRatio));
    const { width, height } = this.size;
    this.renderer.setSize(width, height, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = cfg.exposure;
    this.renderer.shadowMap.enabled = cfg.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  _initScene() {
    const { fogColor, fogDensity, skyRadius } = this.config.lighting;
    this.scene = new THREE.Scene();
    this.baseFogColor = new THREE.Color(fogColor);
    this.stormFogColor = new THREE.Color(0x6d7c86);
    this.baseFogDensity = fogDensity;
    this.scene.fog = new THREE.FogExp2(fogColor, fogDensity);
    this.skyUniforms = { uRain: { value: 0 } };
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(skyRadius, 32, 20),
      new THREE.ShaderMaterial({
        uniforms: this.skyUniforms,
        vertexShader: SKY_VERT, fragmentShader: SKY_FRAG,
        side: THREE.BackSide, depthWrite: false
      })
    );
    sky.name = 'sky-dome';
    this.scene.add(sky);
  }

  _initCamera() {
    const cfg = this.config.camera;
    const { width, height } = this.size;
    this.camera = new THREE.PerspectiveCamera(cfg.fov, width / height, cfg.near, cfg.far);
    this.controls = new OrbitControls(this.camera, this.canvas);
    Object.assign(this.controls, {
      enableDamping: true,
      dampingFactor: cfg.dampingFactor,
      minDistance: cfg.minDistance,
      maxDistance: cfg.maxDistance,
      maxPolarAngle: cfg.maxPolarAngle,
      screenSpacePanning: cfg.screenSpacePanning
    });
    this.flyTween = null;
    // 用户手动拖拽时立即接管相机，不与视角飞行补间打架
    this.controls.addEventListener('start', () => { this.flyTween = null; });
  }

  _initLighting() {
    const cfg = this.config.lighting;
    this.scene.add(new THREE.HemisphereLight(cfg.hemisphereSky, cfg.hemisphereGround, cfg.hemisphereIntensity));
    const sun = new THREE.DirectionalLight(cfg.sunColor, cfg.sunIntensity);
    sun.position.set(...cfg.sunPosition);
    sun.castShadow = true;
    sun.shadow.mapSize.set(cfg.shadowMapSize, cfg.shadowMapSize);
    sun.shadow.camera.near = 20;
    sun.shadow.camera.far = 480;
    const d = cfg.shadowBounds;
    Object.assign(sun.shadow.camera, { left: -d, right: d, top: d, bottom: -d, bias: -0.0005 });
    this.sunLight = sun;
    this.baseSunIntensity = cfg.sunIntensity;
    this.scene.add(sun);
    this.scene.add(new THREE.AmbientLight(cfg.ambientColor, cfg.ambientIntensity));
  }

  /** 阴雨氛围：天空阴云、雾浓度与日照强度随降雨平滑过渡 */
  setAtmosphere(rain = 0) {
    const target = Math.max(0, Math.min(1, rain || 0));
    if (!this.skyUniforms) return;
    const k = this.skyUniforms.uRain.value;
    const next = k + (target - k) * 0.06;
    this.skyUniforms.uRain.value = next;
    if (this.scene.fog) {
      this.scene.fog.color.copy(this.baseFogColor).lerp(this.stormFogColor, next);
      this.scene.fog.density = this.baseFogDensity * (1 + next * 1.5);
    }
    if (this.sunLight) this.sunLight.intensity = this.baseSunIntensity * (1 - next * 0.42);
  }

  _observeResize() {
    this._resize = () => {
      const { width, height } = this.size;
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(width, height, false);
    };
    this.resizeObserver = new ResizeObserver(this._resize);
    this.resizeObserver.observe(this.container);
  }

  /** 设置初始视角并启动循环 */
  start(initialPreset, updateCallback) {
    this.updateCallback = updateCallback;
    if (initialPreset) {
      this.camera.position.set(...initialPreset.position);
      this.controls.target.set(...initialPreset.target);
      this.controls.update();
    }
    this.running = true;
    this.lastTime = performance.now();
    const loop = () => {
      if (!this.running) return;
      this._frameId = requestAnimationFrame(loop);
      const now = performance.now();
      const rawDt = Math.min((now - this.lastTime) / 1000, 1.0);
      const dt = Math.min(rawDt, 0.05);
      this.lastTime = now;
      this.elapsed += dt;

      this.updateCallback?.(dt, this.elapsed);
      // 相机飞行按真实时间推进，低帧率软件渲染下也能按时到位
      this._updateCamera(rawDt);
      this.renderer.render(this.scene, this.camera);
      this._reportStats(rawDt);
      this.onFrame?.(this.camera);
    };
    loop();
  }

  _updateCamera(dt) {
    if (this.flyTween) {
      const tw = this.flyTween;
      tw.t = Math.min(1, tw.t + dt / tw.duration);
      // easeInOutQuint：起步与收尾更柔和，中段流畅
      const k = tw.t < 0.5 ? 16 * tw.t ** 5 : 1 - (-2 * tw.t + 2) ** 5 / 2;
      this.camera.position.lerpVectors(tw.startPos, tw.endPos, k);
      this.camera.position.y += Math.sin(tw.t * Math.PI) * tw.arc;
      this.controls.target.lerpVectors(tw.startTarget, tw.endTarget, k);
      if (tw.t >= 1) this.flyTween = null;
    }
    this.controls.update();
  }

  _reportStats(dt) {
    this.frames++;
    this.fpsElapsed += dt;
    if (this.fpsElapsed < this.config.stats.interval) return;
    this.onStats?.({
      fps: Math.round(this.frames / this.fpsElapsed),
      calls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles
    });
    this.frames = 0;
    this.fpsElapsed = 0;
  }

  flyTo(preset, duration = this.config.camera.flyDuration) {
    if (!preset) return false;
    const startPos = this.camera.position.clone();
    const endPos = new THREE.Vector3(...preset.position);
    this.flyTween = {
      startPos,
      endPos,
      startTarget: this.controls.target.clone(),
      endTarget: new THREE.Vector3(...preset.target),
      arc: Math.min(14, startPos.distanceTo(endPos) * 0.08),
      t: 0,
      duration
    };
    return true;
  }

  dispose() {
    this.running = false;
    if (this._frameId) cancelAnimationFrame(this._frameId);
    this.resizeObserver?.disconnect();
    this.controls.dispose();
    this.renderer.dispose();
  }
}
