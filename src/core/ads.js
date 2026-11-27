/**
 * VOLTROLL · 广告封装
 * SDK（GameSDK.ads）存在时走 SDK；否则本地 mock 降级（不发广告、直接成功/跳过）。
 * 广告位：revive / doubleCoins / stageClear / gameOver（见 config/ads.config.js）
 */

import { ADS_CONFIG } from "../../config/ads.config.js";

class Ads {
  constructor() {
    this.onAdStart = null;   // (placement) => void
    this.onAdEnd = null;     // (placement, completed) => void
    this._overlay = null;
  }

  _sdkAds() { const s = window.GameSDK; return s && s.ads ? s.ads : null; }

  _overlayEl() {
    if (this._overlay) return this._overlay;
    const el = document.createElement("div");
    el.id = "ad-overlay";
    el.innerHTML = `
      <div class="ad-tag">ADVERTISMENT</div>
      <div class="ad-box" id="ad-slot"></div>
      <div class="ad-count" id="ad-count"></div>`;
    document.body.appendChild(el);
    this._overlay = el;
    return el;
  }

  _showMock(placement, ms, resolve) {
    const el = this._overlayEl();
    const slot = el.querySelector("#ad-slot");
    const count = el.querySelector("#ad-count");
    slot.textContent = "AD · " + placement.toUpperCase();
    el.classList.add("show");
    this.onAdStart && this.onAdStart(placement);
    const t0 = performance.now();
    const tick = () => {
      const left = Math.max(0, ms - (performance.now() - t0));
      count.textContent = "Skip in " + (left / 1000).toFixed(1) + "s";
      if (left <= 0) {
        el.classList.remove("show");
        this.onAdEnd && this.onAdEnd(placement, true);
        resolve(true);
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /** 激励视频：resolve(true) 表示看完可发奖 */
  showRewarded(placement) {
    const sdkAds = this._sdkAds();
    if (sdkAds) {
      // SDK 广告未启用（enabled:false）→ 自动降级为直接成功，不阻塞发奖
      if (sdkAds.enabled === false) return Promise.resolve(true);
      return sdkAds.showRewarded(placement).catch(() => false);
    }
    if (!ADS_CONFIG.enabled) return Promise.resolve(true); // 无 SDK → 直接成功
    return new Promise(res => this._showMock(placement, ADS_CONFIG.global.simulateMs, res));
  }

  /** 插屏：静默失败 */
  showInterstitial(placement) {
    const sdkAds = this._sdkAds();
    if (sdkAds) {
      if (sdkAds.enabled === false) return;
      try { sdkAds.showInterstitial(placement); } catch (e) {}
      return;
    }
    if (!ADS_CONFIG.enabled) return;
    this._showMock(placement, ADS_CONFIG.global.simulateMs, () => {});
  }

  canShow(placement) {
    const sdkAds = this._sdkAds();
    if (sdkAds && sdkAds.canShow) return !!sdkAds.canShow(placement);
    return true;
  }
}

export const ads = new Ads();
export default ads;
