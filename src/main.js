/**
 * VOLTROLL · 入口
 * 开屏加载 → SDK 初始化 + 域名校验 → 菜单（车库场景）→ 游戏。
 * 事件桥接：UI ⇄ Game ⇄ SDK（埋点/广告）。
 */

import * as THREE from "three";
import { GAME_CONFIG as CFG } from "../config/game.config.js";
import { DOMAIN_CONFIG } from "../config/domains.config.js";
import { ADS_CONFIG } from "../config/ads.config.js";
import { Game } from "./game/game.js";
import { ui } from "./ui/ui.js";
import { audio } from "./core/audio.js";
import { save } from "./core/save.js";
import { ads } from "./core/ads.js";
import { domain } from "./core/domain.js";
import { t } from "./core/i18n.js";

async function boot() {
  /* ---- 1. 开屏 ---- */
  ui.showLoading();
  ui.setLoadProgress(0.08);

  /* ---- 2. SDK + 域名锁 ---- */
  const sdk = window.GameSDK;
  if (sdk && sdk.init) {
    // 首次 init 即合并域名/广告覆盖项（init 只生效一次，必须一次给全）
    try { sdk.init({ domain: DOMAIN_CONFIG, ads: ADS_CONFIG }); } catch (e) { console.warn("SDK init:", e); }
  }
  ui.setLoadProgress(0.18);
  // 未授权域名：加载完 → 3 秒倒计时 → 跳转（不阻塞加载本身）
  if (domain.guard()) ui.showDomainLock();

  /* ---- 3. 音频 / 存档 ---- */
  audio.init();
  audio.setEnabled(save.data.settings.sound);
  ui.syncSoundIcon();
  ui.setLoadProgress(0.3);

  /* ---- 4. 游戏实例 ---- */
  const canvas = document.getElementById("game-canvas");
  const game = new Game(canvas, ui);
  window.__game = game;   // 调试钩子
  window.__save = save;
  window.__ui = ui;
  ui.setLoadProgress(0.45);

  /* ---- 5. UI 事件桥 ---- */
  ui.on({
    play: () => {
      audio.resume();
      // 菜单态：装载当前关卡 → ready → 立即开跑（原作 PLAY OR ACCELERATE 语义）
      if (game.state === "menu") {
        ui.showMenu(false);
        game.loadLevel(ui.currentLevel);
      }
      game.startRun();
    },
    input: (key, v) => { game.input[key] = v; if (key === "gas" && v) audio.resume(); },
    jumpEdge: () => {
      game.input.jumpEdge = true;
      // ready 状态下按跳跃 = 开始；菜单态下按跳跃 = 开始游戏
      if (game.state === "ready") game.startRun();
      else if (game.state === "menu") ui.cb("play")();
    },
    morphEdge: () => { game.input.morphEdge = true; },
    pause: () => {
      if (game.state === "running") { game.pause(); ui.showPause(); }
    },
    resume: () => game.resume(),
    restart: () => {
      game.loadLevel(game.levelId);
      ui.showMenu(false);
    },
    toGarage: () => {
      game.toMenu(ui.currentLevel || 1);
      ui.showMenu(true);
    },
    selectLevel: (i) => {
      game.loadLevel(i);
      ui.currentLevel = i;
      ui.showMenu(true);
      audio.play("unlock", 0.4);
    },
    nextLevel: () => {
      const next = Math.min(game.levelId + 1, 50);
      game.loadLevel(next);
      ui.currentLevel = next;
      ui.showMenu(false);
      game.startRun();
    },
    revive: () => {
      game.revive();
      ui.showMenu(false);
    },
    upgraded: () => {
      // 升级后若处于 ready，刷新能量条
      if (game.state === "ready") {
        game.energy = game.maxEnergy();
        ui.updateEnergy(1);
      }
    },
    sound: (on) => audio.setEnabled(on),
    trackShare: (platform) => {
      const s = window.GameSDK;
      s && s.trackCustom && s.trackCustom("share", { platform });
    }
  });

  // HUD 内回到车库 / 声音同步
  ui.currentLevel = save.data.unlocked;

  /* ---- 6. 资源预热（纹理编译） ---- */
  game.loadLevel(ui.currentLevel, true);   // 菜单背景 = 1 关起点车库
  ui.showMenu(true);
  await new Promise(r => requestAnimationFrame(r));
  game.renderer.compile(game.scene, game.camera);
  game.renderer.render(game.scene, game.camera);
  ui.setLoadProgress(0.8);

  /* ---- 7. 预载关卡（让首次进入关卡更快） ---- */
  await new Promise(r => setTimeout(r, 350));
  ui.setLoadProgress(1);

  /* ---- 8. 启动主循环 ---- */
  game.tick();
  ui.hideLoading();

  // 埋点
  sdk && sdk.trackLoad && sdk.trackLoad({ level: ui.currentLevel });

  // 首次进入解锁音频上下文
  const unlockAudio = () => { audio.resume(); if (game.state === "menu") audio.startMusic(); };
  addEventListener("pointerdown", unlockAudio, { once: true });
  addEventListener("keydown", unlockAudio, { once: true });

  // 广告钩子：广告期间暂停
  ads.onAdStart = () => { if (game.state === "running") game.pause(); };
}

boot().catch(err => {
  console.error(err);
  const el = document.getElementById("load-tip");
  if (el) el.textContent = "Load error: " + err.message;
});
