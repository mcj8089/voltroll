/**
 * VOLTROLL · 游戏核心
 * 2.5D 侧向物理：卡车（悬挂/爬坡/撞击掉能）⇄ 能量球（滚动/跳跃）变形玩法。
 * 判定对齐原作：能量归零失败、到达目标米数通关、金币吸附、氮气加速。
 */

import * as THREE from "three";
import { GAME_CONFIG as CFG } from "../../config/game.config.js";
import { save } from "../core/save.js";
import { audio } from "../core/audio.js";
import Effects from "../art/effects.js";
import { buildTruck, buildBall } from "../art/truck.js";
import Level from "./level.js";
import { applyBiome, AmbientParticles } from "../art/scene.js";
import { blobShadowTexture } from "../art/textures.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

export class Game {
  constructor(canvas, ui) {
    this.canvas = canvas;
    this.ui = ui;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = false;   // 用假阴影保证低端机流畅

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(CFG.camera.fov, 1, CFG.camera.near, CFG.camera.far);

    this.effects = new Effects(this.scene);
    this.truck = buildTruck();
    this.ball = buildBall();
    this.ball.visible = false;
    this.scene.add(this.truck, this.ball);

    this.level = null;
    this.ambient = null;
    this.state = "boot";        // boot|menu|ready|running|paused|dying|clear
    this.mode = "truck";        // truck | ball
    this.morphT = 0;            // 变形动画进度
    this.time = 0;
    this.shake = 0;
    this.hitPause = 0;
    this.invuln = 0;
    this.flipTimer = 0;

    // 输入
    this.input = { gas: false, brake: false, nitro: false, jump: false, morph: false, jumpEdge: false, morphEdge: false };

    window.__VOLT_ECON__ = CFG.economy;

    this._bindInput();
    this._onResize();
    addEventListener("resize", () => this._onResize());
  }

  _onResize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /* ================= 输入 ================= */
  _bindInput() {
    addEventListener("keydown", e => {
      if (e.repeat) return;
      switch (e.code) {
        case "Space": case "ArrowUp": case "KeyW":
          this.input.jump = true; this.input.jumpEdge = true;
          this.ui.cb("jumpEdge")();          // 键盘也走 UI 桥（ready/menu 状态开始游戏）
          e.preventDefault(); break;
        case "ArrowRight": case "KeyD": this.input.gas = true; break;
        case "ArrowLeft": case "KeyA": this.input.brake = true; break;
        case "KeyE": this.input.morph = true; this.input.morphEdge = true; break;
        case "ShiftLeft": case "ShiftRight": this.input.nitro = true; break;
      }
    });
    addEventListener("keyup", e => {
      switch (e.code) {
        case "Space": case "ArrowUp": case "KeyW": this.input.jump = false; break;
        case "ArrowRight": case "KeyD": this.input.gas = false; break;
        case "ArrowLeft": case "KeyA": this.input.brake = false; break;
        case "KeyE": this.input.morph = false; break;
        case "ShiftLeft": case "ShiftRight": this.input.nitro = false; break;
      }
    });
  }

  /* ================= 关卡装载 ================= */
  loadLevel(id, forMenu = false) {
    if (this.level) this.level.dispose(this.scene);
    const lv = new Level(id);
    const biome = CFG.biomes[lv.level.biome];
    lv.build(this.scene, biome);
    this.level = lv;
    this.biome = biome;
    this.levelId = id;

    applyBiome(this.scene, biome);

    // 环境粒子
    if (this.ambient) { this.scene.remove(this.ambient.points); this.ambient = null; }
    if (biome.snow) this.ambient = new AmbientParticles(240, "#eef6ff", { size: 0.26, fall: 1.6, wind: 0.8 });
    else if (biome.ember) this.ambient = new AmbientParticles(160, "#ff8a40", { size: 0.2, rise: true, fall: 0.8, wind: 0.5, additive: true });
    else if (biome.neon) this.ambient = new AmbientParticles(140, "#2ee8c8", { size: 0.16, fall: 0.5, wind: 0.3, additive: true, opacity: 0.7 });
    else if (biome.canopy) this.ambient = new AmbientParticles(100, "#a8d878", { size: 0.14, fall: 0.7, wind: 1.2 });
    if (this.ambient) this.scene.add(this.ambient.points);

    this._resetRun(forMenu);
  }

  _resetRun(forMenu = false) {
    const startX = 4;
    const y = this.level.h(startX);
    this.px = startX + 6; this.py = y + 0.55;
    this.vx = 0; this.vy = 0;
    this.angle = 0; this.av = 0;
    this.mode = "truck";
    this.morphT = CFG.ball.morphTime;   // 当前形态已完成变形（卡车形态满值）
    this.morphCooldown = 0;
    this.meters = 0;
    this.maxMeters = 0;
    this.coinsRun = 0;
    this.gemsRun = 0;
    this.energy = this.maxEnergy();
    this.nitro = CFG.nitro.max;
    this.nitroOn = false;
    this.invuln = 0;
    this.flipTimer = 0;
    this.crashFlash = 0;
    this.state = forMenu ? "menu" : "ready";
    this.truck.visible = true;
    this.ball.visible = false;
    this._applyVisualMode(1);
    this._syncMesh();
    if (!forMenu) {
      this.ui.showHUD(true);
      this.ui.setHint(this.ui.t("hud_hint_start"));
      this.ui.updateMeters(0);
      this.ui.updateEnergy(1);
      this.ui.updateNitro(1);
      this.ui.updateBest(save.data.bestMeters);
      this.ui.updateLevelBadge(this.levelId);
      this.ui.updateCoins(save.data.coins, save.data.gems);
      this.ui.showGoalFlag(this.level.level.goal, this.level.level.bonus);
    } else {
      this.ui.showHUD(false);
    }
  }

  maxEnergy() { return CFG.energy.maxBase + save.upgradeLevel("energy") * CFG.energy.maxPerUpgrade; }

  /* ================= 状态流转 ================= */
  startRun() {
    if (this.state !== "ready") return;
    this.state = "running";
    this.ui.setHint(this.ui.t("hud_hint_morph"));
    this._hintTimer = 5;
    audio.startEngine();
    audio.startMusic();
    const sdk = window.GameSDK;
    sdk && sdk.trackStart && sdk.trackStart({ level: this.levelId });
  }

  pause() {
    if (this.state !== "running") return;
    this.state = "paused";
    audio.stopEngine();
  }

  resume() {
    if (this.state !== "paused") return;
    this.state = "running";
    audio.startEngine();
  }

  revive() {
    this.energy = this.maxEnergy() * 0.5;
    this.state = "running";
    this.invuln = 2;
    audio.startEngine();
  }

  toMenu(levelId = 1) {
    audio.stopEngine();
    audio.stopMusic();
    this.loadLevel(levelId, true);
    this.state = "menu";
    this.ui.showHUD(false);
  }

  /* ================= 物理主循环 ================= */
  _physics(dt) {
    const T = CFG.truck, B = CFG.ball, P = CFG.physics;
    const lv = this.level;
    const running = this.state === "running" || this.state === "dying";
    const gas = running && this.input.gas ? 1 : 0;
    const brake = running && this.input.brake ? 1 : 0;
    const nitroWanted = running && this.input.nitro && this.nitro > 1 && this.mode === "truck";

    if (this.state === "running") {
      // 氮气
      if (nitroWanted && !this.nitroOn) { audio.play("nitro", 0.4); }
      this.nitroOn = nitroWanted;
      if (this.nitroOn) {
        this.nitro = Math.max(0, this.nitro - CFG.nitro.drain * dt);
        this.nitro = Math.min(CFG.nitro.max, this.nitro + CFG.nitro.coinRefill * 0); // 仅金币回充
      }

      // 能量自然消耗
      if (!this.nitroOn || !CFG.energy.nitroFree) {
        this.energy -= CFG.energy.drainPerSec * dt;
      }
      if (this.energy <= 0) { this._die(); }
    }

    if (this.mode === "truck") this._stepTruck(dt, gas, brake);
    else this._stepBall(dt, gas, brake);

    // 变形
    if (this.input.morphEdge && this.state === "running" && this.morphCooldown <= 0) {
      this._doMorph();
    }
    this.morphCooldown = Math.max(0, (this.morphCooldown || 0) - dt);

    // 掉出世界
    if (this.py < P.killY && this.state === "running") {
      this._die();
    }

    // 计米
    if (this.state === "running") {
      this.meters = Math.max(0, this.px - 10);
      this.maxMeters = Math.max(this.maxMeters, this.meters);
      if (this.px >= this.level.level.goal) this._clear();
    }
  }

  _stepTruck(dt, gas, brake) {
    const T = CFG.truck, P = CFG.physics;
    const upgEngine = save.upgradeLevel("engine"), upgGrip = save.upgradeLevel("grip");
    const topSpeed = T.topSpeed + upgEngine * T.topSpeedPerUpgrade + (this.nitroOn ? CFG.nitro.topSpeedBonus : 0);
    const grip = 1 + upgGrip * 0.12;

    // 前后轮采样
    const fx = this.px + T.wheelBase / 2, bx = this.px - T.wheelBase / 2;
    const gF = this.level.supportAt(fx, 0.2), gB = this.level.supportAt(bx, 0.2);
    const wheelR = T.wheelRadius;

    let grounded = false;
    // 前轮
    if (this.py <= gF + wheelR) {
      const pen = gF + wheelR - this.py;
      this.py += pen * clamp(T.suspension * dt, 0, 1);
      this.vy = Math.max(this.vy, -2) * 0.4;
      grounded = true;
      this._wheelGround = "F";
    }
    // 后轮
    if (this.py <= gB + wheelR) {
      const pen = gB + wheelR - this.py;
      this.py += pen * clamp(T.suspension * dt, 0, 1);
      this.vy = Math.max(this.vy, -2) * 0.4;
      grounded = true;
      this._wheelGround = "B";
    }

    const slope = (this.level.h(this.px + 1.1) - this.level.h(this.px - 1.1)) / 2.2;
    const slopeAngle = Math.atan(slope);

    if (grounded) {
      if (!this._wasGrounded && this.vy < -6) {
        audio.play("land", 0.4, 0.9 + Math.random() * 0.2);
        this.effects.dust(this.px - 1, this.py - 0.4, 0, 1.4);
        this.shake = Math.min(0.5, this.shake + 0.1);
      }
      // 驱动
      let accel = 0;
      if (gas) accel += T.enginePower * (1 + upgEngine * 0.06);
      if (this.nitroOn) accel += CFG.nitro.power;
      if (brake) {
        if (this.vx > 0.5) accel -= T.brakePower;
        else accel -= T.reversePower;
      }
      // 坡度阻力（爬坡吃力、下坡加速）
      accel -= Math.sin(slopeAngle) * 24 / grip;
      this.vx += accel * dt;
      const maxFwd = brake ? -T.reverseTop : topSpeed;
      this.vx = clamp(this.vx, -T.reverseTop, topSpeed);
      if (!gas && !brake) this.vx *= Math.pow(0.4, dt);   // 松油门滑行减速

      // 姿态：贴地坡度 + 加速抬头
      const target = slopeAngle + (gas ? 0.09 : 0) + (brake && this.vx > 1 ? -0.07 : 0);
      this.angle = lerp(this.angle, target, clamp(T.tiltAlign * dt, 0, 1));
      this.av = 0;
      this.flipTimer = 0;
      // 车轮尘土
      if (Math.abs(this.vx) > 6 && Math.random() < dt * 22) this.effects.dust(this.px - 1.2, this.py - 0.3, 0, 1);
      if (this.nitroOn && Math.random() < dt * 40) this.effects.nitroFlame(this.px - 2.2, this.py + 0.75, 0);

      // 跳跃（卡车小跳）
      if (this.input.jumpEdge && this.state === "running") {
        this.vy = T.jumpPower + save.upgradeLevel("core") * T.jumpPowerPerUpgrade;
        this.vy += Math.abs(this.vx) * 0.08;              // 速度越快跳得略高
        grounded = false;
        this._wheelGround = null;
        audio.play("jump", 0.4, 0.82);
        this.effects.dust(this.px, this.py - 0.4, 0, 1.2);
        this.shake = Math.min(0.3, this.shake + 0.06);
      }
    } else {
      // 空中
      this.vy += P.gravity * dt;
      const dir = (gas ? 1 : 0) - (brake ? 1 : 0);
      this.av += dir * T.airTorque * dt * (this.mode === "truck" ? 1 : 0);
      this.av *= Math.pow(0.6, dt);
      this.angle += this.av * dt;
      // 翻车检测
      const na = ((this.angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      if ((na > 2.4 && na < 3.9)) this.flipTimer += dt; else this.flipTimer = 0;
      // 离地缓冲跳跃（coyote）
      if (this.input.jumpEdge && this.state === "running" && this._coyote > 0) {
        this.vy = T.jumpPower + save.upgradeLevel("core") * T.jumpPowerPerUpgrade;
        this._coyote = 0;
        audio.play("jump", 0.35, 0.82);
      }
    }
    this._coyote = grounded ? T.coyoteTime : Math.max(0, (this._coyote || 0) - dt);
    this._wasGrounded = grounded;
    this.grounded = grounded;

    this.px += this.vx * dt;
    this.py += this.vy * dt;

    // 撞击检测（车头/车尾）
    if (this.state === "running") this._collideTruck();
  }

  _collideTruck() {
    const T = CFG.truck, E = CFG.energy;
    const frontX = this.px + 2.35, rearX = this.px - 2.35;
    const bodyY = this.py + T.bodyCenterY - 0.4;

    for (const c of this.level.colliders) {
      if (c.dead) continue;
      if (c.kind === "spike") {
        if (Math.abs(this.px - c.x) < c.w * 0.62 + 1.6 && bodyY < c.y + c.h + 0.5 && bodyY > c.y - 0.6 && this.invuln <= 0) {
          this.energy -= E.spikeDamage;
          this.invuln = 0.9;
          this.vy = Math.max(this.vy, 5);
          audio.play("spike", 0.55);
          this.effects.sparkHit(c.x, c.y + 0.5, 0);
          this.shake = 0.55;
          this.hitPause = CFG.feel.hitPause * 2;
          this.crashFlash = 1;
          if (this.energy <= 0) this._die();
        }
      } else if (c.kind === "crate") {
        const overlapX = Math.abs(this.px - c.x) < c.w * 0.62 + 2.0;
        const bodyBottom = this.py - 0.2;
        const hits = overlapX && bodyBottom < c.y + c.h && bodyY > c.y;
        // 从侧面高速撞击 → 粉碎
        if (hits && Math.abs(this.px - c.x) < c.w * 0.62 + 1.9) {
          const impact = Math.abs(this.vx);
          if (impact > 3.5) {
            c.dead = true;
            this.level.group.remove(c.mesh);
            const speedFactor = clamp(impact / T.crashSpeedFull, 0.3, 1);
            this.vx *= 1 - 0.42 * speedFactor;
            this.energy -= (E.crashBase + impact * E.crashSpeedScale) * speedFactor;
            audio.play("crash", 0.6, 0.85 + Math.random() * 0.3);
            this.effects.crashDebris(c.x, c.y + c.h * 0.5, 0, speedFactor);
            this.shake = 0.6 * speedFactor;
            this.hitPause = CFG.feel.hitPause;
            this.crashFlash = speedFactor;
            if (this.energy <= 0) this._die();
          } else {
            // 低速推挤：阻挡
            this.vx *= 0.5;
          }
        }
      } else if (c.kind === "stump") {
        // 低于桩顶撞侧壁 → 弹回（深度穿透也处理）
        const belowTop = this.py < c.y - 0.5;
        const dx = Math.abs(this.px - c.x);
        if (belowTop && dx < c.r + 2.2) {
          const dir = this.px < c.x ? -1 : 1;
          this.px = c.x + dir * (c.r + 2.25);
          if (Math.abs(this.vx) > 4 && this.invuln <= 0) {
            this.energy -= E.crashBase * 0.8;
            this.invuln = 0.7;
            audio.play("crash", 0.5, 1.1);
            this.effects.sparkHit(c.x - dir * c.r, c.y, 0);
            this.shake = 0.5;
            this.crashFlash = 0.7;
            if (this.energy <= 0) this._die();
          }
          this.vx = -Math.abs(this.vx) * 0.25 * dir;
        }
      }
    }
  }

  _stepBall(dt, gas, brake) {
    const B = CFG.ball, P = CFG.physics;
    const r = B.radius;
    const ground = this.level.supportAt(this.px, r * 0.6);
    const grounded = this.py <= ground + r + 0.02;

    if (grounded) {
      this.py = ground + r;
      if (this.vy < -7) audio.play("land", 0.3, 1.3);
      this.vy = this.vy < 0 ? -this.vy * B.bounce * (Math.abs(this.vy) > 2 ? 1 : 0) : this.vy;
      if (Math.abs(this.vy) < 0.5) this.vy = 0;

      // 跳跃
      if (this.input.jumpEdge && this.state === "running") {
        this.vy = B.jumpPower + save.upgradeLevel("core") * B.jumpPowerPerUpgrade;
        audio.play("jump", 0.4, 1.1);
        this.effects.dust(this.px, this.py - r, 0, 0.8);
      }
      // 地面加速
      let accel = 0;
      if (gas) accel += B.moveAccel;
      if (brake) accel -= B.moveAccel * 0.8;
      const slope = (this.level.h(this.px + 0.5) - this.level.h(this.px - 0.5));
      accel -= slope * 9;
      this.vx += accel * dt;
      this.vx = clamp(this.vx, -B.topSpeed, B.topSpeed);
      if (!gas && !brake) this.vx *= B.rollFriction;
      this.vx *= Math.pow(CFG.physics.groundFriction, dt * 2);
      this.angle = 0;
    } else {
      this.vy += P.gravity * dt;
      if (gas) this.vx += B.airControl * dt;
      if (brake) this.vx -= B.airControl * dt;
      this.angle = 0;
      // 空中跳（缓冲）
      if (this.input.jumpEdge && this.state === "running" && this._coyote > 0) {
        this.vy = B.jumpPower + save.upgradeLevel("core") * B.jumpPowerPerUpgrade;
        this._coyote = 0;
        audio.play("jump", 0.4, 1.1);
      }
    }
    this._coyote = grounded ? 0.12 : Math.max(0, (this._coyote || 0) - dt);

    this.px += this.vx * dt;
    this.py += this.vy * dt;

    // 圆台侧壁碰撞（球）
    for (const c of this.level.colliders) {
      if (c.dead || c.kind !== "stump") continue;
      const belowTop = this.py < c.y - 0.1;
      if (!belowTop) continue;
      const dx = this.px - c.x, dy = this.py - c.y;
      const dist = Math.hypot(dx, dy);
      const minD = c.r + r;
      if (dist < minD && dist > 0.001) {
        const nx = dx / dist, ny = dy / dist;
        this.px = c.x + nx * minD;
        this.py = c.y + ny * minD;
        const dot = this.vx * nx + this.vy * ny;
        if (dot < 0) {
          this.vx -= 2 * dot * nx * (1 + B.bounce);
          this.vy -= 2 * dot * ny * (1 + B.bounce);
          if (Math.abs(dot) > 3) { audio.play("land", 0.25, 1.5); this.effects.sparkHit(this.px, this.py, 0); }
        }
      }
    }
    // 尖刺（球）
    if (this.state === "running" && this.invuln <= 0) {
      for (const c of this.level.colliders) {
        if (c.dead || c.kind !== "spike") continue;
        if (Math.abs(this.px - c.x) < c.w * 0.62 && this.py - r < c.y + c.h && this.py > c.y - 0.4) {
          this.energy -= CFG.energy.spikeDamage * 0.7;
          this.invuln = 0.9;
          this.vy = Math.max(this.vy, 6);
          audio.play("spike", 0.5);
          this.effects.sparkHit(c.x, c.y + 0.5, 0);
          this.shake = 0.5;
          this.crashFlash = 1;
          if (this.energy <= 0) this._die();
          break;
        }
      }
    }
  }

  _doMorph() {
    const toBall = this.mode === "truck";
    this.mode = toBall ? "ball" : "truck";
    this.morphT = 0;
    this.morphCooldown = toBall ? CFG.ball.morphCooldown : CFG.ball.morphCooldown * 0.7;
    audio.play(toBall ? "morph" : "unmorph", 0.5);
    this.effects.morphRing(this.px, this.py, 0);
    this.shake = 0.2;
    if (toBall) {
      this.vy += 2.2;         // 变球小弹跳
      this.angle = 0;
    } else {
      // 变回卡车时如果嵌在地里，抬到地表
      const g = this.level.supportAt(this.px) + CFG.truck.wheelRadius;
      if (this.py < g) this.py = g;
    }
    this.ui.pulseMorph();
    this.ui.setHint(this.mode === "ball" ? this.ui.t("hud_hint_flip") : this.ui.t("hud_hint_morph"));
  }

  _applyVisualMode(t) {
    // t: 0=truck, 1=ball（变形过渡缩放）
    if (this.mode === "ball") {
      this.truck.visible = t < 0.98;
      this.ball.visible = true;
      const s = 0.2 + 0.8 * t;
      this.ball.scale.setScalar(s);
      this.truck.scale.setScalar(Math.max(0.001, 1 - t));
    } else {
      this.ball.visible = t > 0.02;
      this.truck.visible = true;
      const s = 0.2 + 0.8 * (1 - t);
      this.truck.scale.setScalar(Math.max(0.001, 1 - t * 0.999));
      this.ball.scale.setScalar(Math.max(0.001, s));
    }
  }

  _syncMesh(dt = 0.016) {
    const inBall = this.mode === "ball";
    const mt = clamp(this.morphT / CFG.ball.morphTime, 0, 1);
    this._applyVisualMode(inBall ? mt : 1 - mt);

    if (this.truck.visible) {
      this.truck.position.set(this.px, this.py, 0);
      this.truck.rotation.z = this.angle;
      // 轮子滚动
      const spin = this.vx * dt / CFG.truck.wheelRadius;
      for (const w of this.truck.userData.wheels) w.rotation.z -= spin;
      // 悬挂视觉：轮子相对车体上下
      const bounce = this.grounded ? Math.sin(this.time * 24) * 0.015 * Math.abs(this.vx) / 10 : 0;
      this.truck.position.y += bounce;
      // 排气
      if (this.state === "running" && Math.random() < dt * 12 * (0.4 + Math.abs(this.vx) / 20)) {
        this.effects.smoke(this.px - 2.0, this.py + 1.35, 0.35);
      }
      // 阴影贴地
      const sh = this.truck.getObjectByName("blobShadow");
      if (sh) {
        const g = this.level.supportAt(this.px);
        sh.position.y = g - this.py + 0.07;
        sh.material.opacity = clamp(1 - (this.py - g) / 6, 0.15, 0.8);
      }
    }
    if (this.ball.visible) {
      this.ball.position.set(this.px, this.py, 0);
      // 滚动外观
      this.ballRot = (this.ballRot || 0) - this.vx * dt / CFG.ball.radius * CFG.ball.spinVisual;
      this.ball.userData.core.rotation.z = this.ballRot;
      this.ball.userData.inner.position.x = Math.sin(this.time * 9) * 0.08;
      this.ball.userData.light.intensity = 2 + Math.sin(this.time * 12) * 0.7;
      // 能量拖尾
      if (Math.abs(this.vx) > 5 && Math.random() < dt * 30) {
        this.effects._emit(this.px, this.py, 0, -this.vx * 0.1, 0, 0, 0.3, 0.3, "#35e0b8", 0, 0.9);
      }
    }
  }

  /* ================= 结果 ================= */
  _die() {
    if (this.state !== "running") return;
    this.state = "dying";
    this.dyingT = 0;
    this.energy = 0;
    audio.play("fail", 0.5);
    audio.stopEngine();
    this.effects.crashDebris(this.px, this.py + 0.5, 0, 1.6);
    this.shake = 0.9;
    const sdk = window.GameSDK;
    sdk && sdk.trackFail && sdk.trackFail({ level: this.levelId, meters: Math.round(this.maxMeters) });
  }

  _clear() {
    if (this.state !== "running") return;
    this.state = "clear";
    audio.play("clear", 0.5);
    audio.stopEngine();
    // 撒花
    for (let i = 0; i < 3; i++) {
      this.effects.gemBurst(this.px + i * 2 - 2, this.py + 2 + i, 0, ["#f2b93c", "#35e0b8", "#ffdf7e"][i]);
    }
    const sdk = window.GameSDK;
    sdk && sdk.trackWin && sdk.trackWin({ level: this.levelId, coins: this.coinsRun });
  }

  /* ================= 拾取 ================= */
  _pickups(dt) {
    if (this.state !== "running") return;
    const magnet = CFG.feel.coinMagnet;
    const px = this.px, py = this.py;
    const pxPrev = this._pxPrev ?? px;   // 上一帧位置（扫掠判定防高速漏收）
    for (const p of this.level.pickups) {
      if (p.taken) continue;
      const dx = p.x - px, dy = p.y - py;
      const d = Math.hypot(dx, dy);
      if (d < magnet && (p.kind === "coin" || d < magnet * 0.8)) {
        // 吸附
        p.x -= dx * dt * 9;
        p.y -= dy * dt * 9;
        p.mesh.position.x = p.x;
        p.mesh.position.y = p.y;
      }
      // 收集：距离命中，或本帧扫掠穿过金币所在 x（高速防隧穿）
      const crossed = (p.x - pxPrev) * (p.x - px) <= 0;
      if (d < 0.95 || (crossed && Math.abs(p.y - py) < 1.15)) {
        p.taken = true;
        p.mesh.visible = false;
        if (p.kind === "coin") {
          this.coinsRun++;
          this.nitro = Math.min(CFG.nitro.max, this.nitro + CFG.nitro.coinRefill);
          audio.play("coin", 0.4, 0.95 + Math.random() * 0.15);
          this.effects.coinBurst(p.x, p.y, 0);
        } else {
          this.gemsRun++;
          audio.play("gem", 0.5);
          this.effects.gemBurst(p.x, p.y, 0, this.biome.neon ? "#ff3d8b" : "#3ee0ff");
        }
      }
    }
  }

  /* ================= 相机 ================= */
  _camera(dt) {
    const C = CFG.camera;
    const menu = this.state === "menu";
    let tx, ty, tz, lx, ly, lz;
    if (menu) {
      // 车库慢速环绕
      const t = this.time * 0.13;
      tx = this.px + Math.sin(t) * 2.4 + 2.6;
      ty = this.py + 2.2 + Math.sin(t * 0.7) * 0.4;
      tz = 8.4 + Math.cos(t) * 1.4;
      lx = this.px + 0.5; ly = this.py + 1.5; lz = -1.4;
    } else {
      tx = this.px + C.offsetX + clamp(this.vx * 0.06, -1.2, 2.4);
      ty = Math.max(this.py + C.offsetY, this.level.supportAt(this.px) + 2.2);
      tz = C.offsetZ;
      lx = this.px + C.lookAheadX; ly = this.py + 1.2; lz = 0;
    }
    const kl = clamp(C.followLerp * dt, 0, 1), ka = clamp(C.lookLerp * dt, 0, 1);
    this.camera.position.x = lerp(this.camera.position.x, tx, kl);
    this.camera.position.y = lerp(this.camera.position.y, ty, kl);
    this.camera.position.z = lerp(this.camera.position.z, tz, kl);
    this._look = this._look || new THREE.Vector3(lx, ly, lz);
    this._look.x = lerp(this._look.x, lx, ka);
    this._look.y = lerp(this._look.y, ly, ka);
    this._look.z = lerp(this._look.z, lz, ka);
    // 震动
    if (this.shake > 0.001) {
      this.shake *= Math.pow(CFG.camera.shakeDecay > 0 ? 0.0025 : 1, dt);
      this.camera.position.x += (Math.random() - 0.5) * this.shake;
      this.camera.position.y += (Math.random() - 0.5) * this.shake;
    }
    this.camera.lookAt(this._look);
    // 速度 FOV
    const targetFov = C.fov + clamp(Math.abs(this.vx) / 30, 0, 1) * C.speedFov;
    this.camera.fov = lerp(this.camera.fov, targetFov, clamp(3 * dt, 0, 1));
    this.camera.updateProjectionMatrix();

    // 远山视差
    const env = this.scene.getObjectByName("env");
    if (env) {
      const far = env.getObjectByName("hillFar"), near = env.getObjectByName("hillNear");
      if (far) far.position.x = this.camera.position.x * 0.75;
      if (near) near.position.x = this.camera.position.x * 0.45;
    }
  }

  /* ================= 帧驱动 ================= */
  tick() {
    requestAnimationFrame(() => this.tick());
    let dt = Math.min(0.05, clock.getDelta());
    if (this.hitPause > 0) { this.hitPause -= dt; dt *= 0.12; }

    if (this.state !== "paused") {
      this.time += dt;
      this.morphT = Math.min(CFG.ball.morphTime, this.morphT + dt);
      // 固定步长物理
      const P = CFG.physics;
      let acc = dt;
      let steps = 0;
      while (acc > 0 && steps < P.maxSubSteps) {
        const s = Math.min(P.fixedDt, acc);
        this._physics(s);
        acc -= s; steps++;
      }
      this.input.jumpEdge = false;
      this.input.morphEdge = false;

      this._pxPrev = this._pxPrev ?? this.px;
      this._pickups(dt);
      this._pxPrev = this.px;
      this._syncMesh(dt);
      this.level.update(dt, this.time);
      this.effects.update(dt);
      if (this.ambient) this.ambient.update(dt, this.camera.position.x);
      this._camera(dt);
      this._hud(dt);

      // dying → 结算
      if (this.state === "dying") {
        this.dyingT += dt;
        this.vy += CFG.physics.gravity * dt * 0.5;
        this.py += this.vy * dt;
        this.px += this.vx * dt;
        this.vx *= 0.96;
        if (this.dyingT > 1.25) {
          this.state = "dead";
          this.ui.showFail(Math.round(this.maxMeters), this.level.level.goal, this.coinsRun);
        }
      }
      if (this.state === "clear") {
        this.vx *= Math.pow(0.2, dt);
        this.px += this.vx * dt;
        this._clearT = (this._clearT || 0) + dt;
        if (this._clearT > 1.0 && !this._cleared) {
          this._cleared = true;
          this._commitClear();
        }
      }
      // 提示超时
      if (this._hintTimer > 0) {
        this._hintTimer -= dt;
        if (this._hintTimer <= 0 && this.state === "running") this.ui.setHint(null);
      }
    }

    // 引擎声
    if (this.state === "running" && this.mode === "truck") {
      audio.engineUpdate(this.input.gas ? 1 : 0, clamp(Math.abs(this.vx) / 26, 0, 1), !this.grounded);
    } else if (this.mode === "ball" || this.state !== "running") {
      audio.engineUpdate(0, 0, true);
    }

    this.renderer.render(this.scene, this.camera);
  }

  _hud(dt) {
    this._hudT = (this._hudT || 0) + dt;
    if (this._hudT < 0.08) return;
    this._hudT = 0;
    if (this.state === "running" || this.state === "ready" || this.state === "dying") {
      this.ui.updateMeters(Math.round(this.meters));
      this.ui.updateEnergy(clamp(this.energy / this.maxEnergy(), 0, 1));
      this.ui.updateNitro(this.nitro / CFG.nitro.max);
      this.ui.updateSpeed(Math.abs(this.vx));
      this.ui.updateCoins(save.data.coins, save.data.gems);
    }
  }

  _commitClear() {
    const lvl = this.level.level;
    const coinsEarned = this.coinsRun + this.gemsRun * CFG.economy.gemValue + lvl.bonus;
    save.addCoins(coinsEarned);
    save.addGems(this.gemsRun);
    save.setLevelBest(this.levelId, Math.round(this.maxMeters));
    save.unlockNext(this.levelId);
    save.addXp(Math.round(this.maxMeters * CFG.economy.xpPerMeter + this.coinsRun * CFG.economy.xpPerCoin));
    this._cleared = false;
    this._clearT = 0;
    const sdk = window.GameSDK;
    sdk && sdk.trackCustom && sdk.trackCustom("level_clear", { level: this.levelId, coins: coinsEarned });
    this.ui.showClear(Math.round(this.maxMeters), this.coinsRun, lvl.bonus, coinsEarned, this.levelId < 50);
  }
}

/* 全局时钟 */
const clock = new THREE.Clock();

export default Game;
