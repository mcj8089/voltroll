/**
 * VOLTROLL · 程序化纹理工厂（canvas 生成，零外部图片依赖）
 * 所有贴图带材质细节：噪点、纤维、划痕、AO 渐变，杜绝纯色。
 */

import * as THREE from "three";

const cache = new Map();

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")];
}

function noiseSpeckle(ctx, w, h, n, color, aMin, aMax, rMin = 0.5, rMax = 1.6) {
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = aMin + Math.random() * (aMax - aMin);
    ctx.fillStyle = color;
    const r = rMin + Math.random() * (rMax - rMin);
    ctx.beginPath();
    ctx.arc(Math.random() * w, Math.random() * h, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function tex(canvas, rx = 1, ry = 1, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ---------------- 地表：草皮 / 沙 / 雪 / 焦土 / 霓虹地砖 ---------------- */
export function groundTexture(biomeId, ground, dirt) {
  const key = "g_" + biomeId;
  if (cache.has(key)) return cache.get(key);
  const [c, x] = makeCanvas(256, 256);
  x.fillStyle = ground; x.fillRect(0, 0, 256, 256);
  if (biomeId === "rainforest") {
    // 草叶笔触
    for (let i = 0; i < 900; i++) {
      const px = Math.random() * 256, py = Math.random() * 256;
      const g = 40 + Math.random() * 60;
      x.strokeStyle = `rgba(${Math.floor(g * 0.5)},${Math.floor(g + 30)},${Math.floor(g * 0.4)},${0.25 + Math.random() * 0.3})`;
      x.lineWidth = 1 + Math.random();
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + (Math.random() - 0.5) * 6, py - 4 - Math.random() * 6); x.stroke();
    }
    noiseSpeckle(x, 256, 256, 260, dirt, 0.08, 0.25, 1.5, 5);
  } else if (biomeId === "desert") {
    for (let i = 0; i < 60; i++) { // 沙纹波
      x.strokeStyle = `rgba(255,235,190,${0.06 + Math.random() * 0.1})`;
      x.lineWidth = 2 + Math.random() * 3;
      x.beginPath();
      const y0 = Math.random() * 256;
      x.moveTo(0, y0);
      for (let px = 0; px <= 256; px += 16) x.lineTo(px, y0 + Math.sin(px * 0.05 + i) * 6);
      x.stroke();
    }
    noiseSpeckle(x, 256, 256, 500, "#fff2d0", 0.04, 0.12);
    noiseSpeckle(x, 256, 256, 220, dirt, 0.08, 0.2, 1, 3);
  } else if (biomeId === "glacier") {
    x.fillStyle = "rgba(255,255,255,0.75)"; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 40; i++) { // 冰裂纹
      x.strokeStyle = `rgba(140,180,220,${0.2 + Math.random() * 0.3})`;
      x.lineWidth = 1;
      x.beginPath();
      let px = Math.random() * 256, py = Math.random() * 256;
      x.moveTo(px, py);
      for (let s = 0; s < 5; s++) { px += (Math.random() - 0.5) * 60; py += (Math.random() - 0.5) * 60; x.lineTo(px, py); }
      x.stroke();
    }
    noiseSpeckle(x, 256, 256, 300, "#ffffff", 0.2, 0.5);
  } else if (biomeId === "volcano") {
    noiseSpeckle(x, 256, 256, 500, "#1c110e", 0.1, 0.3, 1, 4);
    for (let i = 0; i < 26; i++) { // 熔岩细脉
      x.strokeStyle = `rgba(255,${100 + Math.random() * 80},30,${0.25 + Math.random() * 0.4})`;
      x.lineWidth = 1 + Math.random() * 2;
      x.beginPath();
      let px = Math.random() * 256, py = Math.random() * 256;
      x.moveTo(px, py);
      for (let s = 0; s < 6; s++) { px += (Math.random() - 0.5) * 70; py += (Math.random() - 0.5) * 40; x.lineTo(px, py); }
      x.stroke();
    }
  } else { // neon 地砖
    const cell = 32;
    for (let gy = 0; gy < 8; gy++) for (let gx = 0; gx < 8; gx++) {
      x.fillStyle = (gx + gy) % 2 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.16)";
      x.fillRect(gx * cell, gy * cell, cell, cell);
    }
    x.strokeStyle = "rgba(46,232,200,0.35)"; x.lineWidth = 1.4;
    x.strokeRect(0.7, 0.7, 254.6, 254.6);
    noiseSpeckle(x, 256, 256, 160, "#2ee8c8", 0.04, 0.14);
  }
  const t = tex(c, 1, 1);
  cache.set(key, t);
  return t;
}

/* ---------------- 岩壁 / 悬崖层 ---------------- */
export function cliffTexture(color) {
  const key = "c_" + color;
  if (cache.has(key)) return cache.get(key);
  const [c, x] = makeCanvas(256, 256);
  x.fillStyle = color; x.fillRect(0, 0, 256, 256);
  // 沉积层带
  for (let i = 0; i < 12; i++) {
    x.fillStyle = `rgba(${Math.random() > 0.5 ? "255,255,255" : "0,0,0"},${0.05 + Math.random() * 0.09})`;
    const y0 = Math.random() * 256;
    x.fillRect(0, y0, 256, 6 + Math.random() * 22);
  }
  // 竖向裂纹
  for (let i = 0; i < 30; i++) {
    x.strokeStyle = `rgba(0,0,0,${0.12 + Math.random() * 0.22})`;
    x.lineWidth = 1 + Math.random() * 2;
    const px = Math.random() * 256;
    x.beginPath(); x.moveTo(px, 0);
    x.lineTo(px + (Math.random() - 0.5) * 30, 256);
    x.stroke();
  }
  noiseSpeckle(x, 256, 256, 400, "#000", 0.04, 0.15);
  const t = tex(c, 2, 2);
  cache.set(key, t);
  return t;
}

/* ---------------- 木纹（车库/木箱/树桩截面） ---------------- */
export function woodTexture(base = "#7a5632", dark = "#5a3d20") {
  const key = "w_" + base;
  if (cache.has(key)) return cache.get(key);
  const [c, x] = makeCanvas(256, 256);
  x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 46; i++) {
    x.strokeStyle = `rgba(30,16,6,${0.08 + Math.random() * 0.2})`;
    x.lineWidth = 1 + Math.random() * 2.4;
    const y0 = Math.random() * 256;
    x.beginPath();
    for (let px = 0; px <= 256; px += 12) x.lineTo(px, y0 + Math.sin(px * 0.04 + i * 3) * 3);
    x.stroke();
  }
  // 板条缝
  for (let gy = 0; gy < 4; gy++) {
    x.fillStyle = "rgba(0,0,0,0.4)";
    x.fillRect(0, gy * 64, 256, 3);
    x.fillStyle = "rgba(255,255,255,0.09)";
    x.fillRect(0, gy * 64 + 3, 256, 2);
  }
  // 木节
  for (let i = 0; i < 7; i++) {
    const px = Math.random() * 256, py = Math.random() * 256;
    for (let r = 9; r > 1; r -= 2) {
      x.strokeStyle = `rgba(40,22,8,${0.3 - r * 0.02})`;
      x.beginPath(); x.ellipse(px, py, r * 1.6, r, 0.4, 0, Math.PI * 2); x.stroke();
    }
  }
  const t = tex(c, 1, 1);
  cache.set(key, t);
  return t;
}

/* ---------------- 树皮 ---------------- */
export function barkTexture(base = "#4a3520") {
  const key = "b_" + base;
  if (cache.has(key)) return cache.get(key);
  const [c, x] = makeCanvas(128, 256);
  x.fillStyle = base; x.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 60; i++) {
    x.strokeStyle = `rgba(0,0,0,${0.14 + Math.random() * 0.25})`;
    x.lineWidth = 1.5 + Math.random() * 3;
    const px = Math.random() * 128;
    x.beginPath(); x.moveTo(px, -10);
    x.bezierCurveTo(px + 6, 80, px - 6, 170, px + 4, 266);
    x.stroke();
  }
  for (let i = 0; i < 40; i++) {
    x.strokeStyle = `rgba(255,235,200,${0.05 + Math.random() * 0.09})`;
    x.lineWidth = 1;
    const px = Math.random() * 128;
    x.beginPath(); x.moveTo(px, Math.random() * 256); x.lineTo(px + 3, Math.random() * 256); x.stroke();
  }
  const t = tex(c, 2, 3);
  cache.set(key, t);
  return t;
}

/* ---------------- 叶片（带透明通道） ---------------- */
export function leafTexture(color) {
  const key = "l_" + color;
  if (cache.has(key)) return cache.get(key);
  const [c, x] = makeCanvas(128, 128);
  for (let i = 0; i < 42; i++) {
    const px = 10 + Math.random() * 108, py = 10 + Math.random() * 108;
    const s = 8 + Math.random() * 15;
    const rot = Math.random() * Math.PI * 2;
    const shade = 0.7 + Math.random() * 0.5;
    const [r, g, b] = [parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16)];
    x.save(); x.translate(px, py); x.rotate(rot);
    x.fillStyle = `rgba(${Math.min(255, r * shade) | 0},${Math.min(255, g * shade) | 0},${Math.min(255, b * shade) | 0},1)`;
    x.beginPath();
    x.ellipse(0, 0, s, s * 0.42, 0, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = "rgba(0,0,0,0.25)"; x.lineWidth = 1;
    x.beginPath(); x.moveTo(-s, 0); x.lineTo(s, 0); x.stroke();
    x.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, t);
  return t;
}

/* ---------------- 金币面（浮雕闪电） ---------------- */
export function coinFaceTexture() {
  if (cache.has("coin")) return cache.get("coin");
  const [c, x] = makeCanvas(128, 128);
  const g = x.createRadialGradient(64, 58, 8, 64, 64, 62);
  g.addColorStop(0, "#ffe9a8"); g.addColorStop(0.55, "#f2b93c"); g.addColorStop(1, "#a8720e");
  x.fillStyle = g; x.beginPath(); x.arc(64, 64, 62, 0, Math.PI * 2); x.fill();
  x.strokeStyle = "#8a5c08"; x.lineWidth = 5; x.beginPath(); x.arc(64, 64, 57, 0, Math.PI * 2); x.stroke();
  // 浮雕闪电
  x.fillStyle = "#b07d14";
  x.beginPath();
  x.moveTo(72, 26); x.lineTo(48, 68); x.lineTo(62, 68); x.lineTo(52, 102); x.lineTo(82, 58); x.lineTo(66, 58);
  x.closePath(); x.fill();
  x.strokeStyle = "#fff2c0"; x.lineWidth = 2.4; x.stroke();
  // 铆钉
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    x.fillStyle = "rgba(120,80,10,0.85)";
    x.beginPath(); x.arc(64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46, 3.4, 0, Math.PI * 2); x.fill();
  }
  const t = tex(c);
  cache.set("coin", t);
  return t;
}

/* ---------------- 能量球面（六边形电涌） ---------------- */
export function ballTexture() {
  if (cache.has("ball")) return cache.get("ball");
  const [c, x] = makeCanvas(256, 256);
  const g = x.createRadialGradient(128, 108, 20, 128, 128, 128);
  g.addColorStop(0, "#d8fff2"); g.addColorStop(0.4, "#35e0b8"); g.addColorStop(0.85, "#0d6e5c"); g.addColorStop(1, "#062e26");
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  // 六边形网格
  const r = 26;
  x.strokeStyle = "rgba(220,255,244,0.55)"; x.lineWidth = 2.2;
  for (let row = -1; row < 7; row++) for (let col = -1; col < 7; col++) {
    const cx = col * r * 1.5 + 64;
    const cy = row * r * 1.732 + (col % 2 ? r * 0.866 : 0) + 64;
    x.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + Math.PI / 6;
      const px = cx + Math.cos(a) * r * 0.9, py = cy + Math.sin(a) * r * 0.9;
      i === 0 ? x.moveTo(px, py) : x.lineTo(px, py);
    }
    x.closePath(); x.stroke();
    if (Math.random() > 0.62) {
      x.fillStyle = "rgba(180,255,235,0.28)";
      x.fill();
    }
  }
  // 电弧
  for (let i = 0; i < 9; i++) {
    x.strokeStyle = `rgba(240,255,250,${0.35 + Math.random() * 0.4})`;
    x.lineWidth = 1.4;
    let px = Math.random() * 256, py = Math.random() * 256;
    x.beginPath(); x.moveTo(px, py);
    for (let s = 0; s < 4; s++) { px += (Math.random() - 0.5) * 50; py += (Math.random() - 0.5) * 50; x.lineTo(px, py); }
    x.stroke();
  }
  const t = tex(c);
  cache.set("ball", t);
  return t;
}

/* ---------------- 车漆（金属漆 + 拉花） ---------------- */
export function bodyPaintTexture(base = "#e8e4da", accent = "#f2b93c") {
  const key = "p_" + base;
  if (cache.has(key)) return cache.get(key);
  const [c, x] = makeCanvas(256, 256);
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "#ffffff"); g.addColorStop(0.25, base); g.addColorStop(1, shadeHex(base, -0.35));
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  // 金属闪光颗粒
  noiseSpeckle(x, 256, 256, 700, "#ffffff", 0.05, 0.2, 0.4, 1);
  noiseSpeckle(x, 256, 256, 300, "#000000", 0.03, 0.1, 0.4, 1);
  // 赛车拉花条纹
  x.fillStyle = accent;
  x.globalAlpha = 0.9;
  x.fillRect(0, 96, 256, 16);
  x.fillRect(0, 132, 256, 8);
  x.globalAlpha = 1;
  // 使用划痕
  for (let i = 0; i < 14; i++) {
    x.strokeStyle = `rgba(40,40,40,${0.1 + Math.random() * 0.2})`;
    x.lineWidth = 1;
    const px = Math.random() * 256, py = Math.random() * 256;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + (Math.random() - 0.5) * 40, py + (Math.random() - 0.5) * 8); x.stroke();
  }
  const t = tex(c, 2, 1);
  cache.set(key, t);
  return t;
}

function shadeHex(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = Math.max(0, Math.min(255, r + amt * 255)) | 0;
  g = Math.max(0, Math.min(255, g + amt * 255)) | 0;
  b = Math.max(0, Math.min(255, b + amt * 255)) | 0;
  return `rgb(${r},${g},${b})`;
}

/* ---------------- 轮胎（胎纹） ---------------- */
export function tireTexture() {
  if (cache.has("tire")) return cache.get("tire");
  const [c, x] = makeCanvas(128, 128);
  x.fillStyle = "#1c1c1f"; x.fillRect(0, 0, 128, 128);
  // 越野块状胎纹
  for (let row = 0; row < 8; row++) for (let col = 0; col < 4; col++) {
    x.fillStyle = `rgba(${50 + Math.random() * 30},${50 + Math.random() * 30},${54 + Math.random() * 30},1)`;
    const px = col * 32 + (row % 2 ? 8 : 0), py = row * 16;
    x.beginPath();
    x.roundRect ? x.roundRect(px + 3, py + 2, 22, 11, 3) : x.rect(px + 3, py + 2, 22, 11);
    x.fill();
    x.strokeStyle = "rgba(0,0,0,0.6)"; x.lineWidth = 1.2; x.stroke();
  }
  noiseSpeckle(x, 128, 128, 260, "#000", 0.15, 0.4, 0.4, 1.4);
  const t = tex(c, 4, 1);
  cache.set("tire", t);
  return t;
}

/* ---------------- 车库木屋墙面 ---------------- */
export function garageWallTexture() {
  if (cache.has("garage")) return cache.get("garage");
  const [c, x] = makeCanvas(256, 256);
  x.fillStyle = "#6e5136"; x.fillRect(0, 0, 256, 256);
  for (let gy = 0; gy < 8; gy++) {
    x.fillStyle = `rgba(0,0,0,${0.28 - gy * 0.015})`;
    x.fillRect(0, gy * 32, 256, 4);
    x.fillStyle = "rgba(255,220,170,0.10)";
    x.fillRect(0, gy * 32 + 4, 256, 3);
    // 木纹
    for (let i = 0; i < 10; i++) {
      x.strokeStyle = `rgba(40,24,10,${0.1 + Math.random() * 0.16})`;
      x.lineWidth = 1;
      const y0 = gy * 32 + 6 + Math.random() * 22;
      x.beginPath(); x.moveTo(0, y0);
      for (let px = 0; px <= 256; px += 20) x.lineTo(px, y0 + Math.sin(px * 0.05 + i) * 2);
      x.stroke();
    }
  }
  noiseSpeckle(x, 256, 256, 300, "#2c1c0c", 0.06, 0.2, 0.6, 2.4);
  const t = tex(c, 3, 2);
  cache.set("garage", t);
  return t;
}

/* ---------------- 柔圆粒子贴图（特效通用） ---------------- */
export function particleTexture() {
  if (cache.has("pt")) return cache.get("pt");
  const [c, x] = makeCanvas(64, 64);
  const g = x.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.4, "rgba(255,255,255,0.55)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  cache.set("pt", t);
  return t;
}

/* ---------------- 车底假阴影 ---------------- */
export function blobShadowTexture() {
  if (cache.has("blob")) return cache.get("blob");
  const [c, x] = makeCanvas(128, 64);
  const g = x.createRadialGradient(64, 32, 4, 64, 32, 60);
  g.addColorStop(0, "rgba(0,0,0,0.5)");
  g.addColorStop(0.6, "rgba(0,0,0,0.22)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  x.scale(1, 0.5);
  x.fillStyle = g; x.beginPath(); x.arc(64, 32, 60, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c);
  cache.set("blob", t);
  return t;
}

export default { groundTexture, cliffTexture, woodTexture, barkTexture, leafTexture, coinFaceTexture, ballTexture, bodyPaintTexture, tireTexture, garageWallTexture, particleTexture, blobShadowTexture };
