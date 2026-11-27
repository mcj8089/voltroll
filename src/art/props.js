/**
 * VOLTROLL · 场景道具工厂：树（阔叶/棕榈/杉/枯木/霓虹柱）、树桩平台、
 * 木箱、尖刺、金币、宝石、终点旗、车库木屋。全部程序化建模 + 纹理细节。
 */

import * as THREE from "three";
import { barkTexture, woodTexture, leafTexture, coinFaceTexture } from "./textures.js";

const _mats = {};

function leafMat(color) {
  if (!_mats["leaf" + color]) {
    _mats["leaf" + color] = new THREE.MeshStandardMaterial({
      map: leafTexture(color), transparent: true, alphaTest: 0.4,
      side: THREE.DoubleSide, roughness: 0.9
    });
  }
  return _mats["leaf" + color];
}
function barkMat() {
  if (!_mats.bark) _mats.bark = new THREE.MeshStandardMaterial({ map: barkTexture(), roughness: 0.95 });
  return _mats.bark;
}
function woodMat() {
  if (!_mats.wood) _mats.wood = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.88 });
  return _mats.wood;
}

/* ================= 树 ================= */

/** 雨林阔叶树：弯曲树干 + 3 层叶团 */
export function treeBroadleaf(color, scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.3, 3.4, 8), barkMat());
  trunk.position.y = 1.7;
  trunk.rotation.z = (Math.random() - 0.5) * 0.24;
  trunk.castShadow = true;
  g.add(trunk);
  // 枝干
  for (let i = 0; i < 2; i++) {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 1.4, 6), barkMat());
    br.position.set((Math.random() - 0.5) * 0.8, 2.4 + i * 0.5, (Math.random() - 0.5) * 0.8);
    br.rotation.z = (Math.random() - 0.5) * 1.4;
    br.rotation.x = (Math.random() - 0.5) * 1.2;
    g.add(br);
  }
  // 叶团（噪声置换球，双层）
  const lm = leafMat(color);
  for (let i = 0; i < 3; i++) {
    const geo = new THREE.IcosahedronGeometry(1.15 - i * 0.22, 1);
    // 顶点扰动 → 有机的叶团
    const pos = geo.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const n = 0.82 + Math.random() * 0.36;
      pos.setXYZ(v, pos.getX(v) * n, pos.getY(v) * n, pos.getZ(v) * n);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, lm);
    m.position.set((Math.random() - 0.5) * 0.7, 3.1 + i * 0.75, (Math.random() - 0.5) * 0.7);
    m.castShadow = true;
    g.add(m);
  }
  g.scale.setScalar(scale * (0.8 + Math.random() * 0.5));
  g.rotation.y = Math.random() * Math.PI * 2;
  return g;
}

/** 棕榈（沙漠绿洲） */
export function treePalm(scale = 1) {
  const g = new THREE.Group();
  const curvePts = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    curvePts.push(new THREE.Vector3(Math.sin(t * 1.2) * 0.5, t * 3.6, 0));
  }
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePts), 10, 0.14, 7), barkMat());
  trunk.castShadow = true;
  g.add(trunk);
  const lm = leafMat("#5a8a3a");
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.5, 6, 1), lm);
    // 弯叶：顶点下垂
    const pos = leaf.geometry.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const x = pos.getX(v);
      pos.setY(v, pos.getY(v) - Math.pow((x + 1.1) / 2.2, 2) * 0.9);
    }
    leaf.position.set(Math.cos(a) * 1.0, 3.6, Math.sin(a) * 1.0);
    leaf.rotation.y = -a + Math.PI / 2;
    leaf.rotation.z = -0.4;
    leaf.castShadow = true;
    g.add(leaf);
  }
  g.scale.setScalar(scale * (0.85 + Math.random() * 0.35));
  return g;
}

/** 杉树（冰原） */
export function treePine(color, scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 1.6, 7), barkMat());
  trunk.position.y = 0.8;
  g.add(trunk);
  const lm = leafMat(color);
  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.2 - i * 0.3, 1.5, 9), lm);
    cone.position.y = 1.7 + i * 0.95;
    cone.castShadow = true;
    g.add(cone);
  }
  // 雪盖
  const snow = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.8, 9),
    new THREE.MeshStandardMaterial({ color: "#eef6ff", roughness: 0.6 }));
  snow.position.y = 4.15;
  g.add(snow);
  g.scale.setScalar(scale * (0.8 + Math.random() * 0.5));
  return g;
}

/** 枯木（火山） */
export function treeDead(scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.34, 3.0, 7), barkMat());
  trunk.position.y = 1.5;
  trunk.castShadow = true;
  g.add(trunk);
  for (let i = 0; i < 3; i++) {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 1.1, 5), barkMat());
    br.position.set((Math.random() - 0.5) * 0.5, 2.0 + i * 0.5, (Math.random() - 0.5) * 0.5);
    br.rotation.z = (Math.random() > 0.5 ? 1 : -1) * (0.7 + Math.random() * 0.5);
    g.add(br);
  }
  g.scale.setScalar(scale * (0.7 + Math.random() * 0.5));
  return g;
}

/** 霓虹光柱树（霓虹峡谷） */
export function treeNeon(color, scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 2.6, 6),
    new THREE.MeshStandardMaterial({ color: "#22283e", metalness: 0.7, roughness: 0.4 }));
  trunk.position.y = 1.3;
  g.add(trunk);
  const glowMat = new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: 1.5, transparent: true, opacity: 0.85
  });
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55 - i * 0.1, 0.05, 8, 18), glowMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.9 + i * 0.55;
    g.add(ring);
  }
  const top = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), glowMat);
  top.position.y = 4.3;
  g.add(top);
  g.scale.setScalar(scale * (0.85 + Math.random() * 0.4));
  return g;
}

/* ================= 游戏道具 ================= */

/** 树桩平台（可站立）：木桩 + 年轮顶 + 树皮边 */
export function stumpPlatform(r, h) {
  const g = new THREE.Group();
  const side = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.06, h, 18, 1, false), barkMat());
  side.position.y = h / 2;
  side.castShadow = true;
  side.receiveShadow = true;
  g.add(side);
  const topMat = new THREE.MeshStandardMaterial({ map: woodTexture("#c9a266", "#9a7440"), roughness: 0.85 });
  const top = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.1, 18), topMat);
  top.position.y = h + 0.05;
  top.receiveShadow = true;
  g.add(top);
  // 根部出土
  const root = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.18, r * 1.3, 0.24, 18), barkMat());
  root.position.y = 0.1;
  g.add(root);
  return g;
}

/** 木箱（可撞碎） */
export function crate(s = 1.15) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ map: woodTexture("#9a7440", "#6e5130"), roughness: 0.9 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(s, s, s * 0.9), m);
  box.position.y = s / 2;
  box.castShadow = true;
  box.receiveShadow = true;
  g.add(box);
  // 铁角包边
  const edge = new THREE.MeshStandardMaterial({ color: "#5a5e66", metalness: 0.8, roughness: 0.4 });
  [[0, 0], [0, 1]].forEach(([ox]) => {
    [-1, 1].forEach(sz => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(s * 1.02, 0.09, 0.06), edge);
      bar.position.set(0, ox ? s - 0.06 : 0.06, sz * s * 0.46);
      g.add(bar);
    });
  });
  [-1, 1].forEach(sx => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.09, s * 1.02, 0.06), edge);
    bar.position.set(sx * s * 0.46, s / 2, s * 0.46);
    g.add(bar);
  });
  return g;
}

/** 尖刺陷阱 */
export function spikes(n = 4) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(n * 0.62, 0.18, 1.1),
    new THREE.MeshStandardMaterial({ color: "#3c4048", metalness: 0.7, roughness: 0.5 }));
  base.position.y = 0.09;
  g.add(base);
  const spikeMat = new THREE.MeshStandardMaterial({ color: "#b9bfc9", metalness: 0.95, roughness: 0.25 });
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 2; j++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.62, 8), spikeMat);
      sp.position.set(-n * 0.31 + 0.31 + i * 0.62, 0.44, -0.25 + j * 0.5);
      sp.castShadow = true;
      g.add(sp);
    }
  }
  return g;
}

/** 金币 */
let _coinGeo = null, _coinMat = null;
export function coin() {
  if (!_coinGeo) _coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 20);
  if (!_coinMat) {
    _coinMat = new THREE.MeshStandardMaterial({
      map: coinFaceTexture(), metalness: 0.55, roughness: 0.3,
      emissive: "#c98f18", emissiveIntensity: 0.85
    });
  }
  const m = new THREE.Mesh(_coinGeo, _coinMat);
  m.rotation.x = Math.PI / 2;
  const g = new THREE.Group();
  g.add(m);
  return g;
}

/** 宝石 */
let _gemGeo = null;
export function gem(color = "#3ee0ff") {
  if (!_gemGeo) _gemGeo = new THREE.OctahedronGeometry(0.42);
  const mat = new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: 0.9, metalness: 0.4, roughness: 0.1,
    transparent: true, opacity: 0.92
  });
  const m = new THREE.Mesh(_gemGeo, mat);
  m.position.y = 0.42;
  const g = new THREE.Group();
  g.add(m);
  const light = new THREE.PointLight(color, 0.8, 4, 2);
  light.position.y = 0.42;
  g.add(light);
  return g;
}

/** 终点旗 */
export function goalFlag() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5.4, 8),
    new THREE.MeshStandardMaterial({ color: "#c9cdd4", metalness: 0.85, roughness: 0.3 }));
  pole.position.y = 2.7;
  g.add(pole);
  // 双面旗布
  const flagShape = new THREE.Shape();
  flagShape.moveTo(0, 0); flagShape.lineTo(1.7, 0.24); flagShape.lineTo(1.7, -0.3); flagShape.lineTo(0, -0.62);
  flagShape.closePath();
  const flag = new THREE.Mesh(new THREE.ShapeGeometry(flagShape),
    new THREE.MeshStandardMaterial({ color: "#f2b93c", emissive: "#7a5410", emissiveIntensity: 0.3, side: THREE.DoubleSide }));
  flag.position.set(0.06, 4.9, 0);
  g.add(flag);
  const flag2 = flag.clone();
  flag2.material = new THREE.MeshStandardMaterial({ color: "#1c2a20", side: THREE.DoubleSide });
  flag2.position.set(0.02, 4.85, 0);
  flag2.scale.setScalar(0.98);
  g.add(flag2);
  // 底座
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 0.3, 12),
    new THREE.MeshStandardMaterial({ color: "#3c4048", metalness: 0.6, roughness: 0.5 }));
  base.position.y = 0.15;
  g.add(base);
  return g;
}

/** 起点车库木屋 */
export function garageHut() {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ map: (() => {
    // 复用 textures.js 的 garageWallTexture
    return _mats.garageWall || (_mats.garageWall = (() => {
      const c = document.createElement("canvas"); c.width = 256; c.height = 256;
      const x = c.getContext("2d");
      x.fillStyle = "#6e5136"; x.fillRect(0, 0, 256, 256);
      for (let gy = 0; gy < 8; gy++) {
        x.fillStyle = `rgba(0,0,0,${0.28 - gy * 0.015})`;
        x.fillRect(0, gy * 32, 256, 4);
        x.fillStyle = "rgba(255,220,170,0.1)";
        x.fillRect(0, gy * 32 + 4, 256, 3);
      }
      for (let i = 0; i < 300; i++) {
        x.fillStyle = `rgba(30,18,8,${0.05 + Math.random() * 0.14})`;
        x.fillRect(Math.random() * 256, Math.random() * 256, Math.random() * 3, Math.random() * 3);
      }
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })());
  })(), roughness: 0.9 });

  // 主屋体
  const hall = new THREE.Mesh(new THREE.BoxGeometry(8.6, 4.2, 7.4), wallMat);
  hall.position.set(0, 2.1, -5.6);
  hall.castShadow = true;
  g.add(hall);
  // 屋檐棚顶（斜板）
  const roof = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.3, 4.6), woodMat());
  roof.position.set(0, 4.35, -3.6);
  roof.rotation.x = 0.1;
  roof.castShadow = true;
  g.add(roof);
  // 支撑柱
  [-4.0, -1.4, 1.4, 4.0].forEach(px => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 4.3, 8), woodMat());
    post.position.set(px, 2.15, -1.9);
    post.castShadow = true;
    g.add(post);
  });
  // 屋檐横梁
  const beam = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.24, 0.3), woodMat());
  beam.position.set(0, 4.28, -1.95);
  g.add(beam);
  // GARAGE 招牌
  const sign = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.66, 0.14), woodMat());
  sign.position.set(0, 3.6, -1.8);
  g.add(sign);
  const signText = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.5),
    new THREE.MeshBasicMaterial({ map: signTexture("GARAGE"), transparent: true }));
  signText.position.set(0, 3.6, -1.71);
  g.add(signText);
  // 货架杂物（油桶/轮胎堆/工具箱）
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.9, 12),
    new THREE.MeshStandardMaterial({ color: "#a83626", metalness: 0.5, roughness: 0.5 }));
  barrel.position.set(-3.4, 0.45, -2.4);
  barrel.castShadow = true;
  g.add(barrel);
  const barrel2 = barrel.clone(); barrel2.position.set(-2.7, 0.45, -2.5); g.add(barrel2);
  const barrel3 = barrel.clone(); barrel3.position.set(-3.05, 1.35, -2.45); barrel3.rotation.y = 0.5; g.add(barrel3);
  for (let i = 0; i < 3; i++) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.2, 8, 16),
      new THREE.MeshStandardMaterial({ color: "#1f1f23", roughness: 0.95 }));
    tire.rotation.x = Math.PI / 2;
    tire.position.set(3.3, 0.22 + i * 0.4, -2.3);
    tire.castShadow = true;
    g.add(tire);
  }
  const toolRack = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 0.4),
    new THREE.MeshStandardMaterial({ color: "#b03a2a", metalness: 0.4, roughness: 0.6 }));
  toolRack.position.set(2.4, 0.4, -5.0);
  g.add(toolRack);
  return g;
}

let _signCache = {};
function signTexture(text) {
  if (_signCache[text]) return _signCache[text];
  const c = document.createElement("canvas"); c.width = 512; c.height = 96;
  const x = c.getContext("2d");
  x.clearRect(0, 0, 512, 96);
  x.font = "900 64px Georgia, serif";
  x.textAlign = "center"; x.textBaseline = "middle";
  x.fillStyle = "rgba(30,18,8,0.85)";
  x.fillText(text, 258, 52);
  x.fillStyle = "#d8c8a8";
  x.fillText(text, 256, 50);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  _signCache[text] = t;
  return t;
}

export default { treeBroadleaf, treePalm, treePine, treeDead, treeNeon, stumpPlatform, crate, spikes, coin, gem, goalFlag, garageHut };
