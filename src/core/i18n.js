/**
 * VOLTROLL · 多语言
 * 默认英文；URL ?lang=zh 可切中文。同一页面只渲染单一语言。
 */

import { LOCALES, DEFAULT_LANG } from "../../config/locales.js";

class I18n {
  constructor() {
    const url = new URLSearchParams(location.search);
    this.lang = url.get("lang") || DEFAULT_LANG;
    if (!LOCALES[this.lang]) this.lang = DEFAULT_LANG;
  }

  t(key) {
    const table = LOCALES[this.lang] || LOCALES.en;
    return table[key] ?? LOCALES.en[key] ?? key;
  }

  /** 关卡名特殊：从 LEVEL_NAMES 双语表取 */
  levelName(i) {
    return null; // 由 ui 层结合 config/levels.js 解析
  }

  get isZh() { return this.lang === "zh"; }
}

export const i18n = new I18n();
export const t = (k) => i18n.t(k);
