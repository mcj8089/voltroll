/**
 * VOLTROLL · 关卡生成器
 * 种子化地形（可复现）+ 障碍/金币布置 + 碰撞体列表 + 群系植被布景。
 * 地形为一维高度场 h(x)：起点/终点平地，中段起伏 + 深沟。
 */

import * as THREE from "three";
import { LEVELS } from "../../config/levels.js";
import { groundTexture, cliffTexture } from "../art/textures.js";
import { treeBroadleaf, treePalm, treePine, treeDead, treeNeon, stumpPlatform, crate, spikes, coin, gem, goalFlag, garageHut } from "../art/props.js";

/* ---- 种子随机 ---- */
function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---- 地形高度函数（由关卡参数 + 平滑噪声构成） ---- */
function makeHeightFn(level) {
  const rnd = mulberry(level.seed);
  const { amp, freq, rough, gaps } = level.terrain;
  const flatStart = 26;         // 起点平地长度
  const flatEnd = 14;           // 终点平地长度
  // 预生成深沟位置
  const gapList = [];
  for (let i = 0; i < gaps; i++) {
    gapList.push({ x: flatStart + 40 + rnd() * (level.goal - flatStart - flatEnd - 80), w: 4.5 + rnd() * 2.6, d: 6 + rnd() * 4 });
  }
  const phases = [rnd() * 100, rnd() * 100, rnd() * 100];

  return function h(x) {
    // 起终点平地 + 渐变过渡
    const startX = flatStart, endX = level.goal - flatEnd;
    let blend = 1;
    if (x < startX) blend = 0;
    else if (x < startX + 12) blend = (x - startX) / 12;
    else if (x > endX) blend = Math.max(0, 1 - (x - endX) / 12);

    let hgt = 0;
    hgt += Math.sin(x * freq + phases[0]) * amp;
    hgt += Math.sin(x * freq * 2.3 + phases[1]) * amp * 0.36 * rough;
    hgt += Math.sin(x * freq * 5.1 + phases[2]) * amp * 0.14 * rough;
    hgt *= blend;

    // 深沟（v 形凹槽）
    for (const g of gapList) {
      const d = Math.abs(x - g.x);
      if (d < g.w) hgt -= g.d * Math.pow(Math.cos(d / g.w * Math.PI / 2), 1.6);
    }
    return hgt;
  };
}

export class Level {
  constructor(levelId) {
    this.level = LEVELS[levelId - 1];
    this.biome = null;             // 由 game 注入 biome 配置
    this.heightFn = makeHeightFn(this.level);
    this.colliders = [];           // { kind, x, y, r | w, h, dead }
    this.pickups = [];             // { kind:'coin'|'gem', x, y, mesh, taken }
    this.group = new THREE.Group();
    this.decor = new THREE.Group();
    this.group.add(this.decor);
    this.hillPhase = 0;
  }

  h(x) { return this.heightFn(x); }

  build(scene, biome) {
    this.biome = biome;
    const L = this.level;
    const rnd = mulberry(L.seed ^ 0x5f5f);
    const xEnd = L.goal + 30;
    const x0 = -20;

    /* ---- 地形带状网格（顶面草地 + 前崖壁岩层，双材质分离） ---- */
    const step = 1.0;
    const zBack = -16, zFront = 7.5;
    const topPos = [], topUv = [], topCol = [], topIdx = [];
    const cliffPos = [], cliffUv = [], cliffCol = [], cliffIdx = [];
    const topColor = new THREE.Color(biome.ground);
    const sideColor = new THREE.Color(biome.cliff);

    for (let x = x0; x < xEnd; x += step) {
      const h0 = this.h(x), h1 = this.h(x + step);
      const h0b = h0 - 3.5, h1b = h1 - 3.5;
      // 顶面 quad
      let b = topPos.length / 3;
      topPos.push(x, h0, zBack, x + step, h1, zBack, x + step, h1, zFront, x, h0, zFront);
      for (let k = 0; k < 4; k++) {
        const shade = k === 0 || k === 3 ? 1 : 0.88;
        topCol.push(topColor.r * shade, topColor.g * shade, topColor.b * shade);
      }
      topUv.push(x / 6, 0, (x + step) / 6, 0, (x + step) / 6, 2.2, x / 6, 2.2);
      topIdx.push(b, b + 2, b + 1, b, b + 3, b + 2);
      // 前崖壁 quad
      b = cliffPos.length / 3;
      cliffPos.push(x, h0, zFront, x + step, h1, zFront, x + step, h1b, zFront, x, h0b, zFront);
      for (let k = 0; k < 4; k++) {
        const shade = k < 2 ? 1 : 0.5;
        cliffCol.push(sideColor.r * shade, sideColor.g * shade, sideColor.b * shade);
      }
      cliffUv.push(x / 9, 1, (x + step) / 9, 1, (x + step) / 9, 0, x / 9, 0);
      cliffIdx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const groundMap = groundTexture(biome.id, biome.ground, biome.dirt).clone();
    groundMap.needsUpdate = true;
    groundMap.wrapS = groundMap.wrapT = THREE.RepeatWrapping;
    const topGeo = new THREE.BufferGeometry();
    topGeo.setAttribute("position", new THREE.Float32BufferAttribute(topPos, 3));
    topGeo.setAttribute("uv", new THREE.Float32BufferAttribute(topUv, 2));
    topGeo.setAttribute("color", new THREE.Float32BufferAttribute(topCol, 3));
    topGeo.setIndex(topIdx);
    topGeo.computeVertexNormals();
    this.terrain = new THREE.Mesh(topGeo, new THREE.MeshStandardMaterial({ map: groundMap, vertexColors: true, roughness: 0.94, metalness: 0.02 }));
    this.terrain.receiveShadow = true;
    this.group.add(this.terrain);

    const cliffMap = cliffTexture(biome.cliff).clone();
    cliffMap.needsUpdate = true;
    cliffMap.wrapS = cliffMap.wrapT = THREE.RepeatWrapping;
    const cliffGeo = new THREE.BufferGeometry();
    cliffGeo.setAttribute("position", new THREE.Float32BufferAttribute(cliffPos, 3));
    cliffGeo.setAttribute("uv", new THREE.Float32BufferAttribute(cliffUv, 2));
    cliffGeo.setAttribute("color", new THREE.Float32BufferAttribute(cliffCol, 3));
    cliffGeo.setIndex(cliffIdx);
    cliffGeo.computeVertexNormals();
    this.cliff = new THREE.Mesh(cliffGeo, new THREE.MeshStandardMaterial({ map: cliffMap, vertexColors: true, roughness: 0.96 }));
    this.group.add(this.cliff);

    /* ---- 起点车库 ---- */
    const hut = garageHut();
    hut.position.set(4, this.h(4) + 0.02, 0);
    this.group.add(hut);

    /* ---- 终点旗 ---- */
    const flag = goalFlag();
    flag.position.set(L.goal, this.h(L.goal) + 0.02, 0);
    this.group.add(flag);
    // 终点彩带门柱
    [-3.4, 3.4].forEach(dz => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 6.4, 8),
        new THREE.MeshStandardMaterial({ color: "#c93a2a", roughness: 0.5 }));
      post.position.set(L.goal, this.h(L.goal) + 3.2, dz);
      this.group.add(post);
    });
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.3),
      new THREE.MeshStandardMaterial({ color: "#f2b93c", emissive: "#6a4a0c", emissiveIntensity: 0.35, side: THREE.DoubleSide }));
    banner.position.set(L.goal, this.h(L.goal) + 5.6, 0);
    this.group.add(banner);

    /* ---- 障碍与道具 ---- */
    const span = L.goal - 34;
    const place = (count, fn) => {
      for (let i = 0; i < count; i++) {
        const x = 34 + (i + rnd() * 0.7) / count * span;
        fn(x, rnd);
      }
    };

    // 树桩平台（成串）：可站立圆台
    const stumpCount = Math.round(L.density.stumps * span / 100);
    place(stumpCount, (x, r) => {
      const baseH = this.h(x);
      const isHigh = r() > 0.55;
      const radius = 1.6 + r() * 1.7;
      const hgt = isHigh ? 2.2 + r() * 2.8 : 1.0 + r() * 1.2;
      const m = stumpPlatform(radius, hgt);
      m.position.set(x, baseH, (r() - 0.5) * 1.2);
      this.group.add(m);
      this.colliders.push({ kind: "stump", x, y: baseH + hgt, r: radius * 0.94, dead: false });
      // 桩顶金币串
      if (r() > 0.4) {
        const n = 2 + Math.floor(r() * 4);
        for (let k = 0; k < n; k++) {
          this.addCoin(x - (n - 1) * 0.55 + k * 1.1, baseH + hgt + 1.1, 0, r);
        }
      }
    });

    // 木箱（可撞碎 / 可垫脚）
    const crateCount = Math.round(L.density.crates * span / 100);
    place(crateCount, (x, r) => {
      const baseH = this.h(x);
      const stack = r() > 0.6 ? 2 : 1;
      for (let s = 0; s < stack; s++) {
        const m = crate(1.15);
        m.position.set(x + s * 0.04, baseH + s * 1.15, 0);
        this.group.add(m);
      }
      this.colliders.push({ kind: "crate", x, y: baseH, w: 1.15, h: 1.15 * stack, mesh: this.group.children[this.group.children.length - 1], dead: false });
      if (r() > 0.5) this.addCoin(x, baseH + 1.15 * stack + 1.0, 0, r);
    });

    // 尖刺
    const spikeCount = Math.round(L.density.spikes * span / 100);
    place(spikeCount, (x, r) => {
      const baseH = this.h(x);
      const m = spikes(4);
      m.position.set(x, baseH, 0);
      this.group.add(m);
      this.colliders.push({ kind: "spike", x, y: baseH, w: 2.4, h: 0.8, dead: false });
    });

    // 宝石
    const gemCount = Math.round(L.density.gems * span / 100) + 1;
    place(gemCount, (x, r) => {
      const baseH = this.h(x);
      const high = r() > 0.5;
      const gy = this._liftOverColliders(x, baseH + (high ? 3.4 + r() * 2 : 1.3));
      if (gy == null) return;
      const m = gem(biome.neon ? "#ff3d8b" : "#3ee0ff");
      m.position.set(x, gy, 0);
      this.group.add(m);
      this.pickups.push({ kind: "gem", x, y: gy, mesh: m, taken: false });
    });

    // 金币（地面轨迹串 + 抛物线串）
    const coinCount = Math.round(L.density.coins * span / 100);
    for (let i = 0; i < coinCount; i++) {
      const x = 34 + (i + rnd() * 0.6) / coinCount * span;
      const style = rnd();
      if (style < 0.45) {
        // 直线串
        const n = 3 + Math.floor(rnd() * 4);
        const baseH = this.h(x);
        for (let k = 0; k < n; k++) this.addCoin(x + k * 1.15, this.h(x + k * 1.15) + 1.15, 0, rnd);
      } else {
        // 抛物线串（引导跳跃）
        const n = 5 + Math.floor(rnd() * 3);
        const baseH = this.h(x);
        const peak = 2.6 + rnd() * 2;
        for (let k = 0; k < n; k++) {
          const t = k / (n - 1);
          this.addCoin(x + (t - 0.5) * n * 0.9, baseH + 1.1 + Math.sin(t * Math.PI) * peak, 0, rnd);
        }
      }
    }

    /* ---- 群系植被布景（前景 z>5 与背景 z<-7，不参与碰撞） ---- */
    this._decorTrees(scene, biome, rnd, xEnd);
    scene.add(this.group);
  }

  addCoin(x, y, z, rnd) {
    const adj = this._liftOverColliders(x, y);
    if (adj == null) return;              // 尖刺等危险位置 → 放弃该币
    y = adj;
    const m = coin();
    m.position.set(x, y, z);
    this.group.add(m);
    this.pickups.push({ kind: "coin", x, y, mesh: m, taken: false });
  }

  /** 若拾取点陷入障碍物内部：树墩/木箱 → 抬升到顶面上方；尖刺 → 返回 null 丢弃 */
  _liftOverColliders(x, y) {
    for (const c of this.colliders) {
      if (c.dead) continue;
      if (c.kind === "stump") {
        if (Math.abs(x - c.x) < c.r + 0.35 && y < c.y + 0.35) y = c.y + 1.1;
      } else if (c.kind === "crate") {
        const top = c.y + c.h;
        if (Math.abs(x - c.x) < c.w * 0.72 + 0.35 && y < top + 0.3) y = top + 1.0;
      } else if (c.kind === "spike") {
        if (Math.abs(x - c.x) < c.w * 0.6 && y < c.y + c.h + 0.5) return null;
      }
    }
    return y;
  }

  _decorTrees(scene, biome, rnd, xEnd) {
    const mkTree = (biomeId, flora) => {
      switch (biomeId) {
        case "rainforest": return treeBroadleaf(flora[Math.floor(rnd() * flora.length)]);
        case "desert": return rnd() > 0.4 ? treePalm() : treeBroadleaf(flora[0], 0.8);
        case "glacier": return treePine(flora[Math.floor(rnd() * flora.length)]);
        case "volcano": return treeDead();
        case "neon": return treeNeon(flora[Math.floor(rnd() * flora.length)]);
      }
    };
    const count = Math.min(140, Math.floor(xEnd / 6));
    for (let i = 0; i < count; i++) {
      const x = rnd() * (xEnd + 40) - 30;
      const back = rnd() > 0.32;
      const tree = mkTree(biome.id, biome.flora);
      if (!tree) continue;
      const groundY = this.h(x);
      const z = back ? -7 - rnd() * 8 : 5.5 + rnd() * 2.2;
      tree.position.set(x, z < -6 ? groundY - 1.4 - rnd() * 2 : groundY + 0.1, z);
      if (back) tree.scale.multiplyScalar(1.15 + rnd() * 0.5);
      this.decor.add(tree);
    }
    // 岩石点缀
    for (let i = 0; i < Math.floor(count / 3); i++) {
      const x = rnd() * (xEnd + 30) - 20;
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.4 + rnd() * 1.1, 0),
        new THREE.MeshStandardMaterial({ color: biome.cliff, roughness: 0.95 }));
      const pos = rock.geometry.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const n = 0.8 + Math.random() * 0.4;
        pos.setXYZ(v, pos.getX(v) * n, pos.getY(v) * n * 0.7, pos.getZ(v) * n);
      }
      rock.geometry.computeVertexNormals();
      rock.position.set(x, this.h(x) + 0.1, rnd() > 0.5 ? 5.8 + rnd() * 1.6 : -6 - rnd() * 6);
      rock.castShadow = true;
      this.decor.add(rock);
    }
  }

  /** 支撑高度：地形与圆台/木箱取最高 */
  supportAt(x, halfLen = 0) {
    let s = -Infinity;
    for (let dx = -halfLen; dx <= halfLen; dx += halfLen || 1) {
      s = Math.max(s, this.h(x + dx));
    }
    for (const c of this.colliders) {
      if (c.dead) continue;
      if (c.kind === "stump") {
        if (Math.abs(x - c.x) <= c.r) s = Math.max(s, c.y);
      } else if (c.kind === "crate") {
        if (Math.abs(x - c.x) <= c.w * 0.62) s = Math.max(s, c.y + c.h);
      }
    }
    return s;
  }

  update(dt, t) {
    // 金币/宝石旋转漂浮
    for (const p of this.pickups) {
      if (p.taken) continue;
      p.mesh.rotation.y = t * 2.4 + p.x;
      p.mesh.position.y = p.y + Math.sin(t * 2.2 + p.x * 1.3) * 0.12;
    }
  }

  dispose(scene) {
    this.group.traverse(o => {
      if (o.geometry) o.geometry.dispose();
    });
    scene.remove(this.group);
  }
}

export default Level;
