/**
 * Scene model for the red/black first screen.
 *
 * Turns a FactionSnapshot + links into the nodes/edges the graph draws, deciding for every
 * node which zone it sits in (Justice left, Black Org right, mole band in the middle),
 * whether it is masked ("who is the mole?"), merged (god view / flipped) or a silhouette
 * (identity not yet revealed).
 *
 * Rules (agreed with the reviewer):
 * - Surface mode: every persona is its own node; links attach to the persona they name.
 *   The BLACK persona of a cross-faction entity whose identity is revealed at the current
 *   point sits in the middle band, masked with a generic "?". Its red personas stay red.
 * - Flipping a masked node (or god view) merges that entity's revealed personas into one
 *   gold node in the middle band, and their links merge onto it.
 * - A persona whose revealedAt is later than the current point is drawn on its own, in its
 *   surface faction, never merged or masked. A single-persona entity in that state is a
 *   silhouette (e.g. the Boss before ep942 / File 1008).
 * - Vermouth-type entities (BLACK + OTHER) sit on the black side close to the divider.
 */
import type {
  CharacterState,
  DataSet,
  Entity,
  Faction,
  Link,
  Persona,
  TimePoint,
} from '../types';
import { isRevealedAt } from './spoiler';
import { eventIndexForMode } from './event-engine';

export type Zone = 'red' | 'black' | 'middle' | 'black-edge' | 'other';
export type NodeFaction = Faction | 'DUAL';

export interface SceneNode {
  /** persona_id for persona nodes, entity_id for merged nodes */
  id: string;
  kind: 'persona' | 'entity';
  entityId: string;
  personaIds: string[];
  zone: Zone;
  faction: NodeFaction;
  sub_faction?: string;
  label: string;
  codename?: string;
  avatar?: string;
  masked: boolean;
  silhouette: boolean;
  /** greyed out: dead, left, or fake-dead in surface mode */
  dimmed: boolean;
  status: CharacterState['status'];
  appearances: number;
  /** importance rank among visible nodes on the same side (0 = biggest) */
  rank: number;
  isMain: boolean;
  /**
   * Faction label of a merged (entity) node, derived only from revealed identities.
   * GOLD = 双面 · 立场未明: red and black identities are linked but the true identity is still secret.
   */
  stance?: { label: string; tone: 'RED' | 'BLACK' | 'OTHER' | 'GOLD' };
}

export interface SceneEdge {
  id: string;
  source: string;
  target: string;
  type: Link['type'];
  label: string;
  cross: boolean;
}

export interface Scene {
  nodes: SceneNode[];
  edges: SceneEdge[];
  /** entity ids that are currently masked in the middle band */
  maskedEntityIds: string[];
  /** persona id → id of the node it is drawn as (absent = not drawn) */
  personaNode: Map<string, string>;
}

export interface SceneOptions {
  godEye: boolean;
  /** entity ids the user has flipped in surface mode */
  flipped: ReadonlySet<string>;
  showSupporting: boolean;
  factionFilters: Record<string, boolean>;
}

export const MAIN_SUB_FACTIONS = new Set(['FBI', 'CIA', 'PSB']);

/** x anchor (0..1 of the width) for each zone */
export const ZONE_ANCHOR: Record<Zone, number> = {
  red: 0.24,
  middle: 0.5,
  'black-edge': 0.62,
  black: 0.77,
  /** OTHER faction (Sharon Vineyard, Toichi Kuroba): a neutral strip along the top of the black zone */
  other: 0.8,
};

/** Vertical band (0..1 of the height) a zone is limited to; zones not listed use the full height. */
export const ZONE_Y_BAND: Partial<Record<Zone, [number, number]>> = {
  other: [0, 0.2],
  black: [0.18, 1],
};

/** Hard x bounds (0..1) each zone is clamped to, so the red-left / black-right split always holds. */
export const ZONE_BOUNDS: Record<Zone, [number, number]> = {
  red: [0.03, 0.43],
  other: [0.6, 0.97],
  middle: [0.46, 0.54],
  'black-edge': [0.56, 0.68],
  black: [0.57, 0.97],
};

export function factionsOf(personas: Persona[]): Set<Faction> {
  return new Set(personas.map((p) => p.faction));
}

/** Entity has personas on both the RED and the BLACK side (Akai, Furuya, Shiho, Hondou). */
export function isCrossFaction(personas: Persona[]): boolean {
  const f = factionsOf(personas);
  return f.has('RED') && f.has('BLACK');
}

/**
 * Zone of a (merged) group of personas of one entity.
 * RED+BLACK → middle band; BLACK+OTHER (Vermouth) → black side next to the divider.
 */
export function classifyZone(personas: Persona[]): Zone {
  const f = factionsOf(personas);
  if (f.has('RED') && f.has('BLACK')) return 'middle';
  if (f.has('BLACK') && f.has('OTHER')) return 'black-edge';
  if (f.has('BLACK')) return 'black';
  if (f.has('RED')) return 'red';
  return 'other';
}

/** Zone of a single persona drawn on its own (surface position). OTHER is never in the mole band. */
export function personaZone(_entity: Entity, persona: Persona): Zone {
  if (persona.faction === 'RED') return 'red';
  if (persona.faction === 'BLACK') return 'black';
  return 'other';
}

export const FACTION_LABEL: Record<string, string> = { RED: '正义阵营', BLACK: '黑衣组织', OTHER: '其他' };
export const SUB_LABEL: Record<string, string> = {
  FBI: 'FBI', CIA: 'CIA', MI6: 'MI6', PSB: '公安', TOKYO_MPD: '警视厅', OSAKA_PD: '大阪府警', NAGANO_PD: '长野县警',
  OTHER_PD: '警察', DETECTIVE: '侦探', DETECTIVE_BOYS: '少年侦探团', BO_CORE: '组织核心', BO_OUTER: '组织成员',
  BO_INFILTRATOR: '卧底', BO_DEFECTOR: '叛逃者', KAITOU_KID: '怪盗基德',
};

/**
 * Stance of a merged group. If its identities span red and black while the entity's true identity
 * (default persona or a hiddenUntilRevealed persona) is still unrevealed, the side is unknown:
 * "双面 · 立场未明" (Furuya between File 823 and 897). Otherwise the true identity's faction.
 */
export function stanceOf(entity: Entity, revealed: Persona[]): NonNullable<SceneNode['stance']> {
  const truth = entity.personas.filter((p) => p.is_default_display || p.hiddenUntilRevealed);
  const truthKnown = truth.every((p) => revealed.includes(p));
  if (isCrossFaction(revealed) && !truthKnown) return { label: '双面 · 立场未明', tone: 'GOLD' };
  const def = revealed.find((p) => p.is_default_display) ?? truth.find((p) => revealed.includes(p)) ?? revealed[0];
  const sub = def.sub_faction ? SUB_LABEL[def.sub_faction] ?? def.sub_faction : undefined;
  return { label: sub ? `${FACTION_LABEL[def.faction]} · ${sub}` : FACTION_LABEL[def.faction], tone: def.faction };
}

/** Chinese names of org codenames (the persona codename field is English). */
export const CODENAME_ZH: Record<string, string> = {
  Gin: '琴酒', Vodka: '伏特加', Vermouth: '贝尔摩德', Sherry: '雪莉', Kir: '基尔', Bourbon: '波本',
  Rye: '黑麦威士忌', Chianti: '基安蒂', Korn: '科恩', Tequila: '龙舌兰', Calvados: '卡尔瓦多斯',
  Scotch: '苏格兰威士忌', Pisco: '皮斯科', Rum: '朗姆', Irish: '爱尔兰威士忌', Curacao: '库拉索',
};

export function codenameLabel(p: Persona): string {
  return p.codename ? CODENAME_ZH[p.codename] ?? p.codename : displayName(p);
}

/**
 * Main-line characters shown by default: anyone with a BLACK persona, cross-faction entities,
 * FBI/CIA/PSB members, and anyone appearing in a link.
 */
export function mainLineEntityIds(data: DataSet): Set<string> {
  const inLinks = new Set<string>();
  for (const l of data.links) {
    inLinks.add(l.source_persona_id);
    inLinks.add(l.target_persona_id);
  }
  const out = new Set<string>();
  for (const e of data.entities) {
    if (
      isCrossFaction(e.personas) ||
      e.personas.some(
        (p) =>
          p.faction === 'BLACK' ||
          (p.sub_faction !== undefined && MAIN_SUB_FACTIONS.has(p.sub_faction)) ||
          inLinks.has(p.persona_id)
      )
    ) {
      out.add(e.entity_id);
    }
  }
  return out;
}

/** Personas of the entity whose identity is revealed at `point` (no revealedAt = always). */
export function revealedPersonas(entity: Entity, point: TimePoint, data: DataSet): Persona[] {
  return entity.personas.filter((p) => isRevealedAt(p.revealedAt, point, data.episodeChapterMappings));
}

function passesFilter(p: Persona, filters: Record<string, boolean>): boolean {
  if (filters[p.faction] === false) return false;
  if (p.sub_faction != null && filters[p.sub_faction] === false) return false;
  return true;
}

const LINK_TYPE_LABELS: Record<Link['type'], string> = {
  romantic: '恋人',
  family: '家人',
  master_apprentice: '师徒',
  colleague: '同事',
  rivalry: '对手',
  friendship: '友情',
  superior_subordinate: '上下级',
};

function displayName(p: Persona): string {
  return p.name.zh || p.name.en;
}

export function sideOf(zone: Zone): 'red' | 'black' | 'middle' | 'other' {
  if (zone === 'red') return 'red';
  if (zone === 'middle') return 'middle';
  if (zone === 'other') return 'other';
  return 'black';
}

/**
 * Display persona(s) of a merged node: the default persona if it is revealed, otherwise the most
 * recently revealed one(s) — so "安室透 / 波本" between File 823 and 897, "降谷零" only after 897.
 */
export function mergedDisplay(revealed: Persona[], point: TimePoint, data: DataSet): Persona[] {
  const def = revealed.find((p) => p.is_default_display);
  if (def) return [def];
  const mode = point.chapterIndex !== undefined && point.episodeIndex === undefined ? 'chapter' : 'episode';
  const at = (p: Persona) => (p.revealedAt ? eventIndexForMode(p.revealedAt, mode, data.episodeChapterMappings) ?? 0 : 0);
  const latest = Math.max(...revealed.map(at));
  return revealed.filter((p) => at(p) === latest);
}

/**
 * Build the scene at `point`. `links` must already be spoiler-filtered.
 */
export function buildScene(
  data: DataSet,
  snapshotStates: CharacterState[],
  links: Link[],
  point: TimePoint,
  opts: SceneOptions
): Scene {
  const main = mainLineEntityIds(data);
  const stateByPersona = new Map(snapshotStates.map((s) => [s.persona_id, s]));
  const nodes: SceneNode[] = [];
  const personaToNode = new Map<string, string>();
  const maskedEntityIds: string[] = [];

  const isVisibleStatus = (s: CharacterState) => s.status !== undefined;
  const dimmedFor = (s: CharacterState) =>
    s.status === 'DEAD' || s.status === 'LEFT' || (s.status === 'FAKE_DEAD' && !opts.godEye);

  // a persona with its own JOIN event (persona_id set) only exists from that JOIN on (Okiya: ep509 / File 622)
  const pMode = point.chapterIndex !== undefined && point.episodeIndex === undefined ? 'chapter' : 'episode';
  const pValue = (pMode === 'chapter' ? point.chapterIndex : point.episodeIndex) ?? Infinity;
  const firstJoin = new Map<string, number>();
  for (const e of data.characterEvents) {
    if (e.type !== 'JOIN' || !e.persona_id) continue;
    const i = eventIndexForMode(e, pMode, data.episodeChapterMappings);
    if (i === undefined) continue;
    firstJoin.set(e.persona_id, Math.min(firstJoin.get(e.persona_id) ?? Infinity, i));
  }
  const joined = (p: Persona) => (firstJoin.get(p.persona_id) ?? -Infinity) <= pValue;

  for (const entity of data.entities) {
    const isMain = main.has(entity.entity_id);
    if (!opts.showSupporting && !isMain) continue;
    const present = entity.personas.filter((p) => {
      const s = stateByPersona.get(p.persona_id);
      return s && isVisibleStatus(s) && joined(p) && passesFilter(p, opts.factionFilters);
    });
    if (present.length === 0) continue;
    const state = stateByPersona.get(present[0].persona_id)!;
    const revealed = revealedPersonas(entity, point, data).filter((p) => present.includes(p));
    // hiddenUntilRevealed: the identity's existence is itself a secret → not drawn at all (nor its links)
    const unrevealed = present.filter((p) => !revealed.includes(p) && !p.hiddenUntilRevealed);
    const crossKnown = isCrossFaction(revealed);
    const merge = revealed.length > 0 && (opts.godEye || (crossKnown && opts.flipped.has(entity.entity_id)));

    const base = {
      entityId: entity.entity_id,
      dimmed: dimmedFor(state),
      status: state.status,
      appearances: entity.base_appearances,
      rank: 0,
      isMain,
    };

    if (merge) {
      const shown = mergedDisplay(revealed, point, data);
      const display = shown.find((p) => p.faction !== 'BLACK') ?? shown[0];
      const zone = classifyZone(revealed);
      const id = entity.entity_id;
      nodes.push({
        ...base,
        id,
        kind: 'entity',
        personaIds: revealed.map((p) => p.persona_id),
        zone,
        faction: zone === 'middle' ? 'DUAL' : display.faction,
        sub_faction: display.sub_faction,
        label: shown.map(displayName).join(' / '),
        codename: revealed.find((p) => p.codename)?.codename ?? undefined,
        avatar: display.avatar,
        masked: false,
        silhouette: false,
        stance: stanceOf(entity, revealed),
      });
      for (const p of revealed) personaToNode.set(p.persona_id, id);
    } else {
      for (const p of revealed) {
        const masked = crossKnown && p.faction === 'BLACK';
        if (masked && !maskedEntityIds.includes(entity.entity_id)) maskedEntityIds.push(entity.entity_id);
        nodes.push({
          ...base,
          id: p.persona_id,
          kind: 'persona',
          personaIds: [p.persona_id],
          zone: masked ? 'middle' : personaZone(entity, p),
          faction: p.faction,
          sub_faction: p.sub_faction,
          // masked moles show only their codename (雪莉, not 宫野志保)
          label: masked ? codenameLabel(p) : displayName(p),
          codename: p.codename ?? undefined,
          avatar: p.avatar,
          masked,
          silhouette: false,
        });
        personaToNode.set(p.persona_id, p.persona_id);
      }
    }

    // Personas not revealed yet: on their own, surface faction, no mask, no merge.
    for (const p of unrevealed) {
      const silhouette = entity.personas.length === 1;
      nodes.push({
        ...base,
        id: p.persona_id,
        kind: 'persona',
        personaIds: [p.persona_id],
        zone: personaZone(entity, p),
        faction: p.faction,
        sub_faction: p.sub_faction,
        label: silhouette ? (p.codename ?? (p.faction === 'BLACK' ? 'BOSS ?' : '???')) : displayName(p),
        codename: silhouette ? undefined : p.codename ?? undefined,
        avatar: silhouette ? undefined : p.avatar,
        masked: false,
        silhouette,
      });
      personaToNode.set(p.persona_id, p.persona_id);
    }
  }

  // importance rank by appearances, within each side (so the org side gets its own big names)
  for (const side of ['red', 'middle', 'black', 'other'] as const) {
    nodes
      .filter((n) => sideOf(n.zone) === side)
      .sort((a, b) => b.appearances - a.appearances)
      .forEach((n, i) => {
        n.rank = i;
      });
  }

  const zoneById = new Map(nodes.map((n) => [n.id, n.zone]));
  const edges: SceneEdge[] = [];
  const seen = new Set<string>();
  for (const l of links) {
    const s = personaToNode.get(l.source_persona_id);
    const t = personaToNode.get(l.target_persona_id);
    if (!s || !t || s === t) continue;
    const key = s < t ? `${s}|${t}` : `${t}|${s}`;
    if (seen.has(key)) continue;
    seen.add(key);
    // gold "cross-faction" only between Justice, mole band and org; OTHER links stay neutral
    const sa = sideOf(zoneById.get(s)!), sb = sideOf(zoneById.get(t)!);
    const cross = sa !== 'other' && sb !== 'other' && sa !== sb;
    edges.push({
      id: key,
      source: s,
      target: t,
      type: l.type,
      label: l.label.zh || LINK_TYPE_LABELS[l.type] || l.type,
      cross,
    });
  }

  return { nodes, edges, maskedEntityIds, personaNode: personaToNode };
}

/** All states of a snapshot as one list. */
export function snapshotStates(s: { redFaction: CharacterState[]; blackFaction: CharacterState[]; otherFaction: CharacterState[] }): CharacterState[] {
  return [...s.redFaction, ...s.blackFaction, ...s.otherFaction];
}
