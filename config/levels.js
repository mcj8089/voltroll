/**
 * VOLTROLL · 关卡配置（50 关）
 * ------------------------------------------------------------------
 * 关卡由「种子参数 + 程序化生成」构成：同一关永远同一地形（seed 固定）。
 * 难度曲线：距离目标、障碍密度、尖刺比例、地形起伏随关号单调上升。
 * 每 10 关切换一个生物群系（雨林→沙漠→冰原→火山→霓虹峡谷）。
 */

const BIOME_ORDER = [0, 1, 2, 3, 4]; // 每 10 关一个群系，循环 2 轮共 50 关

// 50 个关卡名（英文 / 中文一一对应，按「群系 × 序号」拼装）
const NAMES_EN = [
  // Rainforest 1-10
  "First Sparks", "Mud Track", "Vine Alley", "Stump Hop", "Canopy Rush",
  "Root Maze", "Riverside Run", "Fern Valley", "Old Logging Road", "Jungle Champion",
  // Desert 11-20
  "Dune Dip", "Cactus Slalom", "Mirage Mile", "Scorpion Pass", "Quarry Blast",
  "Sandstorm Sprint", "Bone Dry", "Oasis Leap", "Sunk Wreck", "Dune Master",
  // Glacier 21-30
  "Frost Bite", "Icicle Bridge", "Snow Drift", "Frozen Lake", "Aurora Run",
  "Penguin Panic", "Crevasse Cross", "Whiteout", "Ice Spike Ridge", "Blizzard King",
  // Volcano 31-40
  "Warm Up Magma", "Ash Field", "Lava Hop", "Ember Road", "Basalt Break",
  "Steam Vents", "Obsidian Edge", "Eruption Lane", "Molten Gauntlet", "Volcano Lord",
  // Neon Canyon 41-50
  "Grid Entry", "Neon Night", "Chrome Canyon", "Laser Fence", "Hologram Hop",
  "Volt Street", "Circuit Storm", "Overclock", "Final Frequency", "Voltroll Champion"
];
const NAMES_ZH = [
  ["初燃火花", "泥泞小道", "藤蔓小巷", "树桩跳跃", "树冠冲刺", "树根迷宫", "河岸狂奔", "蕨类山谷", "老伐木道", "丛林冠军"],
  ["沙丘俯冲", "仙人掌回转", "蜃景一英里", "蝎子隘口", "采石爆裂", "沙暴冲刺", "干骨之地", "绿洲跳跃", "沉船残骸", "沙丘大师"],
  ["霜冻之咬", "冰凌之桥", "雪地漂移", "冰封湖面", "极光狂奔", "企鹅恐慌", "冰裂缝横越", "白茫迷失", "冰刺山脊", "暴风雪之王"],
  ["岩浆热身", "灰烬原野", "熔岩跳跃", "火星之路", "玄武断裂", "蒸汽喷口", "黑曜岩刃", "喷发车道", "熔炼考验", "火山领主"],
  ["格栅入场", "霓虹之夜", "铬合金峡谷", "激光围栏", "全息跳跃", "伏特街道", "电路风暴", "超频冲刺", "最终频率", "雷滚冠军"]
];

function buildLevels() {
  const levels = [];
  for (let i = 1; i <= 50; i++) {
    const biome = BIOME_ORDER[Math.floor((i - 1) / 10) % BIOME_ORDER.length];
    const t = (i - 1) / 49;                       // 0..1 难度进度
    const tier = (i - 1) % 10;                    // 群系内进度 0..9
    levels.push({
      id: i,
      nameKey: `level_name_${i}`,
      biome,
      seed: 1337 + i * 7919,                      // 固定种子 → 地形可复现
      goal: Math.round(100 + t * 700 + tier * 8), // 100m → ~800m
      // 地形起伏
      terrain: {
        amp: 2.2 + t * 6.4,                       // 起伏幅度
        freq: 0.045 + t * 0.05,                   // 起伏频率
        rough: 0.35 + t * 0.5,                    // 细节噪波
        gaps: Math.floor(tier * 0.9)              // 深沟数量
      },
      // 障碍密度（个/百米）
      density: {
        stumps: 3.2 + t * 3.4,
        crates: 2.0 + t * 4.2,
        spikes: Math.max(0, tier - 1) * 0.9,
        gems: 0.8 + t * 0.6,
        coins: 9 + tier * 0.5
      },
      bonus: 60 + i * 6                           // 通关奖励金币
    });
  }
  return levels;
}

export const LEVELS = buildLevels();
export const LEVEL_NAMES = { en: NAMES_EN, zh: NAMES_ZH };
export const MAX_LEVEL = LEVELS.length;

export default LEVELS;
