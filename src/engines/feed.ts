/**
 * 大事记 feed and timeline ticks (pure, testable).
 *
 * - "主线" (main, the default): reveals (EXPOSED, DEFECT, persona reveals), deaths (DEATH, FAKE_DEATH),
 *   plot (PLOT), relationship changes ("关系", romantic ones also "情感"), and the first appearances (JOIN) of the phase-3 roster
 *   (DataSet.roster). Every other JOIN only shows under "登场" or "全部".
 * - Persona reveals: one line per entity per point.
 *   a. personas of one entity revealed at the same point are merged into one line;
 *   b. when the entity has an EXPOSED / DEFECT event at the same point, no extra line: the revealed
 *      personas are attached to that event (personaIds) for highlighting;
 *   c. otherwise "X 就是 Y": X = the identities just revealed, Y = the name the entity was already
 *      known by at that point (default identity, or the earliest identity revealed before). Identities
 *      that are not revealed yet never appear (Furuya's 降谷零 before ep783 / File 897);
 *   d. a hiddenUntilRevealed true identity: "Y 的真实身份：X（公安 / CIA / …）".
 */
import type { CharacterEvent, DataSet, Persona } from '../types';
import { eventIndexForMode } from './event-engine';
import { isWithinProgress, type SpoilerProgress } from './spoiler';
import { CP_STATUS_LABEL, relationshipEventsUpTo, relationshipIdsFor } from './cp';
import { CODENAME_ZH, SUB_LABEL, factionTag } from './labels';

export type FeedKind = 'reveal' | 'death' | 'join' | 'cp' | 'relation' | 'event';
export type FeedFilter = 'main' | 'reveal' | 'death' | 'join' | 'relation' | 'cp' | 'all';

export interface FeedEntry {
  id: string;
  index: number;
  title: string;
  kind: FeedKind;
  /** shown under the default "主线" filter */
  main: boolean;
  /** tick style on the timeline */
  tick: 'death' | 'exposed' | 'event' | 'cp' | 'relation' | 'reveal';
  /** entity this item is about (for "只看：某人") */
  entityId?: string;
  /** relationship items are about two people: both match "只看：某人" (persona ids in personaIds) */
  entityIds?: string[];
  personaIds?: string[];
  /** relationship items: the new status (CP_STATUS_LABEL) */
  status?: string;
  /** persona the item names, if any: only matches the node that persona is drawn as */
  personaId?: string;
  /** personas revealed by this item (rule b: attached to the EXPOSED / DEFECT event) */
  revealedPersonaIds?: string[];
}

export const FEED_FILTERS: { key: FeedFilter; label: string }[] = [
  { key: 'main', label: '主线' },
  { key: 'reveal', label: '身份揭晓' },
  { key: 'death', label: '死亡' },
  { key: 'join', label: '登场' },
  { key: 'relation', label: '关系' },
  { key: 'cp', label: '情感' },
  { key: 'all', label: '全部' },
];

export function matchesFilter(e: Pick<FeedEntry, 'kind' | 'main'>, f: FeedFilter): boolean {
  if (f === 'all') return true;
  if (f === 'main') return e.main;
  // "关系" = every relationship change (romantic ones too); "情感" = romantic only
  if (f === 'relation') return e.kind === 'relation' || e.kind === 'cp';
  return e.kind === f;
}

const name = (p: Persona) => p.name.zh || p.name.en;

/** Placeholder shown for a single-identity entity before its reveal (same as the silhouette node). */
function silhouetteName(p: Persona): string {
  if (p.codename) return CODENAME_ZH[p.codename] ?? p.codename;
  return p.faction === 'BLACK' ? '黑衣组织 BOSS' : '神秘人物';
}

/**
 * Title of the merged reveal line for `group` (personas of one entity revealed at the same point).
 * `revealedBefore` = personas revealed strictly before `index` (no revealedAt = always, unless hidden).
 */
export function revealTitle(group: Persona[], revealedBefore: Persona[]): string {
  const known = revealedBefore.find((p) => p.is_default_display) ?? revealedBefore[0];
  const hidden = group.find((p) => p.hiddenUntilRevealed);
  const visible = group.filter((p) => p !== hidden);
  if (hidden) {
    const a = known ? name(known) : visible.length ? visible.map(name).join('、') : silhouetteName(hidden);
    const sub = hidden.sub_faction ? SUB_LABEL[hidden.sub_faction] ?? hidden.sub_faction : factionTag(hidden.faction);
    // the entity's true identity (Furuya = 降谷零) vs. a secret cover identity (Akai = 诸星大 in the org)
    if (hidden.is_default_display) return `${a}的真实身份：${name(hidden)}（${sub}）`;
    return `${name(hidden)}就是${a}（${factionTag(hidden.faction, hidden.sub_faction)}）`;
  }
  if (known) return `${group.map(name).join('、')}就是${name(known)}`;
  if (group.length === 1) return `${silhouetteName(group[0])}${/[A-Za-z]$/.test(silhouetteName(group[0])) ? ' ' : ''}就是${name(group[0])}`;
  return `${name(group[0])}就是${group.slice(1).map(name).join('、')}`;
}

/** All feed entries up to `limit` in `mode`, within the viewer's progress, sorted by index. */
export function buildFeed(
  data: DataSet,
  mode: 'episode' | 'chapter',
  limit: number,
  progress: SpoilerProgress | null | undefined
): FeedEntry[] {
  const mappings = data.episodeChapterMappings ?? [];
  const roster = new Set(data.roster ?? []);
  const out: FeedEntry[] = [];
  const idx = (x: Pick<CharacterEvent, 'episodeIndex' | 'chapterIndex' | 'onlyIn'>) => eventIndexForMode(x, mode, mappings);
  const exposedAt = new Map<string, FeedEntry>(); // `${entity}@${index}` → EXPOSED / DEFECT entry

  for (const e of data.characterEvents) {
    const i = idx(e);
    if (i === undefined || i > limit || !isWithinProgress(e, progress, mappings)) continue;
    const kind: FeedKind =
      e.type === 'DEATH' || e.type === 'FAKE_DEATH' ? 'death'
        : e.type === 'JOIN' ? 'join'
          : e.type === 'EXPOSED' || e.type === 'DEFECT' ? 'reveal'
            : 'event';
    const main = e.type === 'JOIN' ? roster.has(e.entity_id) : e.type !== 'LEAVE';
    const tick = e.type === 'DEATH' ? 'death' : kind === 'reveal' ? 'exposed' : 'event';
    const entry: FeedEntry = { id: e.id, index: i, title: e.description, kind, main, tick, entityId: e.entity_id, personaId: e.persona_id };
    out.push(entry);
    if (kind === 'reveal' && !exposedAt.has(`${e.entity_id}@${i}`)) exposedAt.set(`${e.entity_id}@${i}`, entry);
  }

  // relationship changes ("关系"; romantic links are also "情感"). A change is listed from the point its
  // link is revealed on (never earlier: the link itself would be a spoiler), within the viewer's progress.
  const entityOf = new Map(data.entities.flatMap((en) => en.personas.map((p) => [p.persona_id, en.entity_id] as const)));
  for (const e of relationshipEventsUpTo(data.relationshipEvents, mode === 'episode' ? { episodeIndex: limit } : { chapterIndex: limit }, progress, mappings)) {
    const link = data.links.find((l) => relationshipIdsFor(l).includes(e.relationshipId));
    if (!link) continue;
    const linkAt = link.revealedAt ? idx(link.revealedAt) : undefined;
    if (link.revealedAt && (linkAt === undefined || linkAt > limit || !isWithinProgress(link.revealedAt, progress, mappings))) continue;
    const ends = [link.source_persona_id, link.target_persona_id];
    const romantic = link.type === 'romantic';
    out.push({
      id: `rel:${e.id}`,
      index: Math.max(e.index, linkAt ?? -Infinity),
      title: e.description,
      kind: romantic ? 'cp' : 'relation',
      main: true,
      tick: romantic ? 'cp' : 'relation',
      entityIds: ends.map((p) => entityOf.get(p)!).filter(Boolean),
      personaIds: ends,
      status: CP_STATUS_LABEL[e.newStatus],
    });
  }

  for (const en of data.entities) {
    const at = (p: Persona) => (p.revealedAt ? idx(p.revealedAt) : undefined);
    const groups = new Map<number, Persona[]>();
    for (const p of en.personas) {
      const i = at(p);
      if (!p.revealedAt || i === undefined || i > limit || !isWithinProgress(p.revealedAt, progress, mappings)) continue;
      groups.set(i, [...(groups.get(i) ?? []), p]);
    }
    for (const [i, group] of groups) {
      const ids = group.map((p) => p.persona_id);
      const ex = exposedAt.get(`${en.entity_id}@${i}`);
      if (ex) {
        ex.revealedPersonaIds = [...(ex.revealedPersonaIds ?? []), ...ids];
        continue;
      }
      const before = en.personas.filter((p) => {
        if (!p.revealedAt) return !p.hiddenUntilRevealed;
        const j = at(p);
        return j !== undefined && j < i;
      });
      out.push({
        id: `reveal:${en.entity_id}@${i}`,
        index: i,
        title: revealTitle(group, before),
        kind: 'reveal',
        main: true,
        tick: 'reveal',
        entityId: en.entity_id,
        personaId: ids.length === 1 ? ids[0] : undefined,
        revealedPersonaIds: ids,
      });
    }
  }
  return out.sort((a, b) => a.index - b.index);
}
