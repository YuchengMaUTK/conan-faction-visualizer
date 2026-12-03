/**
 * One table for every faction / sub-faction / canon label shown in the UI
 * (filter drawer, person card, stance chips). Add a new sub-faction here and it shows up everywhere.
 */
export const FACTION_LABEL: Record<string, string> = { RED: '正义阵营', BLACK: '黑衣组织', OTHER: '其他' };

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
