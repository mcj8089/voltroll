/**
 * VOLTROLL · 场景环境：天空穹顶、光照、雾、远景山峦、环境粒子
 * 每个生物群系一套天空渐变 + 云 + 太阳/月亮贴片。
 */

import * as THREE from "three";
import { particleTexture } from "./textures.js";

/* ---------------- 天空穹顶（渐变 shader） ---------------- */
export function makeSkyDome(top, horizon) {
  const geo = new THREE.SphereGeometry(760, 24, 14);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color(top) },
      bot: { value: new THREE.Color(horizon) }
    },
    vertexShader: `
      varying vec3 vPos;
      void main() { vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec3 vPos; uniform vec3 top; uniform vec3 bot;
      void main() {
        float h = clamp(vPos.y / 500.0 * 0.5 + 0.5, 0.0, 1.0);
        vec3 c = mix(bot, top, pow(h, 0.85));
        gl_FragColor = vec4(c, 1.0);
      }`
  });
  return new THREE.Mesh(geo, mat);
}

/* ---------------- 云朵（多层 sprite 群） ---------------- */
export function makeClouds(count, color = "#ffffff", opacity = 0.6, spread = 500, yMin = 70, yMax = 180) {
  const group = new THREE.Group();
  const mat = new THREE.SpriteMaterial({
    map: cloudTexture(), color, transparent: true, opacity, depthWrite: false, fog: false
  });
  for (let i = 0; i < count; i++) {
    const s = new THREE.Sprite(mat);
    const scale = 60 + Math.random() * 130;
    s.scale.set(scale, scale * 0.42, 1);
    s.position.set((Math.random() - 0.5) * spread * 2, yMin + Math.random() * (yMax - yMin), -120 - Math.random() * 300);
    group.add(s);
  }
  return group;
}

let _cloudTex = null;
function cloudTexture() {
  if (_cloudTex) return _cloudTex;
  const c = document.createElement("canvas"); c.width = 256; c.height = 128;
  const x = c.getContext("2d");
  for (let i = 0; i < 26; i++) {
    const px = 40 + Math.random() * 176, py = 50 + Math.random() * 40;
    const r = 18 + Math.random() * 34;
    const g = x.createRadialGradient(px, py, 2, px, py, r);
    g.addColorStop(0, "rgba(255,255,255,0.75)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
  }
  _cloudTex = new THREE.CanvasTexture(c);
  return _cloudTex;
}

/* ---------------- 远景山峦剪影（2 层视差） ---------------- */
export function makeHills(color, y, depth, amp, freq, seedOff = 0) {
  const geo = new THREE.BufferGeometry();
  const verts = [];
  const index = [];
  const x0 = -600, x1 = 600, step = 12;
  const n = Math.floor((x1 - x0) / step) + 1;
  // 每个脊点配一个谷底点 → 规整三角条带
  for (let i = 0; i < n; i++) {
    const x = x0 + i * step;
    const h = y + Math.sin(x * freq + seedOff) * amp + Math.sin(x * freq * 2.7 + seedOff * 2) * amp * 0.4;
    verts.push(x, h, depth, x, y - 90, depth);
    if (i < n - 1) {
      const a = i * 2;
      index.push(a, a + 2, a + 1, a + 2, a + 3, a + 1);
    }
  }
  geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  geo.setIndex(index);
  const mat = new THREE.MeshBasicMaterial({ color, fog: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return mesh;
}

/* ---------------- 环境粒子（雪 / 余烬 / 萤光 / 雨林飞絮） ---------------- */
export class AmbientParticles {
  constructor(count, color, opts = {}) {
    this.count = count;
    this.opts = opts;
    const geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(count * 3);
    this.vel = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      this.pos[i * 3] = (Math.random() - 0.5) * 90;
      this.pos[i * 3 + 1] = Math.random() * 30;
      this.pos[i * 3 + 2] = (Math.random() - 0.5) * 40;
      this.vel[i * 3] = (Math.random() - 0.5) * (opts.wind || 0.5);
      this.vel[i * 3 + 1] = -(0.4 + Math.random() * (opts.fall || 1.2)) * (opts.rise ? -1 : 1);
      this.vel[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    const mat = new THREE.PointsMaterial({
      color, size: opts.size || 0.22, map: particleTexture(), transparent: true,
      opacity: opts.opacity || 0.8, depthWrite: false, blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
  }

  update(dt, camX) {
    const p = this.pos, v = this.vel;
    for (let i = 0; i < this.count; i++) {
      p[i * 3] += v[i * 3] * dt * 2;
      p[i * 3 + 1] += v[i * 3 + 1] * dt * 2;
      p[i * 3 + 2] += v[i * 3 + 2] * dt * 2;
      // 回绕：始终围绕相机 x
      const wx = p[i * 3] - camX;
      if (wx > 45) p[i * 3] -= 90; else if (wx < -45) p[i * 3] += 90;
      if (p[i * 3 + 1] < -4) p[i * 3 + 1] = 26 + Math.random() * 6;
      if (p[i * 3 + 1] > 32) p[i * 3 + 1] = 0;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
  }
}

/* ---------------- 组装群系环境 ---------------- */
export function applyBiome(scene, biome) {
  // 清掉旧环境
  const old = scene.getObjectByName("env");
  if (old) {
    old.traverse(o => { o.geometry && o.geometry.dispose(); });
    scene.remove(old);
  }
  const env = new THREE.Group();
  env.name = "env";

  const sky = makeSkyDome(biome.sky[0], biome.sky[1]);
  env.add(sky);

  const cloudColor = biome.id === "neon" ? "#8a7ad0" : biome.id === "volcano" ? "#4a3028" : "#ffffff";
  env.add(makeClouds(biome.id === "neon" ? 10 : 14, cloudColor, biome.id === "neon" ? 0.4 : 0.55, 420));

  // 两层远山（视差由 game 移动实现：far 层动 0.2x，near 层 0.45x）
  // 颜色从天空地平色向雾色过渡，保证与天穹衔接自然
  const horizon = new THREE.Color(biome.sky[1]);
  const fogC = new THREE.Color(biome.fog);
  const groundC = new THREE.Color(biome.ground);
  const farCol = horizon.clone().lerp(fogC, 0.62);
  const nearCol = fogC.clone().lerp(groundC, 0.45);
  const hillFar = makeHills(farCol.getStyle(), 6, -190, 14, 0.012, 3.1);
  const hillNear = makeHills(nearCol.getStyle(), 2, -120, 9, 0.02, 7.7);
  hillFar.name = "hillFar"; hillNear.name = "hillNear";
  env.add(hillFar); env.add(hillNear);

  scene.add(env);

  // 雾与光照
  scene.fog = new THREE.Fog(biome.fog, biome.fogNear, biome.fogFar);
  scene.background = null;

  // 太阳/主光
  const sun = new THREE.DirectionalLight(biome.sun, biome.sunIntensity);
  sun.position.set(-28, 46, 34);
  sun.name = "sun";
  scene.add(sun);

  const hemi = new THREE.HemisphereLight(biome.sky[1], biome.ground, biome.ambientIntensity * 0.9);
  hemi.name = "hemi";
  scene.add(hemi);

  const amb = new THREE.AmbientLight(biome.ambient, biome.ambientIntensity * 0.5);
  amb.name = "amb";
  scene.add(amb);

  return env;
}

function shade(hex, amt) {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, amt);
  return c.getStyle();
}

export default { applyBiome, makeSkyDome, makeClouds, makeHills, AmbientParticles };
