/**
 * VOLTROLL · UI 系统
 * 全部 DOM 界面：开屏加载、HUD、车库菜单、升级面板、关卡选择、
 * 暂停/设置、结算（胜利/失败）、社媒分享面板、Toast、域名锁遮罩。
 * 成套视觉：材质渐变面板 + 金色主按钮 + 伏特青点缀，与 3D 画面同风格。
 */

import { t, i18n } from "../core/i18n.js";
import { save } from "../core/save.js";
import { ads } from "../core/ads.js";
import { audio } from "../core/audio.js";
import { LEVELS, LEVEL_NAMES, MAX_LEVEL } from "../../config/levels.js";
import { GAME_CONFIG as CFG } from "../../config/game.config.js";
import { domain } from "../core/domain.js";

/* ---------------- SVG 图标库（成套填充式，非线条占位） ---------------- */
const ICONS = {
  logo: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#35e0b8"/><path d="M13.5 5 8 13h3l-1.5 6L16 11h-3.2z" fill="#0d3a2e"/></svg>`,
  coin: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#f2b93c"/><circle cx="12" cy="12" r="7.6" fill="#ffd873"/><path d="M13.4 5.5 8.8 12.6h2.6L10.2 18.5 15.2 11.4h-2.7z" fill="#b07d14"/></svg>`,
  gem: `<svg viewBox="0 0 24 24"><path d="M12 2 20 9l-8 13L4 9z" fill="#3ee0ff"/><path d="M12 2 16.5 9 12 22 7.5 9z" fill="#8aeaff"/><path d="M4 9h16l-8 13z" fill="#1fb8dd" opacity=".55"/></svg>`,
  sound: `<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 8.5a5 5 0 010 7" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M18.5 6a8.5 8.5 0 010 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
  soundOff: `<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 9.5l5 5m0-5l-5 5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
  home: `<svg viewBox="0 0 24 24"><path d="M12 3 3 11h2.4v9h5.1v-5.4h3V20h5.1v-9H21z"/></svg>`,
  pause: `<svg viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16" rx="1.4"/><rect x="14" y="4" width="4" height="16" rx="1.4"/></svg>`,
  gear: `<svg viewBox="0 0 24 24"><path d="M19.4 13c.04-.32.06-.65.06-1s-.02-.68-.06-1l2.1-1.64a.5.5 0 00.12-.64l-2-3.46a.5.5 0 00-.6-.22l-2.48 1a7.6 7.6 0 00-1.72-1l-.38-2.64A.5.5 0 0014 2h-4a.5.5 0 00-.5.42l-.38 2.64c-.62.26-1.2.6-1.72 1l-2.48-1a.5.5 0 00-.6.22l-2 3.46a.5.5 0 00.12.64L4.6 11c-.04.32-.06.65-.06 1s.02.68.06 1l-2.1 1.64a.5.5 0 00-.12.64l2 3.46c.13.22.39.31.6.22l2.48-1c.52.4 1.1.74 1.72 1l.38 2.64c.04.24.25.42.5.42h4c.25 0 .46-.18.5-.42l.38-2.64a7.6 7.6 0 001.72-1l2.48 1c.21.09.47 0 .6-.22l2-3.46a.5.5 0 00-.12-.64zM12 15.5A3.5 3.5 0 1112 8.5a3.5 3.5 0 010 7z"/></svg>`,
  morph: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-dasharray="4.4 3"/><circle cx="12" cy="12" r="4" fill="currentColor"/></svg>`,
  play: `<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>`,
  pauseBtn: `<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>`,
  flag: `<svg viewBox="0 0 24 24"><path d="M6 3v18M6 4h11l-2.4 3.5L17 11H6" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  garage: `<svg viewBox="0 0 24 24"><path d="M3 10 12 4l9 6v10h-4v-6H7v6H3z"/><rect x="9.4" y="15" width="5.2" height="5"/></svg>`,
  levels: `<svg viewBox="0 0 24 24"><path d="M4 5h16v3.4H4zM4 10.3h16v3.4H4zM4 15.6h16V19H4z"/></svg>`,
  share: `<svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="2.6"/><circle cx="17.5" cy="5.5" r="2.6"/><circle cx="17.5" cy="18.5" r="2.6"/><path d="m8.3 10.8 7-3.9m-7 6.2 7 3.9" stroke="currentColor" stroke-width="2" fill="none"/></svg>`,
  engine: `<svg viewBox="0 0 24 24"><path d="M7 4h6v2h3l2 3h1.5v-2H21v10h-1.5v-2H18l-2 3H9l-2-2H5v2H3V9h2V7h2z"/><rect x="10" y="9.5" width="4" height="5" rx="1" fill="#0d1a12"/></svg>`,
  tire: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="currentColor"/><circle cx="12" cy="12" r="4" fill="#0d1a12"/><path d="M12 3v5M12 16v5M3 12h5M16 12h5M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6" stroke="#0d1a12" stroke-width="1.6"/></svg>`,
  energy: `<svg viewBox="0 0 24 24"><rect x="3" y="8" width="15" height="8" rx="2"/><path d="M19 10.4V13.6h2z" /><path d="M10.8 9.2 7.6 13h2.2l-1 2.8 3.6-4.2H10z" fill="#0d1a12"/></svg>`,
  nitro: `<svg viewBox="0 0 24 24"><path d="M12 2c2.8 3.2 6 6.6 6 10.8A6 6 0 016 12.8C6 8.6 9.2 5.2 12 2z"/><path d="M12 8c1.4 1.7 2.6 3.2 2.6 5a2.6 2.6 0 11-5.2 0c0-1.8 1.2-3.3 2.6-5z" fill="#0d1a12"/></svg>`,
  core: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M13.6 5.6 8.4 12.6h2.8L9.8 18.4 15.6 11.4h-3z" fill="#0d1a12"/></svg>`,
  zap: `<svg viewBox="0 0 24 24"><path d="M13.5 2 5 13.5h5L8.5 22 19 9.5h-5.8z"/></svg>`,
  bolt: `<svg viewBox="0 0 24 24"><path d="M13.5 2 5 13.5h5L8.5 22 19 9.5h-5.8z"/></svg>`,
  lock: `<svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 018 0v3" stroke="currentColor" stroke-width="2.4" fill="none"/></svg>`,
  star: `<svg viewBox="0 0 24 24"><path d="M12 2.8 14.9 8.6l6.4.9-4.6 4.5 1.1 6.4L12 17.4l-5.8 3 1.1-6.4L2.7 9.5l6.4-.9z"/></svg>`
};

/* 分享平台配置（海外主流） */
const SHARE_PLATFORMS = [
  { id: "facebook", name: "Facebook", color: "#1877f2", url: (u, txt) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}&quote=${encodeURIComponent(txt)}` },
  { id: "x", name: "X (Twitter)", color: "#111111", url: (u, txt) => `https://twitter.com/intent/tweet?url=${encodeURIComponent(u)}&text=${encodeURIComponent(txt)}` },
  { id: "reddit", name: "Reddit", color: "#ff4500", url: (u, txt) => `https://www.reddit.com/submit?url=${encodeURIComponent(u)}&title=${encodeURIComponent(txt)}` },
  { id: "whatsapp", name: "WhatsApp", color: "#25d366", url: (u, txt) => `https://api.whatsapp.com/send?text=${encodeURIComponent(txt + " " + u)}` },
  { id: "telegram", name: "Telegram", color: "#229ed9", url: (u, txt) => `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(txt)}` },
  { id: "linkedin", name: "LinkedIn", color: "#0a66c2", url: (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}` },
  { id: "youtube", name: "YouTube", color: "#ff0000", card: true },
  { id: "tiktok", name: "TikTok", color: "#010101", card: true },
  { id: "instagram", name: "Instagram", color: "linear-gradient(45deg,#f09433,#e6683c,#dc2743,#cc2366,#bc1888)", card: true }
];

const PLATFORM_GLYPHS = {
  facebook: `<svg viewBox="0 0 24 24"><path d="M14 8.5V7c0-.8.2-1.2 1.3-1.2H17V3h-2.6C11.6 3 10.5 4.5 10.5 7v1.5H8.5V12h2v9H14v-9h2.6l.4-3.5z"/></svg>`,
  x: `<svg viewBox="0 0 24 24"><path d="M17.7 3H21l-7.2 8.3L22 21h-6.6l-5.2-6.2L4.3 21H1l7.7-8.9L2 3h6.8l4.7 5.6zm-1.2 16h1.8L7.6 4.9H5.7z"/></svg>`,
  reddit: `<svg viewBox="0 0 24 24"><path d="M22 11.8a2.2 2.2 0 00-3.7-1.6 10.8 10.8 0 00-5.6-1.7l1-4.6 3.2.7a1.6 1.6 0 101.6-1.6 1.6 1.6 0 00-1.4.8L13.2 2a.5.5 0 00-.6.4l-1.2 5.4a10.9 10.9 0 00-5.7 1.7 2.2 2.2 0 10-2.4 3.6 4 4 0 000 .6c0 3.3 3.9 6 8.7 6s8.7-2.7 8.7-6a4 4 0 000-.6A2.2 2.2 0 0022 11.8zM7.5 13.3a1.5 1.5 0 111.5 1.5 1.5 1.5 0 01-1.5-1.5zm8.4 4.2a5.7 5.7 0 01-3.9 1.2 5.7 5.7 0 01-3.9-1.2.5.5 0 01.7-.7 4.8 4.8 0 003.2.9 4.8 4.8 0 003.2-.9.5.5 0 01.7.7zm-.4-2.7a1.5 1.5 0 111.5-1.5 1.5 1.5 0 01-1.5 1.5z"/></svg>`,
  whatsapp: `<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 00-8.6 15L2 22l5.2-1.4A10 10 0 1012 2zm5.5 14.1c-.2.7-1.3 1.3-1.9 1.4a3.9 3.9 0 01-1.8-.1 15 15 0 01-6.9-6c-.7-1.3-.7-2.4-.1-3.4.3-.4.6-.7.9-.7h.8c.2 0 .5 0 .7.5s.9 2.1 1 2.3a.7.7 0 010 .6 6 6 0 01-.9 1.2c-.2.2-.3.4-.1.7a10.4 10.4 0 004.6 4c.3.2.5.1.7-.1l1-1.2c.2-.3.5-.2.8-.1l2.2 1c.3.2.5.3.6.4a2.8 2.8 0 01-.6 1.5z"/></svg>`,
  telegram: `<svg viewBox="0 0 24 24"><path d="M21.9 4.4 18.6 20a1 1 0 01-1.5.7l-4.5-3.3-2.2 2.1a1 1 0 01-1.7-.4L7.2 14 2.7 12.5c-.9-.3-.9-.9-.2-1.2l18-7a1 1 0 011.4 1.1zM8.7 13.4l-.6 3.4 1-2.9 8.5-7.7z"/></svg>`,
  linkedin: `<svg viewBox="0 0 24 24"><path d="M4.98 3.5a2.5 2.5 0 11-.02 5 2.5 2.5 0 01.02-5zM3 9h4v12H3zM9.5 9h3.8v1.7h.1a4.2 4.2 0 013.8-2.1c4 0 4.8 2.7 4.8 6.1V21h-4v-5.6c0-1.3 0-3.1-1.9-3.1s-2.2 1.5-2.2 3V21h-4z"/></svg>`,
  youtube: `<svg viewBox="0 0 24 24"><path d="M23 7.5a4 4 0 00-2.8-2.8C18.2 4.2 12 4.2 12 4.2s-6.2 0-8.2.5A4 4 0 001 7.5 41.6 41.6 0 00.5 12 41.6 41.6 0 001 16.5a4 4 0 002.8 2.8c2 .5 8.2.5 8.2.5s6.2 0 8.2-.5a4 4 0 002.8-2.8A41.6 41.6 0 0023.5 12 41.6 41.6 0 0023 7.5zM9.8 15.3V8.7l5.7 3.3z"/></svg>`,
  tiktok: `<svg viewBox="0 0 24 24"><path d="M16.8 3a5.4 5.4 0 004.7 4.7v3.1a8.4 8.4 0 01-4.7-1.5v6.4a6.4 6.4 0 11-6.4-6.4 7 7 0 01.9.1v3.2a3.3 3.3 0 101.9 3V3z"/></svg>`,
  instagram: `<svg viewBox="0 0 24 24"><path d="M12 4.3c2.5 0 2.8 0 3.8.1a5.2 5.2 0 011.8.3 3.1 3.1 0 011.8 1.8 5.2 5.2 0 01.3 1.8c0 1 .1 1.3.1 3.8s0 2.8-.1 3.8a5.2 5.2 0 01-.3 1.8 3.1 3.1 0 01-1.8 1.8 5.2 5.2 0 01-1.8.3c-1 0-1.3.1-3.8.1s-2.8 0-3.8-.1a5.2 5.2 0 01-1.8-.3 3.1 3.1 0 01-1.8-1.8 5.2 5.2 0 01-.3-1.8c0-1-.1-1.3-.1-3.8s0-2.8.1-3.8a5.2 5.2 0 01.3-1.8 3.1 3.1 0 011.8-1.8 5.2 5.2 0 011.8-.3c1-.1 1.3-.1 3.8-.1zM12 2.2c-2.7 0-3 0-4 .1a7.4 7.4 0 00-2.5.5A5.2 5.2 0 002.8 5.5a7.4 7.4 0 00-.5 2.5c-.1 1-.1 1.3-.1 4s0 3 .1 4a7.4 7.4 0 00.5 2.5 5.2 5.2 0 002.7 2.7 7.4 7.4 0 002.5.5c1 .1 1.3.1 4 .1s3 0 4-.1a7.4 7.4 0 002.5-.5 5.2 5.2 0 002.7-2.7 7.4 7.4 0 00.5-2.5c.1-1 .1-1.3.1-4s0-3-.1-4a7.4 7.4 0 00-.5-2.5 5.2 5.2 0 00-2.7-2.7 7.4 7.4 0 00-2.5-.5c-1-.1-1.3-.1-4-.1zm0 4.8a5 5 0 105 5 5 5 0 00-5-5zm0 8.2a3.2 3.2 0 113.2-3.2 3.2 3.2 0 01-3.2 3.2zM18.4 6.8a1.2 1.2 0 11-1.2-1.2 1.2 1.2 0 011.2 1.2z"/></svg>`
};

class UI {
  constructor() {
    this.root = document.getElementById("ui");
    this.hudVisible = false;
    this._build();
  }

  /* ================ 静态骨架 ================ */
  _build() {
    this.root.innerHTML = `
      <!-- HUD -->
      <div id="hud" class="hidden">
        <div class="hud-tl">
          <div class="hud-player panel">
            <div class="hud-avatar">${ICONS.logo}</div>
            <div>
              <div class="hud-pname">${t("game_title")}</div>
              <div class="hud-pxp"><span id="hud-lv">${t("level_short")} 1</span> · <span id="hud-xp-txt">0/300 XP</span>
                <div class="xp-mini"><i id="hud-xp" style="width:0%"></i></div>
              </div>
            </div>
          </div>
          <div class="hud-badges">
            <div class="hud-chip">${ICONS.coin}<span id="hud-coins">0</span></div>
            <div class="hud-chip">${ICONS.gem}<span id="hud-gems">0</span></div>
          </div>
        </div>

        <div class="hud-top">
          <div class="hud-bars">
            <div class="hud-bar-row"><span class="hud-bar-label">${t("energy")}</span>
              <div class="hud-bar bar-energy"><i id="bar-energy"></i></div></div>
            <div class="hud-bar-row"><span class="hud-bar-label">${t("nitro")}</span>
              <div class="hud-bar bar-nitro"><i id="bar-nitro"></i></div></div>
          </div>
          <div class="hud-meters"><div class="mv"><span id="hud-meters">0</span><small>m</small></div><div class="mk">${t("meters")}</div></div>
          <div class="hud-best"><div class="bv" id="hud-best">0</div><div class="bk">${t("best")}</div></div>
        </div>

        <div class="hud-tr">
          <button class="btn-icon" id="btn-sound">${ICONS.sound}</button>
          <button class="btn-icon" id="btn-home">${ICONS.home}</button>
          <button class="btn-icon" id="btn-pause">${ICONS.pause}</button>
          <button class="btn-icon" id="btn-gear">${ICONS.gear}</button>
        </div>

        <div class="hud-hint hidden" id="hud-hint"></div>
        <div class="goal-flag hidden" id="goal-flag">${ICONS.flag}<span id="goal-flag-txt"></span></div>

        <div class="hud-bl">
          <div class="key-cap" id="key-brake">←</div>
          <div class="key-cap zap" id="key-nitro">${ICONS.zap}</div>
          <div class="key-cap" id="key-space">Space</div>
        </div>

        <div class="hud-bc">
          <div class="speedo"><span id="hud-speed">0</span><small>${t("speed_kmh")}</small></div>
        </div>

        <div class="hud-br">
          <button class="morph-btn" id="btn-morph" title="E">${ICONS.morph}</button>
          <button class="gas-btn" id="btn-gas" title="→">${ICONS.play}</button>
        </div>
      </div>

      <!-- 菜单（车库） -->
      <div id="menu" class="hidden">
        <div class="menu-top-left">
          <div class="menu-title panel">
            <div class="hud-avatar">${ICONS.logo}</div>
            <div>
              <div class="t-name">${t("game_title")}</div>
              <div class="t-zone" id="menu-zone"></div>
            </div>
          </div>
          <div class="hud-badges">
            <div class="hud-chip">${ICONS.coin}<span id="menu-coins">0</span></div>
            <div class="hud-chip">${ICONS.gem}<span id="menu-gems">0</span></div>
          </div>
          <div class="hud-chip">${t("level_short")} <span id="menu-lv">1</span>
            <div class="xp-mini"><i id="menu-xp" style="width:0%"></i></div>
          </div>
        </div>

        <div class="menu-tr">
          <button class="btn-icon" id="menu-sound">${ICONS.sound}</button>
          <button class="btn-icon" id="menu-share">${ICONS.share}</button>
        </div>

        <div class="menu-l">
          <button class="menu-side-btn" id="menu-garage">${ICONS.garage}<span>${t("garage")}</span></button>
          <button class="menu-side-btn" id="menu-levels">${ICONS.levels}<span>${t("levels")}</span></button>
        </div>

        <div class="menu-r">
          <button class="menu-side-btn gold" id="menu-best">${ICONS.star}<span>${t("best")}: <b id="menu-best-v">0</b> m</span></button>
        </div>

        <div class="menu-bottom">
          <div class="menu-goal">${ICONS.flag}<span id="menu-goal-txt"></span></div>
          <button class="btn menu-play" id="menu-play">${ICONS.play.replace('viewBox', 'width="26" height="26" viewBox')} ${t("play")}</button>
        </div>
      </div>

      <!-- 模态容器 -->
      <div id="modal-root"></div>

      <!-- Toast -->
      <div id="toast-wrap"></div>

      <!-- 域名锁 -->
      <div id="domain-lock" class="hidden">
        <div class="dl-box panel">
          <h2>${t("domain_lock_title")}</h2>
          <p>${t("domain_lock_msg")}</p>
          <div class="dl-count" id="dl-count">3.0${t("domain_lock_secs")}</div>
        </div>
      </div>
    `;
    this._wire();
  }

  _wire() {
    const $ = (id) => document.getElementById(id);
    // HUD 按钮
    $("btn-sound").onclick = () => this.toggleSound($("btn-sound"));
    $("btn-home").onclick = () => this.cb("toGarage")();
    $("btn-pause").onclick = () => this.cb("pause")();
    $("btn-gear").onclick = () => this.cb("pause")();
    // HUD 触控键
    const hold = (el, key) => {
      el.addEventListener("pointerdown", e => { e.preventDefault(); this.cb("input")(key, true); });
      el.addEventListener("pointerup", () => this.cb("input")(key, false));
      el.addEventListener("pointerleave", () => this.cb("input")(key, false));
    };
    hold($("btn-gas"), "gas");
    hold($("key-brake"), "brake");
    hold($("key-nitro"), "nitro");
    $("key-space").addEventListener("pointerdown", e => { e.preventDefault(); this.cb("jumpEdge")(); });
    $("btn-morph").addEventListener("pointerdown", e => { e.preventDefault(); this.cb("morphEdge")(); });
    // 菜单
    $("menu-play").onclick = () => this.cb("play")();
    $("menu-garage").onclick = () => this.showGarage();
    $("menu-levels").onclick = () => this.showLevels();
    $("menu-sound").onclick = () => this.toggleSound($("menu-sound"));
    $("menu-share").onclick = () => this.showShare();
    // 域名锁
    domain.onTick = (left) => {
      const el = $("dl-count");
      if (el) el.textContent = (left / 1000).toFixed(1) + t("domain_lock_secs");
    };
  }

  cb(name) {
    return this.handlers && this.handlers[name] ? this.handlers[name] : () => {};
  }
  on(handlers) { this.handlers = handlers; }

  t(key) { return t(key); }

  /* ================ 开屏加载 ================ */
  showLoading() {
    const el = document.createElement("div");
    el.id = "loading";
    el.innerHTML = `
      <div class="load-logo">
        <span class="l-volt">${t("game_title")}</span>
        <span class="l-ball"></span>
      </div>
      <div class="load-bar-wrap">
        <div class="load-bar-track"><div class="load-bar-fill" id="load-fill"></div></div>
        <div class="load-pct" id="load-pct">0%</div>
      </div>
      <div class="load-tip" id="load-tip"></div>
      <div class="load-brand">${t("loading_brand")}</div>`;
    document.body.appendChild(el);
    this.loadEl = el;
    // 轮播提示
    const tips = [t("loading_tip_1"), t("loading_tip_2"), t("loading_tip_3"), t("loading_tip_4"), t("loading_tip_5")];
    let i = 0;
    this._tipTimer = setInterval(() => {
      const tip = document.getElementById("load-tip");
      if (tip) tip.textContent = tips[i++ % tips.length];
    }, 2200);
    document.getElementById("load-tip").textContent = tips[0];
  }

  setLoadProgress(p) {
    const f = document.getElementById("load-fill");
    const pct = document.getElementById("load-pct");
    if (f) f.style.width = Math.round(p * 100) + "%";
    if (pct) pct.textContent = Math.round(p * 100) + "% " + t("loading_pct");
  }

  hideLoading() {
    clearInterval(this._tipTimer);
    if (this.loadEl) {
      const el = this.loadEl;
      el.style.transition = "opacity .5s";
      el.style.opacity = "0";
      setTimeout(() => el.remove(), 520);
      this.loadEl = null;
    }
  }

  /* ================ HUD ================ */
  showHUD(v) {
    this.hudVisible = v;
    document.getElementById("hud").classList.toggle("hidden", !v);
    document.getElementById("menu").classList.toggle("hidden", v || this.menuHidden);
  }

  showMenu(v) {
    this.menuHidden = !v;
    document.getElementById("menu").classList.toggle("hidden", !v);
    if (v) {
      document.getElementById("hud").classList.add("hidden");
      this.refreshMenuStats();
    }
  }

  refreshMenuStats() {
    const lv = this.currentLevel || 1;
    const level = LEVELS[lv - 1];
    const biome = CFG.biomes[level.biome];
    document.getElementById("menu-coins").textContent = save.data.coins;
    document.getElementById("menu-gems").textContent = save.data.gems;
    document.getElementById("menu-lv").textContent = save.data.playerLevel;
    const xp = save.xpProgress();
    document.getElementById("menu-xp").style.width = (xp.pct * 100).toFixed(1) + "%";
    document.getElementById("menu-best-v").textContent = save.data.bestMeters;
    document.getElementById("menu-zone").textContent = `${t("biome_" + biome.id)} · ${this.levelName(lv)} (${lv}/${MAX_LEVEL})`;
    document.getElementById("menu-goal-txt").textContent = `${t("goal_flag")}: ${level.goal} m → ${level.bonus} ${t("goal_reward")}`;
  }

  levelName(i) {
    const idx = LEVELS[i - 1] ? i - 1 : 0;
    return i18n.isZh ? LEVEL_NAMES.zh[idx] : LEVEL_NAMES.en[idx];
  }

  updateMeters(m) { document.getElementById("hud-meters").textContent = m; }
  updateBest(b) { document.getElementById("hud-best").textContent = b; }
  updateEnergy(p) { const el = document.getElementById("bar-energy"); if (el) el.style.width = (p * 100).toFixed(1) + "%"; }
  updateNitro(p) { const el = document.getElementById("bar-nitro"); if (el) el.style.width = (p * 100).toFixed(1) + "%"; }
  updateSpeed(v) { document.getElementById("hud-speed").textContent = Math.round(v * 3.6); }
  updateCoins(c, g) {
    const a = document.getElementById("hud-coins"), b = document.getElementById("hud-gems");
    if (a) a.textContent = c;
    if (b) b.textContent = g;
  }
  updateLevelBadge(id) {
    const lv = document.getElementById("hud-lv");
    const xpEl = document.getElementById("hud-xp");
    const xpTxt = document.getElementById("hud-xp-txt");
    if (lv) lv.textContent = `${t("level_short")} ${save.data.playerLevel}`;
    const xp = save.xpProgress();
    if (xpEl) xpEl.style.width = (xp.pct * 100).toFixed(1) + "%";
    if (xpTxt) xpTxt.textContent = `${Math.round(xp.cur)}/${Math.round(xp.need)} XP`;
  }

  setHint(txt) {
    const el = document.getElementById("hud-hint");
    if (!el) return;
    if (!txt) { el.classList.add("hidden"); return; }
    el.innerHTML = txt;
    el.classList.remove("hidden");
  }

  showGoalFlag(goal, bonus) {
    const el = document.getElementById("goal-flag");
    el.classList.remove("hidden");
    document.getElementById("goal-flag-txt").textContent = `${t("goal_flag")}: ${goal} m → ×2 ${t("goal_reward")}`;
    setTimeout(() => el.classList.add("hidden"), 4200);
  }

  pulseMorph() {
    const b = document.getElementById("btn-morph");
    b.classList.add("armed");
    setTimeout(() => b.classList.remove("armed"), 900);
  }

  toggleSound(btn) {
    const on = !save.data.settings.sound;
    save.data.settings.sound = on;
    save.flush();
    this.cb("sound")(on);
    btn.innerHTML = on ? ICONS.sound : ICONS.soundOff;
  }

  syncSoundIcon() {
    const on = save.data.settings.sound;
    ["btn-sound", "menu-sound"].forEach(id => {
      const b = document.getElementById(id);
      if (b) b.innerHTML = on ? ICONS.sound : ICONS.soundOff;
    });
  }

  /* ================ 通用模态 ================ */
  _modal(html, dismissable = true) {
    const root = document.getElementById("modal-root");
    // 防堆叠：先清掉已有弹框
    root.innerHTML = "";
    const wrap = document.createElement("div");
    wrap.className = "overlay";
    wrap.innerHTML = `<div class="modal panel">${html}</div>`;
    if (dismissable) {
      wrap.addEventListener("pointerdown", e => { if (e.target === wrap) { wrap.remove(); this._activeModal = null; } });
    }
    root.appendChild(wrap);
    this._activeModal = wrap;
    return wrap;
  }

  _closeModal() {
    // 清空全部弹框（避免堆叠残留）
    const root = document.getElementById("modal-root");
    if (root) root.innerHTML = "";
    this._activeModal = null;
  }

  toast(msg, kind = "") {
    const wrap = document.getElementById("toast-wrap");
    const el = document.createElement("div");
    el.className = "toast " + kind;
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => { el.style.transition = "opacity .3s"; el.style.opacity = "0"; setTimeout(() => el.remove(), 320); }, 2000);
  }

  /* ================ 车库升级 ================ */
  showGarage() {
    const ups = [
      { key: "engine", ico: ICONS.engine, name: t("up_engine"), desc: t("up_engine_d") },
      { key: "grip", ico: ICONS.tire, name: t("up_grip"), desc: t("up_grip_d") },
      { key: "energy", ico: ICONS.energy, name: t("up_energy"), desc: t("up_energy_d") },
      { key: "nitro", ico: ICONS.nitro, name: t("up_nitro"), desc: t("up_nitro_d") },
      { key: "core", ico: ICONS.core, name: t("up_core"), desc: t("up_core_d") }
    ];
    const rows = ups.map(u => {
      const lv = save.upgradeLevel(u.key);
      const max = CFG.economy.upgrades[u.key].max;
      const cost = CFG.economy.upgrades[u.key].cost(lv);
      const maxed = lv >= max;
      const pips = Array.from({ length: max }, (_, i) => `<i class="${i < lv ? "on" : ""}"></i>`).join("");
      return `
        <div class="up-row">
          <div class="up-ico">${u.ico}</div>
          <div class="up-info">
            <div class="up-name">${u.name} <span style="color:var(--volt);font-size:12px">LV.${lv}</span></div>
            <div class="up-desc">${u.desc}</div>
            <div class="up-pips">${pips}</div>
          </div>
          <button class="btn small up-btn" data-up="${u.key}" ${maxed ? "disabled" : ""}>
            ${maxed ? t("garage_max") : `<span class="cost">${ICONS.coin}${cost}</span>`}
          </button>
        </div>`;
    }).join("");

    const m = this._modal(`
      <div class="panel-title">${t("garage_title")}</div>
      <div class="modal-body">${rows}</div>
      <div class="modal-foot"><button class="btn dark" id="garage-close">${t("back")}</button></div>
    `);
    m.querySelectorAll("[data-up]").forEach(btn => {
      btn.onclick = () => {
        const key = btn.dataset.up;
        const lv = save.upgradeLevel(key);
        const cost = CFG.economy.upgrades[key].cost(lv);
        if (save.data.coins < cost) { this.toast(t("not_enough_coins"), "bad"); return; }
        save.addCoins(-cost);
        save.buyUpgrade(key);
        this.cb("upgraded")();
        this.toast(`${t("up_" + key)} LV.${lv + 1}!`, "gold");
        audio.play("upgrade", 0.5);
        this._closeModal();
        this.showGarage();
        this.refreshMenuStats();
      };
    });
    m.querySelector("#garage-close").onclick = () => this._closeModal();
  }

  /* ================ 关卡选择 ================ */
  showLevels() {
    const cells = LEVELS.map((lv, idx) => {
      const i = idx + 1;
      const locked = i > save.data.unlocked;
      const cleared = save.isCleared(i);
      const isNext = i === save.data.unlocked;
      const biome = CFG.biomes[lv.biome];
      return `
        <div class="lv-cell ${locked ? "locked" : ""} ${cleared ? "done" : ""} ${isNext ? "next" : ""}" data-lv="${i}">
          ${locked ? `<div class="lockico">${ICONS.lock}</div>` : ""}
          <div class="n">${i}</div>
          <div class="bn">${t("biome_" + biome.id)}</div>
          <div class="dist">${lv.goal}m</div>
          <div class="stars">${cleared ? "★" : ""}</div>
        </div>`;
    }).join("");

    const m = this._modal(`
      <div class="panel-title">${t("levels_title")}</div>
      <div class="modal-body"><div class="lv-grid">${cells}</div></div>
      <div class="modal-foot"><button class="btn dark" id="levels-close">${t("back")}</button></div>
    `, false);
    m.querySelectorAll(".lv-cell").forEach(cell => {
      cell.onclick = () => {
        const i = +cell.dataset.lv;
        if (i > save.data.unlocked) { this.toast(t("levels_locked"), "bad"); return; }
        this._closeModal();
        this.cb("selectLevel")(i);
      };
    });
    m.querySelector("#levels-close").onclick = () => this._closeModal();
  }

  /* ================ 暂停 / 设置 ================ */
  showPause() {
    const m = this._modal(`
      <div class="panel-title">${t("pause_title")}</div>
      <div class="modal-foot" style="flex-direction:column;align-items:stretch;padding:10px 34px 24px">
        <button class="btn" id="p-resume" style="width:100%">${t("resume")}</button>
        <button class="btn dark" id="p-restart" style="width:100%">${t("restart")}</button>
        <button class="btn dark" id="p-garage" style="width:100%">${t("paused_to_garage")}</button>
      </div>
    `);
    m.querySelector("#p-resume").onclick = () => { this._closeModal(); this.cb("resume")(); };
    m.querySelector("#p-restart").onclick = () => { this._closeModal(); this.cb("restart")(); };
    m.querySelector("#p-garage").onclick = () => { this._closeModal(); this.cb("toGarage")(); };
  }

  /* ================ 通关结算 ================ */
  showClear(distance, coins, bonus, total, hasNext) {
    const m = this._modal(`
      <div class="panel-title">${t("clear_title")}</div>
      <div class="result-icon">🏆</div>
      <div class="result-rows">
        <div class="result-row"><span>${t("clear_distance")}</span><b>${distance} m</b></div>
        <div class="result-row"><span>${t("clear_coins")}</span><b>${ICONS.coin} ${coins}</b></div>
        <div class="result-row"><span>${t("clear_bonus")}</span><b>${ICONS.coin} ${bonus}</b></div>
        <div class="result-row total"><span>${t("clear_total")}</span><b>${total}</b></div>
      </div>
      <div class="result-sub">${t("clear_next_unlocked")}</div>
      <div class="modal-foot">
        <button class="btn dark" id="c-double">${ICONS.play.replace('viewBox', 'width="18" height="18" viewBox')} ${t("double_coins_btn")}</button>
        ${hasNext ? `<button class="btn" id="c-next">${t("next_level")}</button>` : ""}
        <button class="btn dark" id="c-garage">${t("garage")}</button>
      </div>
    `, false);
    m.querySelector("#c-double").onclick = async () => {
      const ok = await ads.showRewarded("doubleCoins");
      if (ok) {
        save.addCoins(total);
        this.toast(`+${total} ${t("coins")}!`, "gold");
        m.querySelector("#c-double").disabled = true;
      }
    };
    const nextBtn = m.querySelector("#c-next");
    if (nextBtn) nextBtn.onclick = () => { this._closeModal(); this.cb("nextLevel")(); };
    m.querySelector("#c-garage").onclick = () => { this._closeModal(); this.cb("toGarage")(); };
  }

  /* ================ 失败结算 ================ */
  showFail(distance, goal, coins) {
    const m = this._modal(`
      <div class="panel-title" style="color:#ffb3a3">${t("fail_title")}</div>
      <div class="result-icon fail">💀</div>
      <div class="result-rows">
        <div class="result-row"><span>${t("fail_distance")}</span><b>${distance} / ${goal} m</b></div>
        <div class="result-row"><span>${t("clear_coins")}</span><b>${ICONS.coin} ${coins}</b></div>
      </div>
      <div class="modal-foot">
        <button class="btn" id="f-revive">${t("revive_btn")}</button>
        <button class="btn dark" id="f-retry">${t("retry")}</button>
        <button class="btn dark" id="f-giveup">${t("give_up")}</button>
      </div>
    `, false);
    m.querySelector("#f-revive").onclick = async () => {
      const ok = await ads.showRewarded("revive");
      if (ok) { this._closeModal(); this.cb("revive")(); }
    };
    m.querySelector("#f-retry").onclick = () => { this._closeModal(); this.cb("restart")(); };
    m.querySelector("#f-giveup").onclick = () => { this._closeModal(); this.cb("toGarage")(); };
  }

  /* ================ 分享面板 ================ */
  showShare() {
    const gameUrl = "https://pipygames.com";
    const btns = SHARE_PLATFORMS.map(p => `
      <div class="share-btn" data-p="${p.id}">
        <div class="si" style="background:${p.color}">${PLATFORM_GLYPHS[p.id]}</div>
        <span>${p.name}</span>
      </div>`).join("");

    const m = this._modal(`
      <div class="panel-title">${t("share_title")}</div>
      <div class="share-name-row">
        <input id="share-name" maxlength="18" placeholder="${t("share_name_ph")}" value="${save.data.nickname || ""}" />
        <button class="btn small" id="share-go">${t("share_start")}</button>
      </div>
      <div class="share-grid">${btns}</div>
      <div class="modal-foot"><button class="btn dark" id="share-close">${t("back")}</button></div>
    `);

    const getMsg = () => {
      const name = (m.querySelector("#share-name").value || "A racer").trim();
      save.data.nickname = name; save.flush();
      const title = i18n.isZh ? CFG.meta.titleZh : CFG.meta.title;
      return `@${name} ${t("share_text")} #Voltroll`;
    };

    m.querySelector("#share-go").onclick = async () => {
      const msg = getMsg();
      const url = gameUrl;
      // 移动端优先原生分享
      if (navigator.share) {
        try {
          await navigator.share({ title: CFG.meta.title, text: msg, url });
          this.cb("trackShare")("native");
          return;
        } catch (e) { /* 用户取消 → 继续 */ }
      }
      try { await navigator.clipboard.writeText(msg + " " + url); this.toast(t("share_copy_ok"), "gold"); } catch (e) {}
      this.cb("trackShare")("copy");
    };

    m.querySelectorAll(".share-btn").forEach(el => {
      el.onclick = async () => {
        const p = SHARE_PLATFORMS.find(x => x.id === el.dataset.p);
        const msg = getMsg();
        this.cb("trackShare")(p.id);
        if (p.card) {
          // Canvas 生成分享卡片 → 下载 PNG + 复制链接
          await this._makeShareCard(msg, gameUrl);
          try { await navigator.clipboard.writeText(msg + " " + gameUrl); } catch (e) {}
          this.toast(t("share_card_made"), "gold");
          return;
        }
        window.open(p.url(gameUrl, msg), "_blank");
      };
    });
    m.querySelector("#share-close").onclick = () => this._closeModal();
  }

  /** Canvas 分享卡片：游戏截图风底图 + 昵称 + logo + 网址 → PNG 下载 */
  async _makeShareCard(msg, url) {
    const W = 800, H = 420;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const x = c.getContext("2d");
    // 背景：丛林渐变 + 光斑
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0a140e"); g.addColorStop(0.6, "#17301f"); g.addColorStop(1, "#1f4429");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) {
      x.fillStyle = `rgba(53,224,184,${Math.random() * 0.14})`;
      x.beginPath(); x.arc(Math.random() * W, Math.random() * H, Math.random() * 3 + 1, 0, 7); x.fill();
    }
    // 能量球
    const bg = x.createRadialGradient(W * 0.78, H * 0.34, 8, W * 0.78, H * 0.34, 78);
    bg.addColorStop(0, "#d8fff2"); bg.addColorStop(0.5, "#35e0b8"); bg.addColorStop(1, "#0a4a3c");
    x.fillStyle = bg;
    x.beginPath(); x.arc(W * 0.78, H * 0.34, 74, 0, 7); x.fill();
    x.strokeStyle = "rgba(255,255,255,.5)"; x.lineWidth = 3; x.stroke();
    // 闪电
    x.fillStyle = "#f2b93c";
    x.beginPath();
    x.moveTo(W * 0.79, H * 0.16); x.lineTo(W * 0.73, H * 0.38); x.lineTo(W * 0.78, H * 0.38);
    x.lineTo(W * 0.75, H * 0.54); x.lineTo(W * 0.84, H * 0.32); x.lineTo(W * 0.785, H * 0.32);
    x.closePath(); x.fill();
    // 标题
    x.fillStyle = "#eef6ee";
    x.font = "900 64px 'Segoe UI', sans-serif";
    x.shadowColor = "rgba(53,224,184,.8)"; x.shadowBlur = 24;
    x.fillText("VOLTROLL", 52, 108);
    x.shadowBlur = 0;
    // 文案
    x.font = "700 26px 'Segoe UI', sans-serif";
    x.fillStyle = "#a8c2ae";
    const lines = msg.match(/.{1,30}(\s|$)/g) || [msg];
    lines.slice(0, 3).forEach((ln, i) => x.fillText(ln.trim(), 52, 178 + i * 40));
    // 网址徽章
    x.fillStyle = "#f2b93c";
    _rr(x, 52, H - 96, 330, 54, 27);
    x.fill();
    x.fillStyle = "#2a1c04";
    x.font = "800 26px 'Segoe UI', sans-serif";
    x.fillText("▶ " + url.replace("https://", ""), 76, H - 60);
    // logo 点
    x.fillStyle = "#35e0b8";
    x.beginPath(); x.arc(56, H - 69, 14, 0, 7); x.fill();

    const blob = await new Promise(res => c.toBlob(res, "image/png"));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "voltroll-share.png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  /* ================ 域名锁 ================ */
  showDomainLock() {
    document.getElementById("domain-lock").classList.remove("hidden");
  }
}

function _rr(x, px, py, w, h, r) {
  x.beginPath();
  x.moveTo(px + r, py);
  x.arcTo(px + w, py, px + w, py + h, r);
  x.arcTo(px + w, py + h, px, py + h, r);
  x.arcTo(px, py + h, px, py, r);
  x.arcTo(px, py, px + w, py, r);
  x.closePath();
}

export const ui = new UI();
export default ui;
