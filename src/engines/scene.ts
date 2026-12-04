/**
 * Scene model for the red/black first screen.
 *
 * Turns a FactionSnapshot + links into the nodes/edges the graph draws, deciding for every
 * node which zone it sits in (Justice left, Black Org right, mole band in the middle),
 * whether it is merged or a silhouette (identity not yet revealed).
 *
 * There is a single (god) view: the old surface-world / god-view switch was removed.
 * Rules (agreed with the reviewer):
 * - An entity's personas that are revealed at the current point merge into one node; a
 *   cross-faction (RED+BLACK) merge sits in the middle band with a gold ring, and their links
 *   merge onto it.
 * - A persona whose revealedAt is later than the current point is drawn on its own, in its
 *   surface faction, never merged. A single-persona entity in that state is a silhouette
 *   (e.g. the Boss before ep942 / File 1008).
 * - A FAKE_DEATH is shown as a death until its revealedAt (when the viewer learns it was fake), then
 *   alive with a "假死" badge (fakeDead). Status is per identity: a merged node takes the latest one.
 * - There is no neutral zone (plan A): everyone is red or black by what the viewer knows at the time.
 *   A cover identity (Persona.cover: Wakita) is red until its real identity is revealed; the merged
 *   node then goes to the real identity's side (Rum → black), not to the mole band.
 * - Organisation researchers (BO_RESEARCHER: the Miyano parents) sit on the black side next to the divider.
 */
import type {
  CharacterState,
  DataSet,
  Entity,
  Faction,
  Link,
  Persona,
  RelationshipStatus,
  TimePoint,
} from '../types';
import type { LinkState } from './relationship-engine';
import { isRevealedAt } from './spoiler';
import { eventIndexForMode } from './event-engine';
import { CODENAME_ZH, LINK_TYPE_LABEL, factionTag } from './labels';

export type Zone = 'red' | 'black' | 'middle' | 'black-edge';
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
  silhouette: boolean;
  /** greyed out: dead or left (fake-dead is shown alive) */
  dimmed: boolean;
  /** after a FAKE_DEATH event: drawn alive with a small "假死" badge */
  fakeDead: boolean;
  status: CharacterState['status'];
  appearances: number;
  /** the count is a linear estimate (no appearance list for this person: appearance-size.ts) */
  appearancesEstimated?: boolean;
  /** importance rank among visible nodes on the same side (0 = biggest) */
  rank: number;
  /** main character: full-size node in the zone; others are small nodes on the zone's outer ring */
  isMain: boolean;
  /** Entity.canon (movie / magic_kaito): always shown, badge in the UI */
  canon?: string;
  /** on the phase-3 roster (DataSet.roster): its name label is never covered by an avatar */
  roster?: boolean;
  /** drawn as a cover identity only (Wakita before the Rum reveal): kept close to the people it is embedded with */
  cover?: boolean;
  /**
   * Faction label of a merged (entity) node, derived only from revealed identities.
   * GOLD = 双面 · 立场未明: red and black identities are linked but the true identity is still secret.
   */
  stance?: { label: string; tone: 'RED' | 'BLACK' | 'GOLD' };
}

export interface SceneEdge {
  id: string;
  source: string;
  target: string;
  type: Link['type'];
  /** the link's own (base) label */
  label: string;
  cross: boolean;
  /** phase 5: current relationship status (latest relationship event up to the point), if any */
  status?: RelationshipStatus;
  /** Chinese label of `status` */
  statusLabel?: string;
  /** index of the event that set `status` (drives the change animation) */
  statusSince?: number;
  /**
   * one end is dead as far as the viewer knows (node status DEAD: a FAKE_DEATH counts until its reveal,
   * then the line is back to normal). Drawn faint grey. A link with its own ENDED_BY_DEATH event shows
   * that event's label instead of a second "已故" mark.
   */
  dead?: boolean;
}

export interface Scene {
  nodes: SceneNode[];
  edges: SceneEdge[];
  /** persona id → id of the node it is drawn as (absent = not drawn) */
  personaNode: Map<string, string>;
}

export interface SceneOptions {
  factionFilters: Record<string, boolean>;
  /** appearances up to the current point (avatar size); default: Entity.base_appearances */
  appearances?: AppearanceCounter;
  /** true for people whose count is estimated (no appearance list) */
  appearancesEstimated?: (entity: Entity) => boolean;
  /** phase 5: relationship state of a link at the point (relationship-engine linkStatesAt) */
  linkState?: (link: Link) => LinkState | undefined;
}

export const MAIN_SUB_FACTIONS = new Set(['FBI', 'CIA', 'PSB']);

/** x anchor (0..1 of the width) for each zone */
export const ZONE_ANCHOR: Record<Zone, number> = {
  red: 0.27,
  middle: 0.58,
  'black-edge': 0.685,
  black: 0.81,
};

/**
 * Hard x bounds (0..1) each zone is clamped to, so the red-left / black-right split always holds.
 * Three areas only: red, the mole band, black. The width follows the head count (about 136 red
 * identities, 27 black): red ≈ 0–53 %, mole band ≈ 55–61 %, black ≈ 64–98 %. black-edge is the strip
 * of the black zone next to the divider (inside the left third of the black zone).
 */
export const ZONE_BOUNDS: Record<Zone, [number, number]> = {
  red: [0.015, 0.53],
  middle: [0.55, 0.61],
  'black-edge': [0.64, 0.73],
  black: [0.64, 0.985],
};

/** x of the line between the red zone and the mole band / the mole band and the black zone (0..1). */
export const DIVIDERS = { left: 0.54, center: 0.58, right: 0.625 };

/** Organisation researchers: black side, next to the divider, dashed ring. */
export const isResearcher = (p: Pick<Persona, 'sub_faction'>) => p.sub_faction === 'BO_RESEARCHER';

export function factionsOf(personas: Persona[]): Set<Faction> {
  return new Set(personas.map((p) => p.faction));
}

/** Entity has personas on both the RED and the BLACK side (Akai, Furuya, Shiho, Hondou). */
export function isCrossFaction(personas: Persona[]): boolean {
  const f = factionsOf(personas);
  return f.has('RED') && f.has('BLACK');
}

/**
 * The personas that decide where a merged group sits: a cover identity (Persona.cover) gives way to
 * the real identity once that is revealed too (Wakita + Rum → Rum's side).
 */
export function truePersonas(personas: Persona[]): Persona[] {
  const real = personas.filter((p) => !p.cover);
  return real.length ? real : personas;
}

/** Zone of personas that all sit on one side. */
function sideZone(personas: Persona[]): Zone {
  if (personas.some((p) => p.faction === 'RED')) return 'red';
  return personas.every(isResearcher) ? 'black-edge' : 'black';
}

/**
 * Zone of a (merged) group of personas of one entity.
 * RED+BLACK → middle band (double agents), unless one side is only a cover identity.
 * BO_RESEARCHER only → black side next to the divider.
 */
export function classifyZone(personas: Persona[]): Zone {
  const real = truePersonas(personas);
  if (isCrossFaction(real)) return 'middle';
  return sideZone(real);
}

/** Zone of a single persona drawn on its own (surface position): never the mole band. */
export function personaZone(_entity: Entity, persona: Persona): Zone {
  return sideZone([persona]);
}

export { FACTION_LABEL, SUB_LABEL, CODENAME_ZH, factionTag } from './labels';

/**
 * Stance of a merged group. If its identities span red and black while the entity's true identity
 * (default persona or a hiddenUntilRevealed persona) is still unrevealed, the side is unknown:
 * "双面 · 立场未明" (Furuya between File 823 and 897). Otherwise the true identity's faction.
 */
export function stanceOf(entity: Entity, revealed: Persona[]): NonNullable<SceneNode['stance']> {
  const truth = entity.personas.filter((p) => p.is_default_display || p.hiddenUntilRevealed);
  const truthKnown = truth.every((p) => revealed.includes(p));
  const real = truePersonas(revealed);
  if (isCrossFaction(real) && !truthKnown) return { label: '双面 · 立场未明', tone: 'GOLD' };
  const def = real.find((p) => p.is_default_display) ?? truth.find((p) => real.includes(p)) ?? real[0];
  return { label: factionTag(def.faction, def.sub_faction), tone: def.faction };
}

export function codenameLabel(p: Persona): string {
  return p.codename ? CODENAME_ZH[p.codename] ?? p.codename : displayName(p);
}

/**
 * Main characters (full-size nodes): members of the quick-access groups (赤井一家, 警校组 …),
 * anyone with a BLACK persona, cross-faction entities, FBI/CIA/PSB members, and anyone with at
 * least two relations. Everyone else is still drawn, as a small node on the outer ring of their zone.
 */
export function mainLineEntityIds(data: DataSet): Set<string> {
  const linkCount = new Map<string, number>();
  for (const l of data.links)
    for (const p of new Set([l.source_persona_id, l.target_persona_id])) linkCount.set(p, (linkCount.get(p) ?? 0) + 1);
  const quick = new Set((data.groups ?? []).filter((g) => g.quick).flatMap((g) => g.members));
  const out = new Set<string>();
  for (const e of data.entities) {
    const links = e.personas.reduce((n, p) => n + (linkCount.get(p.persona_id) ?? 0), 0);
    if (
      quick.has(e.entity_id) ||
      links >= 2 ||
      isCrossFaction(e.personas) ||
      e.personas.some((p) => p.faction === 'BLACK' || (p.sub_faction !== undefined && MAIN_SUB_FACTIONS.has(p.sub_faction)))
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

const LINK_TYPE_LABELS: Record<string, string> = LINK_TYPE_LABEL;

function displayName(p: Persona): string {
  return p.name.zh || p.name.en;
}

export function sideOf(zone: Zone): 'red' | 'black' | 'middle' {
  if (zone === 'red') return 'red';
  if (zone === 'middle') return 'middle';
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

const STATUS_WEIGHT: Record<CharacterState['status'], number> = { DEAD: 4, FAKE_DEAD: 3, LEFT: 2, EXPOSED: 1, ACTIVE: 0 };

/** The most recent status among a merged node's identities (ties: the graver one). */
export function latestState(states: CharacterState[]): CharacterState {
  return states.reduce((best, s) => {
    const a = best.statusAt ?? -Infinity, b = s.statusAt ?? -Infinity;
    if (b > a || (b === a && STATUS_WEIGHT[s.status] > STATUS_WEIGHT[best.status])) return s;
    return best;
  });
}

/** The generic avatar used for identities without a spoiler-free picture (Rum). */
export const isGenericAvatar = (a?: string) => !a || /silhouette/.test(a);

/** Has the entity made its first main-series appearance at `point`? (no first_appearance number = yes) */
export function hasAppeared(entity: Entity, point: TimePoint, data: DataSet): boolean {
  const fa = entity.first_appearance;
  if (!fa) return true;
  const at = { episodeIndex: fa.anime_episode, chapterIndex: fa.manga_file };
  if (at.episodeIndex === undefined && at.chapterIndex === undefined) return true;
  return isRevealedAt(at, point, data.episodeChapterMappings);
}

/**
 * Appearance count of an entity at `point` (drives the avatar size). The default is the total
 * (base_appearances); buildScene's `appearances` option makes it follow the timeline.
 */
export type AppearanceCounter = (entity: Entity) => number;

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
  const appearancesOf: AppearanceCounter = opts.appearances ?? ((e) => e.base_appearances);
  const roster = new Set(data.roster ?? []);
  const stateByPersona = new Map(snapshotStates.map((s) => [s.persona_id, s]));
  const nodes: SceneNode[] = [];
  const personaToNode = new Map<string, string>();

  const isVisibleStatus = (s: CharacterState) => s.status !== undefined;
  const dimmedFor = (s: CharacterState) => s.status === 'DEAD' || s.status === 'LEFT';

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
    const present = entity.personas.filter((p) => {
      const s = stateByPersona.get(p.persona_id);
      return s && isVisibleStatus(s) && joined(p) && passesFilter(p, opts.factionFilters);
    });
    if (present.length === 0) continue;
    const revealed = revealedPersonas(entity, point, data).filter((p) => present.includes(p));
    // hiddenUntilRevealed: the identity's existence is itself a secret → not drawn at all (nor its links)
    const unrevealed = present.filter((p) => !revealed.includes(p) && !p.hiddenUntilRevealed);

    // status is per identity (phase 4): a merged node takes the most recent status of its identities
    const stateOf = (ps: Persona[]) => latestState(ps.map((p) => stateByPersona.get(p.persona_id)!));
    const statusFields = (st: CharacterState) => ({ dimmed: dimmedFor(st), fakeDead: st.status === 'FAKE_DEAD', status: st.status });
    const state = stateOf(revealed.length ? revealed : present);

    const base = {
      entityId: entity.entity_id,
      ...statusFields(state),
      appearances: appearancesOf(entity),
      ...(opts.appearancesEstimated?.(entity) ? { appearancesEstimated: true } : {}),
      rank: 0,
      isMain,
      canon: entity.canon,
      ...(roster.has(entity.entity_id) ? { roster: true } : {}),
    };

    if (revealed.length > 0) {
      const real = truePersonas(revealed);
      // cover identity next to its revealed real identity (Wakita / Rum): both names, the real side
      const coverMerge = real.length < revealed.length;
      const shown = coverMerge ? [...revealed.filter((p) => p.cover), ...real] : mergedDisplay(revealed, point, data);
      const display = coverMerge ? revealed.find((p) => p.cover)! : shown.find((p) => p.faction !== 'BLACK') ?? shown[0];
      const zone = classifyZone(revealed);
      const id = entity.entity_id;
      nodes.push({
        ...base,
        id,
        kind: 'entity',
        personaIds: revealed.map((p) => p.persona_id),
        zone,
        faction: zone === 'middle' ? 'DUAL' : coverMerge ? real[0].faction : display.faction,
        sub_faction: coverMerge ? real[0].sub_faction : display.sub_faction,
        label: shown.map((p) => (coverMerge && !p.cover ? codenameLabel(p) : displayName(p))).join(' / '),
        ...(revealed.every((p) => p.cover) ? { cover: true } : {}),
        codename: revealed.find((p) => p.codename)?.codename ?? undefined,
        avatar: display.avatar,
        silhouette: false,
        stance: stanceOf(entity, revealed),
      });
      for (const p of revealed) personaToNode.set(p.persona_id, id);
    }

    // Personas not revealed yet: on their own, surface faction, no merge.
    for (const p of unrevealed) {
      // a codename known before the person is (Bourbon from File 622, before Amuro's first appearance in 793;
      // Rum, whose only picture is the generic one): a "朗姆 ?" silhouette, so no face gives the person away
      // Bourbon keeps the silhouette until his reveal (silhouetteUntilRevealed: his picture is Amuro's face)
      const codenameOnly = entity.personas.length > 1 && !!p.codename && (!!p.silhouetteUntilRevealed || isGenericAvatar(p.avatar) || !hasAppeared(entity, point, data));
      const silhouette = entity.personas.length === 1 || codenameOnly;
      nodes.push({
        ...base,
        ...statusFields(stateByPersona.get(p.persona_id)!),
        id: p.persona_id,
        kind: 'persona',
        personaIds: [p.persona_id],
        zone: personaZone(entity, p),
        faction: p.faction,
        sub_faction: p.sub_faction,
        label: codenameOnly ? `${codenameLabel(p)} ?` : silhouette ? (p.codename ?? (p.faction === 'BLACK' ? 'BOSS ?' : '???')) : displayName(p),
        codename: silhouette ? undefined : p.codename ?? undefined,
        avatar: silhouette ? undefined : p.avatar,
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
  const deadNode = new Set(nodes.filter((n) => n.status === 'DEAD').map((n) => n.id));
  const edges: SceneEdge[] = [];
  const seen = new Map<string, number>(); // key → index in edges
  for (const l of links) {
    const s = personaToNode.get(l.source_persona_id);
    const t = personaToNode.get(l.target_persona_id);
    if (!s || !t || s === t) continue;
    const key = s < t ? `${s}|${t}` : `${t}|${s}`;
    const st = opts.linkState?.(l);
    const at = seen.get(key);
    // several links merged onto one pair of nodes: the first one wins, unless a later one has a status
    if (at !== undefined && (edges[at].status || !st)) continue;
    // gold "cross-faction" between Justice, mole band and org
    const cross = sideOf(zoneById.get(s)!) !== sideOf(zoneById.get(t)!);
    const edge: SceneEdge = {
      id: key,
      source: s,
      target: t,
      type: l.type,
      label: l.label.zh || LINK_TYPE_LABELS[l.type] || l.type,
      cross,
      ...(st ? { status: st.status, statusLabel: st.statusLabel, statusSince: st.since } : {}),
      ...(deadNode.has(s) || deadNode.has(t) ? { dead: true } : {}),
    };
    if (at !== undefined) edges[at] = edge;
    else { seen.set(key, edges.length); edges.push(edge); }
  }

  return { nodes, edges, personaNode: personaToNode };
}

/** All states of a snapshot as one list. */
export function snapshotStates(s: { redFaction: CharacterState[]; blackFaction: CharacterState[] }): CharacterState[] {
  return [...s.redFaction, ...s.blackFaction];
}
