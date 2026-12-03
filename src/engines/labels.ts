/**
 * One table for every faction / sub-faction / canon label shown in the UI
 * (filter drawer, person card, stance chips). Add a new sub-faction here and it shows up everywhere.
 */
export const FACTION_LABEL: Record<string, string> = { RED: '正义阵营', BLACK: '黑衣组织' };

/** Sub-factions in display order, with their Chinese names. */
export const SUB_FACTIONS: { key: string; label: string }[] = [
  { key: 'FBI', label: 'FBI' },
  { key: 'CIA', label: 'CIA' },
  { key: 'MI6', label: 'MI6' },
  { key: 'PSB', label: '公安' },
  { key: 'TOKYO_MPD', label: '警视厅' },
  { key: 'OSAKA_PD', label: '大阪府警' },
  { key: 'NAGANO_PD', label: '长野县警' },
  { key: 'OTHER_PD', label: '其他县警' },
  { key: 'DETECTIVE', label: '侦探与亲友' },
  { key: 'DETECTIVE_BOYS', label: '少年侦探团' },
  { key: 'BO_CORE', label: '组织核心' },
  { key: 'BO_OUTER', label: '组织成员' },
  { key: 'BO_INFILTRATOR', label: '卧底' },
  { key: 'BO_DEFECTOR', label: '叛逃者' },
  { key: 'BO_RESEARCHER', label: '组织研究员' },
  { key: 'KAITOU_KID', label: '怪盗基德' },
  { key: 'MAGIC_KAITO', label: '魔术快斗' },
];

export const SUB_LABEL: Record<string, string> = Object.fromEntries(SUB_FACTIONS.map((s) => [s.key, s.label]));

/**
 * Faction tag text for a persona: "黑衣组织 · 组织成员", "正义阵营 · FBI" …
 * Researchers (BO_RESEARCHER) are labelled "组织研究员" only, never "黑衣组织".
 */
export function factionTag(faction: string, sub?: string | null): string {
  if (sub === 'BO_RESEARCHER') return SUB_LABEL.BO_RESEARCHER;
  const s = sub ? SUB_LABEL[sub] ?? sub : undefined;
  return s ? `${FACTION_LABEL[faction] ?? faction} · ${s}` : FACTION_LABEL[faction] ?? faction;
}

/** Entity.canon → badge text. These characters are always shown, not gated by spoiler progress. */
export const CANON_LABEL: Record<string, string> = { movie: '剧场版', magic_kaito: '魔术快斗' };

/** Chinese names of org codenames (the persona codename field is English). */
export const CODENAME_ZH: Record<string, string> = {
  Gin: '琴酒', Vodka: '伏特加', Vermouth: '贝尔摩德', Sherry: '雪莉', Kir: '基尔', Bourbon: '波本',
  Rye: '黑麦威士忌', Chianti: '基安蒂', Korn: '科恩', Tequila: '龙舌兰', Calvados: '卡尔瓦多斯',
  Scotch: '苏格兰威士忌', Pisco: '皮斯科', Rum: '朗姆', Irish: '爱尔兰威士忌', Curacao: '库拉索', 'Curaçao': '库拉索',
};

/** Relation types → short Chinese names, and the buckets the person card groups them into. */
export const LINK_TYPE_LABEL: Record<string, string> = {
  romantic: '恋人', family: '家人', master_apprentice: '师徒', colleague: '同事', rivalry: '对手',
  friendship: '友情', superior_subordinate: '上下级', classmate: '同期', other: '其他',
};
export const RELATION_BUCKETS: { key: string; label: string; types: string[] }[] = [
  { key: 'family', label: '家人', types: ['family'] },
  { key: 'love', label: '恋人 · 情感', types: ['romantic'] },
  { key: 'friends', label: '朋友 · 同期', types: ['friendship', 'classmate'] },
  { key: 'work', label: '同事 · 上下级 · 师徒', types: ['colleague', 'superior_subordinate', 'master_apprentice'] },
  { key: 'rivals', label: '对手', types: ['rivalry'] },
  { key: 'other', label: '其他', types: ['other'] },
];

/** First-appearance source names (FirstAppearance.medium). */
export const MEDIUM_LABEL: Record<string, (n?: number, title?: string) => string> = {
  movie: (n) => `剧场版第 ${n} 部`,
  magic_kaito: (n) => `《魔术快斗》第 ${n} 话`,
  tv_special: (n) => `TV 特别篇第 ${n} 部`,
  game: (_n, t) => `游戏《${t}》`,
};

/**
 * "剧场版第 4 部" / "漫画第 N 话 · 动画第 N 集" / "《魔术快斗》第 1 话 · 漫画第 156 话 · 动画第 76 集".
 * null when there is nothing to show (never a "— · —" placeholder).
 */
export function firstAppearanceText(fa: { medium?: string; number?: number; title?: string; manga_file?: number; anime_episode?: number } | undefined): string | null {
  if (!fa) return null;
  const parts: string[] = [];
  if (fa.medium && MEDIUM_LABEL[fa.medium] && (fa.number !== undefined || fa.title)) parts.push(MEDIUM_LABEL[fa.medium](fa.number, fa.title));
  if (fa.manga_file) parts.push(`漫画第 ${fa.manga_file} 话`);
  if (fa.anime_episode) parts.push(`动画第 ${fa.anime_episode} 集`);
  return parts.length ? parts.join(' · ') : null;
}

/** "动画出场" row: "N 集"; 0 → "主要登场于剧场版" for movie characters, otherwise null (row hidden). */
export function appearancesText(e: { base_appearances: number; canon?: string; first_appearance?: { medium?: string } }): string | null {
  if (e.base_appearances > 0) return `${e.base_appearances} 集`;
  if (e.canon === 'movie' || e.first_appearance?.medium === 'movie') return '主要登场于剧场版';
  return null;
}
