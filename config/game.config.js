/**
 * VOLTROLL · 全局数值配置
 * ------------------------------------------------------------------
 * 只放「可调参数」，不放逻辑。想改手感、难度、经济、生物群系，改这一个文件即可。
 *   meta      —— 游戏身份（id / 标题 / 版本）
 *   camera    —— 侧向跟随相机（原作为横屏 2.5D 物理驾驶）
 *   physics   —— 车辆 / 球形态共享物理（重力、地面弹力、空气控制）
 *   truck     —— 卡车形态手感（原作对齐：加速爬坡、悬挂、撞毁能量）
 *   ball      —— 球形态手感（原作对齐：E 变形、Space 跳跃、滚动惯性）
 *   energy    —— 能量规则（撞击掉能量、归零失败）
 *   nitro     —— 氮气规则
 *   economy   —— 金币/宝石/经验/升级
 *   biomes    —— 5 大生物群系主题（雨林/沙漠/冰原/火山/霓虹峡谷）
 */

export const GAME_CONFIG = {
  meta: {
    id: "voltroll",
    title: "Voltroll",
    titleZh: "雷滚狂飙",
    version: "1.0.0",
    tagline: "Morph Truck · Ball Physics Runner",
    taglineZh: "卡车变形能量球 · 物理闯关",
    brand: "PIPYGAMES.COM"
  },

  /* ============================ 相机 ============================ */
  camera: {
    fov: 55,
    near: 0.1,
    far: 900,
    // 侧向跟随（原作视角：车在画面左 1/3，朝右前进）
    offsetX: -4.6,        // 相机落后于车的距离（米）
    offsetY: 3.4,         // 相机高于车
    offsetZ: 13.5,        // 相机在 z 轴上拉出的观察距离
    lookAheadX: 7.0,      // 视线向前预留
    followLerp: 5.2,      // 位置平滑
    lookLerp: 6.5,
    speedFov: 9,          // 高速时 FOV 增量（速度感）
    shakeDecay: 6.0
  },

  /* ============================ 物理 ============================ */
  physics: {
    gravity: -30,
    fixedDt: 1 / 120,       // 固定物理步长（判定稳定）
    maxSubSteps: 6,
    groundFriction: 0.86,
    restitution: 0.18,
    maxFallSpeed: -60,
    killY: -22              // 掉出世界判定高度
  },

  /* ============================ 卡车形态 ============================ */
  truck: {
    wheelBase: 2.55,        // 前后轴距
    wheelRadius: 0.52,
    bodyHalfW: 1.32,        // 车体半宽（碰撞盒）
    bodyHalfH: 0.46,
    bodyCenterY: 0.92,      // 车体中心相对轮心高度
    suspension: 26,         // 悬挂弹簧刚度
    suspensionDamp: 2.6,
    enginePower: 30,        // 驱动加速度
    brakePower: 38,
    reversePower: 15,
    topSpeed: 24,           // 满级前基础极速 (m/s)
    topSpeedPerUpgrade: 1.9,
    reverseTop: 9,
    airTorque: 5.2,         // 空中姿态控制（左右键翻转）
    tiltAlign: 6.0,         // 落地自动对齐地面坡度
    crashSpeedFull: 16,     // 达到此速度正面撞击 → 能量全额扣除
    flipRecover: 1.6,       // 翻车检测时间(秒)后自动提示按E
    jumpPower: 9.2,         // Space 跳跃（卡车小跳，弱于球）
    jumpPowerPerUpgrade: 0.35,
    coyoteTime: 0.1,        // 离地缓冲跳跃窗口
    mass: 1.0
  },

  /* ============================ 球形态 ============================ */
  ball: {
    radius: 0.62,
    jumpPower: 11.2,        // Space 跳跃
    jumpPowerPerUpgrade: 0.55,
    moveAccel: 26,          // 球在地面加速
    topSpeed: 26,
    rollFriction: 0.988,    // 每步速度保留
    airControl: 7.5,
    bounce: 0.34,           // 落地弹性
    morphTime: 0.32,        // 变形动画时长
    morphCooldown: 0.55,
    spinVisual: 3.2         // 外观滚动倍率
  },

  /* ============================ 能量 ============================ */
  energy: {
    maxBase: 100,
    maxPerUpgrade: 18,
    drainIdle: 0,           // 行驶不耗电（原作：撞击/时间消耗由关卡难度决定）
    drainPerSec: 1.1,       // 轻微自然消耗（压迫感）
    crashBase: 9,           // 撞击基础扣能
    crashSpeedScale: 1.9,   // 按撞击速度加成
    spikeDamage: 16,        // 尖刺一次性伤害
    nitroFree: true         // 氮气期间不自然掉能
  },

  /* ============================ 氮气 ============================ */
  nitro: {
    max: 100,
    power: 14,              // 额外加速度
    drain: 30,              // 每秒消耗
    topSpeedBonus: 9,
    coinRefill: 4,          // 吃一枚金币回复
    trailFx: true
  },

  /* ============================ 经济 / 成长 ============================ */
  economy: {
    coinValue: 1,
    gemValue: 10,
    goalClearBonus: 60,     // 每关基础通关奖励
    goalBonusPerLevel: 6,
    xpPerMeter: 0.6,
    xpPerCoin: 2,
    levelXpBase: 300,
    levelXpStep: 1.35,
    upgrades: {
      engine: { max: 6, cost: (n) => 150 + n * 130 },   // 极速/加速
      grip:   { max: 5, cost: (n) => 140 + n * 120 },   // 抓地/悬挂
      energy: { max: 6, cost: (n) => 160 + n * 140 },   // 能量上限
      nitro:  { max: 5, cost: (n) => 150 + n * 125 },   // 氮气容量/回充
      core:   { max: 5, cost: (n) => 180 + n * 150 }    // 球跳跃力
    }
  },

  /* ============================ 生物群系 ============================ */
  // 每 10 关循环一个群系。sky:穹顶渐变[顶,地平]; fog:雾色; sun:主光色
  // ground:地表基色; cliff:岩层色; flora:植被色数组
  biomes: [
    {
      id: "rainforest", nameKey: "biome_rainforest",
      sky: ["#2e5540", "#8fb86a"], fog: "#5d7a4a", fogNear: 40, fogFar: 190,
      sun: "#fff3c9", sunIntensity: 1.15, ambient: "#5a7a52", ambientIntensity: 0.85,
      ground: "#4c7a3a", dirt: "#5e4630", cliff: "#6b5a44", flora: ["#3e6b2f", "#527d35", "#2f5a28"],
      canopy: true
    },
    {
      id: "desert", nameKey: "biome_desert",
      sky: ["#3f78c8", "#f2cf8e"], fog: "#e5c48f", fogNear: 50, fogFar: 230,
      sun: "#fff0cd", sunIntensity: 1.35, ambient: "#c9a86e", ambientIntensity: 0.8,
      ground: "#d9b06c", dirt: "#b98a4e", cliff: "#a5713c", flora: ["#7d9b4a", "#a58a4f", "#c4a05e"],
      canopy: false
    },
    {
      id: "glacier", nameKey: "biome_glacier",
      sky: ["#25406e", "#a8c8e8"], fog: "#b8cede", fogNear: 40, fogFar: 200,
      sun: "#eaf2ff", sunIntensity: 1.2, ambient: "#8fa8c8", ambientIntensity: 0.95,
      ground: "#dce8f2", dirt: "#9ab4cc", cliff: "#6f89a8", flora: ["#3e6155", "#5a7d8c", "#8fb4c8"],
      canopy: false, snow: true
    },
    {
      id: "volcano", nameKey: "biome_volcano",
      sky: ["#2a1015", "#c85a2e"], fog: "#7a3020", fogNear: 36, fogFar: 170,
      sun: "#ffb27a", sunIntensity: 1.1, ambient: "#7a4030", ambientIntensity: 0.75,
      ground: "#4a3530", dirt: "#382622", cliff: "#2e201c", flora: ["#6b3a28", "#8a4a2e", "#c85a2e"],
      canopy: false, ember: true
    },
    {
      id: "neon", nameKey: "biome_neon",
      sky: ["#0c1226", "#3a2a6e"], fog: "#1c1e3e", fogNear: 40, fogFar: 200,
      sun: "#8fa8ff", sunIntensity: 0.9, ambient: "#4a4a8a", ambientIntensity: 1.0,
      ground: "#3a3a5c", dirt: "#2c2c48", cliff: "#26263e", flora: ["#2ee8c8", "#ff3d8b", "#7a5cff"],
      canopy: false, neon: true
    }
  ],

  /* ============================ 手感 ============================ */
  feel: {
    hitPause: 0.04,
    camKickOnCrash: 0.35,
    coinMagnet: 2.6,        // 金币吸附半径
    ghostBest: true         // 显示最佳距离幽灵线
  }
};

export default GAME_CONFIG;
