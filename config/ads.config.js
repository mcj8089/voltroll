/**
 * VOLTROLL · 广告位配置（预留，随时可开）
 * ------------------------------------------------------------------
 * 现在没有广告账号 → enabled:false，所有广告调用自动降级成「不发广告、不阻塞」。
 * 广告位约定（与公共 SDK 一致）：
 *   revive        激励视频：能量耗尽后看广告原地复活
 *   doubleCoins   激励视频：结算金币翻倍
 *   stageClear    插屏：每 3 关插一次
 *   gameOver      插屏：失败结算时插（默认关）
 */

export const ADS_CONFIG = {
  enabled: false,
  provider: "mock",
  testMode: true,

  global: {
    pauseGameDuringAd: true,
    muteAudioDuringAd: true,
    fillTimeoutMs: 9000,
    simulateMs: 1300
  },

  placements: {
    revive:      { enabled: true,  id: "voltroll_revive" },
    doubleCoins: { enabled: true,  id: "voltroll_double" },
    stageClear:  { enabled: true,  id: "voltroll_stage", everyN: 3 },
    gameOver:    { enabled: false, id: "voltroll_over" }
  }
};

export default ADS_CONFIG;
