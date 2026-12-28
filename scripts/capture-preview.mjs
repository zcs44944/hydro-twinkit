/**
 * 本地预览截图脚本：使用系统 Chrome/Edge + playwright-core，无需下载浏览器。
 * 用法：先执行 npm run dev，再执行 node scripts/capture-preview.mjs
 */
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const URL = process.env.PREVIEW_URL || 'http://127.0.0.1:5173/';
const OUT_DIR = path.resolve('docs/assets');
const candidates = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
];
const executablePath = candidates.find((p) => fs.existsSync(p));
if (!executablePath) throw new Error('未找到 Chrome 或 Edge，请设置 executablePath');

fs.mkdirSync(OUT_DIR, { recursive: true });
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (err) => errors.push(err.message));
page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });

await page.goto(URL, { waitUntil: 'networkidle' });
await page.waitForTimeout(2500);
await page.screenshot({ path: path.join(OUT_DIR, 'preview-overview.png') });

// 切换泄洪排涝工况并截图
await page.getByRole('button', { name: /泄洪排涝/ }).first().click();
await page.waitForTimeout(1800);
await page.screenshot({ path: path.join(OUT_DIR, 'preview-flood.png') });

// 打开设施清单并截图
await page.getByRole('button', { name: '设施清单' }).first().click();
await page.waitForTimeout(600);
await page.screenshot({ path: path.join(OUT_DIR, 'preview-catalog.png') });

// 选中独立出水口 + 切换泵站特写，展示紧贴高亮与详情卡
await page.getByRole('button', { name: /1# 泵站出水口/ }).first().click();
await page.getByRole('button', { name: '设施清单' }).first().click();
await page.getByRole('button', { name: /泵站特写/ }).first().click();
await page.waitForTimeout(2200);
await page.screenshot({ path: path.join(OUT_DIR, 'preview-detail.png') });

console.log('SCREENSHOTS_OK', fs.readdirSync(OUT_DIR).join(', '));
console.log('CONSOLE_ERRORS', errors.length, errors.join(' | '));
await browser.close();
