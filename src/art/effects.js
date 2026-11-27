/**
 * VOLTROLL · 特效系统
 * 粒子池：车轮尘土、尾气、金币爆闪、撞击碎屑、氮气火焰、变形能量环。
 * 单个 THREE.Points 大池管理，零 GC 压力。
 */

import * as THREE from "three";
import { particleTexture } from "./textures.js";

const MAX = 420;

class Effects {
  constructor(scene) {
    this.scene = scene;
    const geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(MAX * 3);
    this.col = new Float32Array(MAX * 3);
    this.data = [];
    for (let i = 0; i < MAX; i++) {
      this.data.push({ life: 0, ttl: 1, vx: 0, vy: 0, vz: 0, size: 1, grav: 0, drag: 1 });
      this.pos[i * 3 + 1] = -999;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(this.col, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.5, map: particleTexture(), transparent: true, depthWrite: false,
      vertexColors: true, opacity: 0.9, sizeAttenuation: true
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.cursor = 0;
  }

  _emit(x, y, z, vx, vy, vz, ttl, size, color, grav = 0, drag = 0.99) {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % MAX;
    const d = this.data[i];
    d.life = ttl; d.ttl = ttl;
    d.vx = vx; d.vy = vy; d.vz = vz;
    d.size = size; d.grav = grav; d.drag = drag;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    const c = new THREE.Color(color);
    this.col[i * 3] = c.r; this.col[i * 3 + 1] = c.g; this.col[i * 3 + 2] = c.b;
  }

  burst(n, fn) { for (let k = 0; k < n; k++) fn(k); }

  /* ---- 具名特效 ---- */
  dust(x, y, z, intensity = 1) {
    this._emit(x + (Math.random() - 0.5) * 0.6, y + 0.1, z + (Math.random() - 0.5) * 1.4,
      (Math.random() - 0.5) * 1.6, 0.8 + Math.random() * 1.4, (Math.random() - 0.5) * 0.8,
      0.55 + Math.random() * 0.4, 0.5 * intensity, "#b9a684", -0.6, 0.94);
  }

  smoke(x, y, z) {
    this._emit(x, y, z, -1.4 - Math.random(), 1.6 + Math.random(), (Math.random() - 0.5) * 0.4,
      0.7, 0.42, "#5a5a5a", -0.4, 0.95);
  }

  nitroFlame(x, y, z) {
    this._emit(x, y, z, -5 - Math.random() * 3, (Math.random() - 0.3) * 1.2, (Math.random() - 0.5) * 0.8,
      0.3 + Math.random() * 0.2, 0.55, Math.random() > 0.4 ? "#ffdf7e" : "#ff9040", 0, 0.9);
  }

  coinBurst(x, y, z) {
    this.burst(7, () => this._emit(x, y, z,
      (Math.random() - 0.5) * 3.4, 1.5 + Math.random() * 2.6, (Math.random() - 0.5) * 2.4,
      0.45, 0.34, Math.random() > 0.3 ? "#ffe08a" : "#fff6d0", -7, 0.96));
  }

  gemBurst(x, y, z, color = "#3ee0ff") {
    this.burst(12, () => this._emit(x, y, z,
      (Math.random() - 0.5) * 4.4, Math.random() * 3.4, (Math.random() - 0.5) * 3.4,
      0.6, 0.4, color, -6, 0.95));
  }

  crashDebris(x, y, z, power = 1) {
    this.burst(12, () => this._emit(x, y + 0.4, z,
      (Math.random() - 0.5) * 7 * power, 2 + Math.random() * 4.4 * power, (Math.random() - 0.5) * 4 * power,
      0.5 + Math.random() * 0.3, 0.3, Math.random() > 0.5 ? "#8a6a42" : "#5a5a5a", -13, 0.97));
  }

  sparkHit(x, y, z) {
    this.burst(9, () => this._emit(x, y, z,
      (Math.random() - 0.5) * 6, Math.random() * 4, (Math.random() - 0.5) * 3.6,
      0.3, 0.26, Math.random() > 0.4 ? "#ffdf7e" : "#ff7040", -10, 0.95));
  }

  morphRing(x, y, z) {
    this.burst(20, () => {
      const a = Math.random() * Math.PI * 2;
      this._emit(x + Math.cos(a) * 0.5, y, z + Math.sin(a) * 0.5,
        Math.cos(a) * 5.4, 1.6 + Math.random() * 2, Math.sin(a) * 5.4,
        0.42, 0.36, Math.random() > 0.4 ? "#35e0b8" : "#d8fff2", -2, 0.93);
    });
  }

  update(dt) {
    const pos = this.pos, data = this.data;
    for (let i = 0; i < MAX; i++) {
      const d = data[i];
      if (d.life <= 0) continue;
      d.life -= dt;
      if (d.life <= 0) { pos[i * 3 + 1] = -999; continue; }
      d.vy += d.grav * dt;
      const dg = Math.pow(d.drag, dt * 60);
      d.vx *= dg; d.vy *= dg; d.vz *= dg;
      pos[i * 3] += d.vx * dt;
      pos[i * 3 + 1] += d.vy * dt;
      pos[i * 3 + 2] += d.vz * dt;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }
}

export default Effects;
