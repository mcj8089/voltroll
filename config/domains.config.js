/**
 * VOLTROLL · 域名锁配置
 * ------------------------------------------------------------------
 * 只有 allowedHosts 里的域名（含子域）可以正常游玩；
 * 其他域名下：游戏照常加载 → 加载完成后等待 redirectDelayMs（3 秒）
 *            → 自动跳转到 redirectUrl。
 * 这份配置通过 SDK.init({ domain }) 覆盖 SDK 默认值，是唯一权威来源。
 */

export const DOMAIN_CONFIG = {
  enabled: true,

  allowedHosts: [
    "localhost",
    "127.0.0.1",
    "::1",
    "pipygames.com",
    "www.pipygames.com"
  ],

  redirectUrl: "https://pipygames.com",
  redirectDelayMs: 3000,

  // 本地双击 single.html（file://）调试时放行。上线打包前建议改 false
  allowFileProtocol: true,
  allowIframe: true,
  debug: false
};

export default DOMAIN_CONFIG;
