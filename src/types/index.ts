// ============================================================
// 基础类型 — 时间、映射、事件
// ============================================================

/** 时间节点，支持动画集数、漫画话数和真实时间线三种索引 */
export interface TimePoint {
  episodeIndex?: number;
  chapterIndex?: number;
  publicationDate?: string; // YYYY-MM 格式
}

/**
 * 揭晓时间点（防剧透）。观众在这一集 / 这一话得知该信息，之前视为剧透。
 * Reveal point: the anime episode and/or manga chapter at which the viewer learns something.
 */
export interface RevealPoint {
  episodeIndex?: number;
  chapterIndex?: number;
}

/** 集数-话数映射（含发行日期） */
export interface EpisodeChapterMapping {
  episodeIndex: number;
  chapterIndex: number;
  publicationDate: string; // YYYY-MM 格式
}

/** 关键事件（时间轴标注用） */
export interface KeyEvent {
  timePoint: TimePoint;
  title: string;
  description: string;
  involvedCharacterIds: string[];
  type: 'character' | 'relationship';
  /** 仅在某一版本成立（来自 CharacterEvent.onlyIn），另一模式下不显示 */
  onlyIn?: 'manga' | 'anime';
}

/** 剧情篇章 */
export interface StoryArc {
  id: string;
  name: string;
  description: string;
  /** 起始动画集数（还没动画化的篇章不填：动画模式下不显示） */
  startEpisodeIndex?: number;
  /** 起始漫画话数（不在漫画正篇里的篇章不填，如警察学校篇：漫画模式下不显示） */
  startChapterIndex?: number;
  endEpisodeIndex?: number;
  endChapterIndex?: number;
  /** 层级（默认 1）：1 = 时间轴下方的篇章标签；2 = 子篇章，只作为药丸气泡的副标题和大事记的小节标题 */
  level?: 1 | 2;
}

// ============================================================
// 多语言名称
// ============================================================

/** 多语言名称，en 为必填主键，其余语言可选 */
export interface I18nName {
  /** 英文名（必填，作为主键） */
  en: string;
  /** 日文名（汉字） */
  ja?: string;
  /** 日文罗马字转写（如 "Akai Shūichi"） */
  ja_romaji?: string;
  /** 中文名 */
  zh?: string;
  /** 索引签名，支持扩展更多语言 */
  [lang: string]: string | undefined;
}

// ============================================================
// Entity 辅助类型
// ============================================================

/** 首次登场不在正篇时的来源 */
export type FirstAppearanceMedium = 'movie' | 'magic_kaito' | 'tv_special' | 'game';

/**
 * 首次登场信息（取自 wiki infobox 的 first-appearance）。
 * - 正篇：manga_file / anime_episode
 * - 首次登场在剧场版、《魔术快斗》、特别篇或游戏：medium + number（游戏用 title）；
 *   之后在正篇出场的，同时记录正篇的首次话数 / 集数（如小田切敏郎只有 { medium: 'movie', number: 4 }）
 * 该 entity 的第一条 JOIN 与这里的正篇编号一致；没有任何正篇编号时 JOIN 不设编号（始终显示）。
 */
export interface FirstAppearance {
  medium?: FirstAppearanceMedium;
  /** 剧场版第几部 / 《魔术快斗》第几话 / 特别篇第几部 */
  number?: number;
  /** 没有编号的来源（游戏）的标题 */
  title?: string;
  /** 正篇漫画话数（File 编号） */
  manga_file?: number;
  /** 正篇动画集数 */
  anime_episode?: number;
  /** 说明（例如动画首次登场为什么不按最早的一集算，带 wiki page + revid） */
  note?: string;
}

/** 声优信息 */
export interface VoiceActors {
  /** 日文声优 */
  ja?: string;
  /** 英文声优 */
  en?: string;
}

/** 家庭关系类型 */
export type RelativeType =
  | 'parent'
  | 'child'
  | 'sibling'
  | 'spouse'
  | 'cousin'
  | 'grandparent'
  | 'grandchild'
  | 'uncle_aunt'
  | 'nephew_niece';

/** 家庭关系 */
export interface Relative {
  /** 关联的 Entity ID */
  entity_id: string;
  /** 关系类型 */
  relation: RelativeType;
}

// ============================================================
// 阵营与子阵营
// ============================================================

/** 阵营（RED=正义方, BLACK=黑衣组织）。没有中立阵营：按观众当时的认知归入红或黑 */
export type Faction = 'RED' | 'BLACK';

/** 子阵营 */
export type SubFaction =
  | 'FBI'
  | 'CIA'
  | 'MI6'
  | 'PSB'
  | 'TOKYO_MPD'
  | 'OSAKA_PD'
  | 'NAGANO_PD'
  | 'OTHER_PD'
  | 'DETECTIVE'
  | 'DETECTIVE_BOYS'
  | 'BO_CORE'
  | 'BO_OUTER'
  | 'MAGIC_KAITO'
  | 'KAITOU_KID'
  /** 组织研究员（宫野夫妇）：只能和 BLACK 搭配，画在黑区靠中线、虚线描边 */
  | 'BO_RESEARCHER'
  | string;

// ============================================================
// Persona（身份/面具）
// ============================================================

/** 身份/面具 — Entity 在不同阵营或社会场景下使用的身份 */
export interface Persona {
  /** 唯一标识符，以 "p_" 为前缀 */
  persona_id: string;
  /** 该身份使用的名称 */
  name: I18nName;
  /** 所属阵营 */
  faction: Faction;
  /** 子阵营（可选） */
  sub_faction?: SubFaction;
  /** 头像 URL */
  avatar: string;
  /** 代号（可选，如 "Rye"、"Bourbon"） */
  codename?: string | null;
  /** 是否为默认展示身份 */
  is_default_display: boolean;
  /** 简要描述（可选，如职业） */
  description?: I18nName;
  /** 该身份被揭晓属于此 Entity 的时间点（可选）。之前它作为独立人物显示，不合并、不能翻牌 */
  revealedAt?: RevealPoint;
  /** 伪装身份：同一 Entity 另一阵营的真身揭晓后，合并节点进真身的阵营区，不算双面卧底（胁田兼则 → 朗姆） */
  cover?: boolean;
  /** 该身份的存在本身就是秘密（如降谷零的公安身份）：revealedAt 之前完全不显示，连同它的关系 */
  hiddenUntilRevealed?: boolean;
  /** revealedAt 之前画成通用剪影：头像本身会剧透（波本用的是安室的脸） */
  silhouetteUntilRevealed?: boolean;
}

// ============================================================
// Entity（实体 — 物理意义上的同一个人）
// ============================================================

/** 角色状态（扩展，对齐 Wiki） */
export type EntityStatus =
  | 'alive'
  | 'dead'
  | 'unknown'
  | 'shrunk'    // 缩小状态（如柯南、灰原）
  | 'missing';  // 失踪

/** 实体 — 物理意义上的同一个人，是所有 Persona 的根节点 */
export interface Entity {
  /** 唯一标识符，以 "e_" 为前缀 */
  entity_id: string;
  /** 真实姓名 */
  true_name: I18nName;
  /** 角色状态 */
  status: EntityStatus;
  /** 总出场次数 */
  base_appearances: number;
  /** 至少包含一个 Persona */
  personas: Persona[];
  /** Wiki 页面 URL（溯源） */
  wiki_url?: string;
  /** 昵称列表（如 "Shu"、"Silver Bullet"） */
  nicknames?: I18nName[];
  /** 首次登场信息 */
  first_appearance?: FirstAppearance;
  /** 声优信息 */
  voice_actors?: VoiceActors;
  /** 性别 */
  gender?: 'male' | 'female' | 'unknown';
  /** 年龄（可选） */
  age?: number | null;
  /** 家庭关系 */
  relatives?: Relative[];
  /** 非正篇来源。movie = 只在剧场版出现，magic_kaito = 只在《魔术快斗》出现：默认显示，不受正篇集数/话数的防剧透进度限制 */
  canon?: 'movie' | 'magic_kaito';
}

/** 人物群组（UI 快捷入口，如赤井一家、警校组） */
export interface Group {
  /** 唯一标识符，以 "g_" 为前缀 */
  id: string;
  name: I18nName;
  /** 成员 entity_id */
  members: string[];
  /** 是否作为第一屏的快捷入口 */
  quick?: boolean;
}

// ============================================================
// Link（关系边 — 绑定在 Persona 之间）
// ============================================================

/** 关系类型（扩展，对齐 Wiki 关系分析） */
export type LinkType =
  | 'romantic'             // 恋爱关系
  | 'family'               // 家人
  | 'master_apprentice'    // 师徒
  | 'colleague'            // 同事/同伙
  | 'rivalry'              // 对手/敌对
  | 'friendship'           // 友情
  | 'superior_subordinate' // 上下级
  | 'classmate'            // 同期/同学（如警校组）
  | 'other';               // 说不清的关系（只在别的类型都不合适时用）

/** 关系边 — 绑定在 Persona 之间 */
export interface Link {
  /** 源 Persona ID */
  source_persona_id: string;
  /** 目标 Persona ID */
  target_persona_id: string;
  /** 关系类型 */
  type: LinkType;
  /** 显示标签 */
  label: I18nName;
  /** 关系状态（可选） */
  status?: string;
  /** 关系揭晓的时间点（可选）。时间点或观看进度早于它时不显示 */
  revealedAt?: RevealPoint;
  /** 出处（可选）：wiki 页面和 revid */
  source?: { page: string; revid: number; section?: string };
}

// ============================================================
// 角色事件（entity_id 替代 characterId）
// ============================================================

/** 角色事件类型 */
/**
 * 角色事件类型
 * - PLOT：主线剧情节点，只做时间轴标注，不改变角色状态
 * - FAKE_DEATH：假死。revealedAt（观众得知是假死）之前按死亡显示，之后按存活显示，档案卡保留“假死（已揭晓）”
 * 带 persona_id 的 JOIN / DEATH / FAKE_DEATH 只改变那一个身份的状态；没有 persona_id 的作用于整个 Entity
 */
export type CharacterEventType = 'JOIN' | 'LEAVE' | 'DEATH' | 'EXPOSED' | 'DEFECT' | 'PLOT' | 'FAKE_DEATH';

/** 角色事件 */
export interface CharacterEvent {
  id: string;
  /** 引用 Entity */
  entity_id: string;
  /** 事件发生时使用的身份（可选，须属于同一 Entity） */
  persona_id?: string;
  type: CharacterEventType;
  episodeIndex?: number;
  chapterIndex?: number;
  /** 仅在某一版本成立：manga = 只在漫画模式显示（动画模式下忽略，不经映射换算）；anime 反之 */
  onlyIn?: 'manga' | 'anime';
  /** FAKE_DEATH：观众得知是假死的时间点（必填，不早于事件本身） */
  revealedAt?: RevealPoint;
  description: string;
}

// ============================================================
// 关系事件（保留，后续更新）
// ============================================================

/**
 * 关系状态（RelationshipEvent.newStatus）。前五个是情感线状态；第五期加入的后五个用于任何类型的关系：
 * ESTRANGED 反目/结怨，RECONCILED 和解，ALLIED 合作，BETRAYED 背叛，ENDED_BY_DEATH 因一方死亡而结束。
 */
export type RelationshipStatus =
  | 'UNCONFESSED'
  | 'CONFESSED'
  | 'DATING'
  | 'CONFIRMED'
  | 'SEPARATED'
  | 'ESTRANGED'
  | 'RECONCILED'
  | 'ALLIED'
  | 'BETRAYED'
  | 'ENDED_BY_DEATH';

/** 关系事件 */
export interface RelationshipEvent {
  id: string;
  relationshipId: string;
  episodeIndex?: number;
  chapterIndex?: number;
  newStatus: RelationshipStatus;
  description: string;
  /**
   * 同一关系在同一时间点有多条事件时的先后（从小到大）。没有 order 的排在有 order 的之后，按原数组顺序。
   */
  order?: number;
}

/** 关系关键事件（时间轴标注用） */
export interface RelationshipKeyEvent {
  timePoint: TimePoint;
  relationshipId: string;
  title: string;
  description: string;
  involvedCharacterIds: string[];
}

// ============================================================
// 快照类型（事件引擎输出）
// ============================================================

/** 角色状态（快照中，基于 Persona 展开） */
export interface CharacterState {
  /** 所属 Entity */
  entity_id: string;
  /** 对应 Persona */
  persona_id: string;
  /** 多语言名称 */
  name: I18nName;
  codename?: string;
  avatar: string;
  /** FAKE_DEAD：假死且观众已得知是假的（按存活显示）；假死揭晓之前是 DEAD */
  status: 'ACTIVE' | 'LEFT' | 'DEAD' | 'EXPOSED' | 'FAKE_DEAD';
  /** 决定 status 的那条事件的时间点（当前模式下的集数/话数）：合并节点取最近的一条 */
  statusAt?: number;
  /** 所属阵营 */
  faction: Faction;
  /** 子阵营（可选） */
  sub_faction?: SubFaction;
  /** 总出场次数 */
  base_appearances: number;
  importanceRank: number;
  hasCurrentEvent: boolean;
  currentEvent?: CharacterEvent;
}

/** 阵营快照（红、黑两阵营） */
export interface FactionSnapshot {
  redFaction: CharacterState[];
  blackFaction: CharacterState[];
}

// ============================================================
// 完整数据集
// ============================================================

/** 完整数据集 */
export interface DataSet {
  entities: Entity[];
  characterEvents: CharacterEvent[];
  links: Link[];
  relationshipEvents: RelationshipEvent[];
  episodeChapterMappings: EpisodeChapterMapping[];
  storyArcs: StoryArc[];
  /** 人物群组（可选） */
  groups?: Group[];
  /** 第三期主要人物名单（entity_id，可选）：大事记“主线”筛选只列这些人的首次登场 */
  roster?: string[];
  metadata: {
    version: string;
    lastUpdated: string;
    totalEpisodes: number;
    totalChapters: number;
  };
}

// ============================================================
// 通用工具类型
// ============================================================

/** 结果类型 */
export type Result<T, E> =
  | { ok: true; value: T }
  | { ok: false; error: E };

/** 校验错误 */
export interface ValidationError {
  path: string;
  message: string;
  code: string;
}
