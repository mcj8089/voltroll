/**
 * VOLTROLL · 怪兽卡车模型（程序化精细建模）
 * 侧 profile 用 Shape+ExtrudeGeometry 拉出真实车形（引擎盖-座舱-货斗），
 * 越野轮 + 独立悬架 + 防滚架 + 排气管 + 保险杠 + 顶灯，绝非方块拼接。
 */

import * as THREE from "three";
import { bodyPaintTexture, tireTexture, blobShadowTexture } from "./textures.js";

function roundedRectShape(pts) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
  s.closePath();
  return s;
}

export function buildTruck() {
  const truck = new THREE.Group();
  truck.name = "truck";

  const paint = new THREE.MeshStandardMaterial({
    map: bodyPaintTexture("#e8e4da", "#f2b93c"),
    metalness: 0.42, roughness: 0.3
  });
  const paintDark = new THREE.MeshStandardMaterial({ color: "#2a2c30", metalness: 0.5, roughness: 0.55 });
  const chrome = new THREE.MeshStandardMaterial({ color: "#c9cdd4", metalness: 0.9, roughness: 0.22 });
  const glass = new THREE.MeshStandardMaterial({
    color: "#9fd8e8", metalness: 0.9, roughness: 0.08, transparent: true, opacity: 0.62
  });
  const rubber = new THREE.MeshStandardMaterial({ map: tireTexture(), color: "#26262a", roughness: 0.92 });
  const lampOn = new THREE.MeshStandardMaterial({ color: "#fff6d8", emissive: "#ffdf8a", emissiveIntensity: 1.4 });
  const amberLamp = new THREE.MeshStandardMaterial({ color: "#ffb340", emissive: "#c97208", emissiveIntensity: 0.9 });

  /* ---- 车身：侧 profile 挤出，跨度 z=2.1 ---- */
  // 轮心在 y=0，车体向上。profile 单位：x 前+，y 上+
  const profile = roundedRectShape([
    [-2.15, 0.42], [-2.3, 0.9],          // 尾部下沿 → 尾门
    [-2.12, 1.28], [-1.15, 1.34],        // 货斗
    [-0.95, 1.98], [-0.05, 2.06],        // 座舱后柱 → 车顶
    [0.52, 1.62], [1.3, 1.5],            // 前挡风斜面 → 引擎盖后
    [2.05, 1.28], [2.3, 0.95],           // 引擎盖 → 头部
    [2.22, 0.42]                          // 前保险杠下
  ]);
  const bodyGeo = new THREE.ExtrudeGeometry(profile, { depth: 1.86, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.09, bevelSegments: 3, steps: 1 });
  bodyGeo.translate(0, 0, -0.93);
  const body = new THREE.Mesh(bodyGeo, paint);
  body.castShadow = true;
  truck.add(body);

  // 座舱玻璃：侧窗两片 + 前挡
  const sideGlass = new THREE.Shape();
  sideGlass.moveTo(-0.88, 1.42); sideGlass.lineTo(-0.02, 1.96); sideGlass.lineTo(0.44, 1.6); sideGlass.lineTo(-0.6, 1.4);
  sideGlass.closePath();
  const sgGeo = new THREE.ExtrudeGeometry(sideGlass, { depth: 1.9, bevelEnabled: false });
  sgGeo.translate(0, 0, -0.95);
  const glassMesh = new THREE.Mesh(sgGeo, glass);
  glassMesh.position.y = 0.02;
  truck.add(glassMesh);

  // 车顶灯架（4 圆灯）
  const rack = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.09, 0.09), paintDark);
  rack.position.set(-0.25, 2.18, 0); truck.add(rack);
  [-0.55, -0.18, 0.18, 0.55].forEach((dx, i) => {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.1, 12), i % 2 ? amberLamp : lampOn);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(-0.25 + dx * 0.001 - dx, 2.14, 0);
    lamp.position.x = -0.25 + dx;
    lamp.position.y = 2.26;
    truck.add(lamp);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 6), paintDark);
    stem.position.set(lamp.position.x, 2.17, 0);
    truck.add(stem);
  });

  // 防滚架（管件）
  const tube = (r, len) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), paintDark);
  const bar1 = tube(0.05, 2.0); bar1.rotation.x = Math.PI / 2; bar1.position.set(-0.9, 1.9, 0); truck.add(bar1);
  const bar2 = tube(0.05, 2.0); bar2.rotation.x = Math.PI / 2; bar2.position.set(0.35, 1.72, 0); truck.add(bar2);
  [[-0.9, 0.93], [-0.9, -0.93]].forEach(([px, pz]) => {
    const post = tube(0.045, 0.5);
    post.position.set(px, 2.0, pz * 0.92);
    truck.add(post);
  });

  // 保险杠 + 绞盘
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 2.1), chrome);
  bumper.position.set(2.3, 0.62, 0); truck.add(bumper);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 2.05), chrome);
  rearBumper.position.set(-2.28, 0.6, 0); truck.add(rearBumper);
  const winch = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.5, 12), paintDark);
  winch.rotation.x = Math.PI / 2; winch.position.set(2.42, 0.78, 0); truck.add(winch);

  // 头灯
  const hlGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.1, 14);
  [-0.62, 0.62].forEach(pz => {
    const hl = new THREE.Mesh(hlGeo, lampOn);
    hl.rotation.z = Math.PI / 2;
    hl.position.set(2.26, 1.05, pz);
    truck.add(hl);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.03, 8, 16), chrome);
    ring.rotation.y = Math.PI / 2;
    ring.position.copy(hl.position);
    truck.add(ring);
  });
  // 尾灯
  [-0.7, 0.7].forEach(pz => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.3),
      new THREE.MeshStandardMaterial({ color: "#ff5030", emissive: "#c02010", emissiveIntensity: 0.9 }));
    tl.position.set(-2.32, 1.05, pz);
    truck.add(tl);
  });

  // 侧排气 + 挡泥板
  [-1, 1].forEach(side => {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.9, 10), chrome);
    pipe.rotation.z = 0.5;
    pipe.position.set(-1.7, 1.15, side * 1.0);
    truck.add(pipe);
    // 挡泥板：环弧
    const fender = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.16, 10, 18, Math.PI), paint);
    fender.position.set(1.55, 0.42, side * 0.98);
    fender.rotation.y = Math.PI / 2;
    truck.add(fender);
    const fender2 = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.16, 10, 18, Math.PI), paint);
    fender2.position.set(-1.0, 0.42, side * 0.98);
    fender2.rotation.y = Math.PI / 2;
    truck.add(fender2);
  });

  // 车贴门牌（侧门描金块）
  [-1, 1].forEach(side => {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.34, 0.03),
      new THREE.MeshStandardMaterial({ color: "#f2b93c", metalness: 0.6, roughness: 0.35 }));
    plate.position.set(0.35, 1.0, side * 1.06);
    truck.add(plate);
    const bolt1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.05), paintDark);
    bolt1.position.set(0.0, 1.0, side * 1.08);
    truck.add(bolt1);
  });

  /* ---- 车轮（4 个，越野大齿胎） ---- */
  const wheelGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.46, 22);
  const wheelPositions = [[1.55, -0.99], [1.55, 0.99], [-1.0, -0.99], [-1.0, 0.99]];
  const wheels = [];
  wheelPositions.forEach(([wx, wz]) => {
    const wheel = new THREE.Group();
    const tire = new THREE.Mesh(wheelGeo, rubber);
    tire.rotation.x = Math.PI / 2;
    tire.castShadow = true;
    wheel.add(tire);
    // 胎齿块
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2;
      const knob = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.3), rubber);
      knob.position.set(Math.cos(a) * 0.52, 0, Math.sin(a) * 0.52);
      knob.rotation.y = -a;
      knob.position.y = 0;
      knob.rotation.x = 0;
      knob.position.set(Math.cos(a) * 0.54, Math.sin(a) * 0.54, 0);
      knob.rotation.z = a + Math.PI / 2;
      wheel.add(knob);
    }
    // 轮毂
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.48, 14), chrome);
    hub.rotation.x = Math.PI / 2;
    wheel.add(hub);
    // 辐条
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.4, 0.05), paintDark);
      spoke.position.set(Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0.24);
      spoke.rotation.z = a + Math.PI / 2;
      wheel.add(spoke);
      const spoke2 = spoke.clone(); spoke2.position.z = -0.24;
      wheel.add(spoke2);
    }
    wheel.position.set(wx, 0.52, wz);
    truck.add(wheel);
    wheels.push(wheel);
  });

  /* ---- 底盘假阴影 ---- */
  const shadowTex = blobShadowTexture();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 3.4),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.06;
  shadow.name = "blobShadow";
  truck.add(shadow);

  truck.userData.wheels = wheels;
  truck.userData.bodyMesh = body;
  return truck;
}

/** 能量球模型：核心球 + 电弧壳 + 内光 */
export function buildBall() {
  const group = new THREE.Group();
  group.name = "ball";

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 28, 20),
    new THREE.MeshStandardMaterial({
      color: "#35e0b8", emissive: "#1a9a80", emissiveIntensity: 0.7,
      metalness: 0.3, roughness: 0.25, transparent: true, opacity: 0.94
    })
  );
  core.castShadow = true;
  group.add(core);

  // 内核亮斑
  const inner = new THREE.Mesh(
    new THREE.SphereGeometry(0.4, 16, 12),
    new THREE.MeshBasicMaterial({ color: "#d8fff2", transparent: true, opacity: 0.85 })
  );
  group.add(inner);

  const light = new THREE.PointLight("#35e0b8", 2.2, 9, 2);
  group.add(light);

  group.userData.core = core;
  group.userData.inner = inner;
  group.userData.light = light;
  return group;
}
