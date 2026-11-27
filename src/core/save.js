/**
 * VOLTROLL · 存档
 * localStorage 持久化：金币/宝石/等级/XP/解锁进度/升级/最佳距离/设置。
 * SDK 存在时走 SDK.shield 防篡改，否则本地 JSON。
 */

const KEY = "voltroll_save_v1";

const DEFAULTS = {
  coins: 0,
  gems: 0,
  xp: 0,
  playerLevel: 1,
  unlocked: 1,            // 已解锁到的关卡 id
  cleared: {},            // { levelId: bestDistance }
  upgrades: { engine: 0, grip: 0, energy: 0, nitro: 0, core: 0 },
  bestMeters: 0,
  settings: { sound: true, quality: "high" },
  nickname: ""
};

class Save {
  constructor() {
    this.data = this._load();
  }

  _load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return structuredClone(DEFAULTS);
      const obj = JSON.parse(raw);
      return { ...structuredClone(DEFAULTS), ...obj,
        upgrades: { ...DEFAULTS.upgrades, ...(obj.upgrades || {}) },
        settings: { ...DEFAULTS.settings, ...(obj.settings || {}) } };
    } catch (e) {
      return structuredClone(DEFAULTS);
    }
  }

  flush() {
    try {
      const sdk = window.GameSDK;
      const payload = sdk && sdk.shield ? sdk.shield.save(this.data) : this.data;
      localStorage.setItem(KEY, JSON.stringify(payload));
    } catch (e) { /* 隐私模式等：静默 */ }
  }

  /* -------- 经济 -------- */
  addCoins(n) { this.data.coins = Math.max(0, this.data.coins + n); this.flush(); }
  addGems(n) { this.data.gems = Math.max(0, this.data.gems + n); this.flush(); }

  addXp(n) {
    this.data.xp += n;
    // 升级曲线：levelXpBase * step^(lv-1)
    const { levelXpBase, levelXpStep } = window.__VOLT_ECON__ || { levelXpBase: 300, levelXpStep: 1.35 };
    let lv = this.data.playerLevel;
    let need = levelXpBase * Math.pow(levelXpStep, lv - 1);
    while (this.data.xp >= need) {
      this.data.xp -= need;
      lv++;
      need = levelXpBase * Math.pow(levelXpStep, lv - 1);
      this.levelUpCb && this.levelUpCb(lv);
    }
    this.data.playerLevel = lv;
    this.flush();
  }

  xpProgress() {
    const { levelXpBase, levelXpStep } = window.__VOLT_ECON__ || { levelXpBase: 300, levelXpStep: 1.35 };
    const lv = this.data.playerLevel;
    const need = levelXpBase * Math.pow(levelXpStep, lv - 1);
    return { cur: this.data.xp, need, pct: Math.min(1, this.data.xp / need) };
  }

  /* -------- 关卡 -------- */
  unlockNext(id) {
    if (id + 1 > this.data.unlocked) { this.data.unlocked = Math.min(id + 1, 50); this.flush(); }
  }
  setLevelBest(id, meters) {
    const prev = this.data.cleared[id] || 0;
    if (meters > prev) { this.data.cleared[id] = Math.round(meters); }
    if (meters > this.data.bestMeters) { this.data.bestMeters = Math.round(meters); }
    this.flush();
  }
  isCleared(id) { return !!this.data.cleared[id]; }

  /* -------- 升级 -------- */
  upgradeLevel(key) { return this.data.upgrades[key] || 0; }
  canUpgrade(key, max) { return this.upgradeLevel(key) < max; }
  buyUpgrade(key) { this.data.upgrades[key] = this.upgradeLevel(key) + 1; this.flush(); }
}

export const save = new Save();
export default save;
