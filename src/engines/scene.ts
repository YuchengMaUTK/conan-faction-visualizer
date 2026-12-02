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
  other: 0.36,
  middle: 0.5,
  'black-edge': 0.62,
  black: 0.77,
};

/** Hard x bounds (0..1) each zone is clamped to, so the red-left / black-right split always holds. */
export const ZONE_BOUNDS: Record<Zone, [number, number]> = {
  red: [0.03, 0.43],
  other: [0.28, 0.44],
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

/** Zone of a single persona drawn on its own (surface position). */
export function personaZone(entity: Entity, persona: Persona): Zone {
  if (persona.faction === 'RED') return 'red';
  if (persona.faction === 'BLACK') return 'black';
  // OTHER persona of an entity that also has a BLACK persona (Sharon Vineyard) stays near the org
  return entity.personas.some((p) => p.faction === 'BLACK') ? 'black-edge' : 'other';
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

export function sideOf(zone: Zone): 'red' | 'black' | 'middle' {
  if (zone === 'red' || zone === 'other') return 'red';
  if (zone === 'middle') return 'middle';
  return 'black';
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

  for (const entity of data.entities) {
    const isMain = main.has(entity.entity_id);
    if (!opts.showSupporting && !isMain) continue;
    const present = entity.personas.filter((p) => {
      const s = stateByPersona.get(p.persona_id);
      return s && isVisibleStatus(s) && passesFilter(p, opts.factionFilters);
    });
    if (present.length === 0) continue;
    const state = stateByPersona.get(present[0].persona_id)!;
    const revealed = revealedPersonas(entity, point, data).filter((p) => present.includes(p));
    const unrevealed = present.filter((p) => !revealed.includes(p));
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
      const display =
        revealed.find((p) => p.is_default_display) ?? revealed.find((p) => p.faction !== 'BLACK') ?? revealed[0];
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
        label: displayName(display),
        codename: revealed.find((p) => p.codename)?.codename ?? undefined,
        avatar: display.avatar,
        masked: false,
        silhouette: false,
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
          label: displayName(p),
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
  for (const side of ['red', 'middle', 'black'] as const) {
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
    const cross = sideOf(zoneById.get(s)!) !== sideOf(zoneById.get(t)!);
    edges.push({
      id: key,
      source: s,
      target: t,
      type: l.type,
      label: l.label.zh || LINK_TYPE_LABELS[l.type] || l.type,
      cross,
    });
  }

  return { nodes, edges, maskedEntityIds };
}

/** All states of a snapshot as one list. */
export function snapshotStates(s: { redFaction: CharacterState[]; blackFaction: CharacterState[]; otherFaction: CharacterState[] }): CharacterState[] {
  return [...s.redFaction, ...s.blackFaction, ...s.otherFaction];
}
