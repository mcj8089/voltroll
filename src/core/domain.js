/**
 * VOLTROLL · 域名锁（SDK 兜底实现）
 * 规则：白名单域名正常游玩；其他域名加载完成后等待 3 秒跳转 pipygames.com。
 * SDK（GameSDK.protect.guardDomain）存在时优先走 SDK。
 */

import { DOMAIN_CONFIG } from "../../config/domains.config.js";

class DomainGuard {
  constructor() {
    this.locked = false;
    this.onTick = null;
    this.onLock = null;
  }

  static normalize(h) { return String(h || "").toLowerCase().replace(/\.$/, ""); }

  static matchHost(host, pattern) {
    const h = DomainGuard.normalize(host);
    let p = DomainGuard.normalize(pattern);
    if (!h || !p) return false;
    if (p.startsWith("*.")) p = p.slice(2);
    return h === p || h.endsWith("." + p);
  }

  get allowed() {
    if (!DOMAIN_CONFIG.enabled) return true;
    if (DOMAIN_CONFIG.allowFileProtocol && location.protocol === "file:") return true;
    if (DOMAIN_CONFIG.allowIframe) {
      try { if (window.self !== window.top) return true; } catch (e) { /* 跨域 iframe */ }
    }
    const host = location.hostname;
    return DOMAIN_CONFIG.allowedHosts.some(p => DomainGuard.matchHost(host, p));
  }

  /** 返回 true=已锁（外层应显示遮罩并倒计时） */
  guard() {
    // SDK 优先
    const sdk = window.GameSDK;
    if (sdk && sdk.protect && sdk.protect.guardDomain) {
      try {
        sdk.init && sdk.init({ domain: DOMAIN_CONFIG });
        let handled = false;
        sdk.protect.guardDomain({
          onLock: (delay) => { handled = true; this._runLock(delay); this.onLock && this.onLock(delay); },
          onTick: (left) => this.onTick && this.onTick(left)
        });
        if (handled || !this.allowed) { this.locked = true; return true; }
        return false;
      } catch (e) { /* 落回本地实现 */ }
    }
    if (!this.allowed) { this._runLock(DOMAIN_CONFIG.redirectDelayMs); this.onLock && this.onLock(DOMAIN_CONFIG.redirectDelayMs); this.locked = true; return true; }
    return false;
  }

  _runLock(delay) {
    this.locked = true;
    const t0 = performance.now();
    const tick = () => {
      const left = Math.max(0, delay - (performance.now() - t0));
      this.onTick && this.onTick(left);
      if (left <= 0) {
        try { location.href = DOMAIN_CONFIG.redirectUrl; } catch (e) {}
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}

export const domain = new DomainGuard();
export default domain;
