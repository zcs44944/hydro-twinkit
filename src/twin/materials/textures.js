import * as THREE from 'three';

/**
 * 程序化 Canvas 纹理生成（零外部资源，适配 GitHub Pages 离线加载）
 */

function makeCanvas(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d'), size };
}

function toTexture(canvas, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function noise(ctx, size, count, colors, maxRadius = 2) {
  for (let i = 0; i < count; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = Math.random() * maxRadius + 0.4;
    ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** 草地/坡面纹理 */
export function createGrassTexture(repeat = 22) {
  const { canvas, ctx, size } = makeCanvas(256);
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#8d9a68');
  grad.addColorStop(0.5, '#9aa372');
  grad.addColorStop(1, '#7d8b5c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  noise(ctx, size, 7000, ['#6f7e4c', '#a9b27d', '#8b9663', '#68784a', '#b5b98a'], 1.6);
  // 稀疏枯草斑块
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = 'rgba(176,159,108,0.16)';
    ctx.beginPath();
    ctx.ellipse(Math.random() * size, Math.random() * size, 8 + Math.random() * 20, 5 + Math.random() * 12, Math.random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTexture(canvas, repeat, repeat);
}

/** 混凝土（水工建筑物通用） */
export function createConcreteTexture(repeat = 4) {
  const { canvas, ctx, size } = makeCanvas(256);
  ctx.fillStyle = '#c8cbc4';
  ctx.fillRect(0, 0, size, size);
  noise(ctx, size, 5500, ['#b7bab3', '#d5d8d1', '#c0c4bc', '#aeb2aa'], 1.3);
  ctx.strokeStyle = 'rgba(95,102,96,0.16)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= size; i += 64) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
  }
  return toTexture(canvas, repeat, repeat);
}

/** 护坡网格（参考图右侧混凝土网格护坡） */
export function createRevetmentTexture(repeatX = 12, repeatY = 4) {
  const { canvas, ctx, size } = makeCanvas(256);
  ctx.fillStyle = '#a9a89a';
  ctx.fillRect(0, 0, size, size);
  noise(ctx, size, 3000, ['#99988a', '#bab9aa', '#a5a396'], 1.2);
  ctx.strokeStyle = 'rgba(70,72,65,0.55)';
  ctx.lineWidth = 4;
  for (let i = 0; i <= size; i += 32) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(235,234,220,0.25)';
  ctx.lineWidth = 1;
  for (let i = 2; i <= size; i += 32) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
  }
  return toTexture(canvas, repeatX, repeatY);
}

/** 泵站白色压型钢板屋面 */
export function createRoofTexture(repeat = 6) {
  const { canvas, ctx, size } = makeCanvas(256);
  ctx.fillStyle = '#e9ece8';
  ctx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 12) {
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillRect(x, 0, 4, size);
    ctx.fillStyle = 'rgba(150,160,155,0.22)';
    ctx.fillRect(x + 5, 0, 3, size);
  }
  return toTexture(canvas, repeat, 2);
}

/** 沥青道路 */
export function createRoadTexture(repeat = 1) {
  const { canvas, ctx, size } = makeCanvas(256);
  ctx.fillStyle = '#54585b';
  ctx.fillRect(0, 0, size, size);
  noise(ctx, size, 5000, ['#484c50', '#63676a', '#4f5357'], 1.4);
  return toTexture(canvas, repeat, 32);
}

/** 玻璃幕墙窗格 */
export function createWindowTexture(cols = 8, rows = 3) {
  const w = 512, h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#dfe4e2';
  ctx.fillRect(0, 0, w, h);
  const cw = w / cols, ch = h / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw + 5, y = r * ch + 6;
      const grad = ctx.createLinearGradient(x, y, x + cw - 10, y + ch - 12);
      grad.addColorStop(0, '#587885');
      grad.addColorStop(0.45, '#9dbec8');
      grad.addColorStop(1, '#3f5d6a');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, cw - 10, ch - 12);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x + cw * 0.35, y);
      ctx.lineTo(x, y + ch * 0.55); ctx.closePath(); ctx.fill();
    }
  }
  return toTexture(canvas, 1, 1);
}

/** 流向箭头纹理（用于管线流动动画） */
export function createFlowArrowTexture(color = '#ffffff') {
  const canvas = document.createElement('canvas');
  canvas.width = 128; canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 128, 64);
  ctx.strokeStyle = color;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = -1; i < 3; i++) {
    const x = i * 64 + 14;
    ctx.beginPath();
    ctx.moveTo(x, 16);
    ctx.lineTo(x + 22, 32);
    ctx.lineTo(x, 48);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 圆形软光斑（雨水、节点光晕） */
export function createGlowTexture() {
  const { canvas, ctx, size } = makeCanvas(64);
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(180,235,255,0.55)');
  grad.addColorStop(1, 'rgba(120,210,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}
