/**
 * Avatar size follows the timeline (phase 4 gate 2).
 *
 * The appearance count of a person is the number of their episodes (anime mode) or chapters (manga
 * mode) up to the current point, from public/appearances.json — not the all-time total, which made
 * later characters big at early points (a spoiler). The lists are sorted once and counted with a
 * binary search, so moving the pill costs O(people · log n). The same count is shown on the person
 * card ("动画出场 N 集" / "漫画出场 N 话").
 *
 * - appearances.json is per entity, so a merged node (Akai, Furuya …) counts the union of all its
 *   identities' appearances.
 * - Movie / Magic Kaito characters (Entity.canon) are not counted: they get a fixed medium size
 *   (layout.ts nodeRadii).
 * - Main-series people without an appearance list are estimated linearly (PR #4 review: the
 *   all-time total made Kaito big at episode 100):
 *     count = base_appearances × (current − first appearance) ÷ (latest − first appearance),
 *   clamped to 0 … base_appearances.
 */
import type { DataSet, Entity } from '../types';
import { countUpTo, type AppearancesFile } from './co-appearance';
import type { AppearanceCounter } from './scene';

export interface AppearanceIndex {
  episodes: Map<string, number[]>;
  chapters: Map<string, number[]>;
}

/** Sorted per-entity lists (built once per appearances.json). */
export function buildAppearanceIndex(file: AppearancesFile | null): AppearanceIndex | null {
  if (!file) return null;
  const episodes = new Map<string, number[]>();
  const chapters = new Map<string, number[]>();
  for (const [id, rec] of Object.entries(file.characters)) {
    if (rec.episodes?.length) episodes.set(id, [...rec.episodes].sort((a, b) => a - b));
    if (rec.chapters?.length) chapters.set(id, [...rec.chapters].sort((a, b) => a - b));
  }
  return { episodes, chapters };
}

const hasList = (index: AppearanceIndex, id: string) => index.episodes.has(id) || index.chapters.has(id);

/** Main-series entities with no appearance list at all: their count is a linear estimate (listed in the PR). */
export function estimatedEntities(data: DataSet, index: AppearanceIndex | null): Entity[] {
  return data.entities.filter((e) => !e.canon && !(index && hasList(index, e.entity_id)));
}

/** Linear estimate of the appearances up to `limit` for a person without an appearance list. */
export function linearEstimate(e: Entity, mode: 'episode' | 'chapter', limit: number, latest: number): number {
  const fa = e.first_appearance;
  const first = (mode === 'episode' ? fa?.anime_episode : fa?.manga_file) ?? 1;
  if (limit < first) return 0;
  if (latest <= first) return e.base_appearances;
  const n = (e.base_appearances * (limit - first)) / (latest - first);
  return Math.max(0, Math.min(e.base_appearances, n));
}

/**
 * Counter for buildScene: appearances of an entity up to `limit` (the current point, already capped by
 * the spoiler progress) in `mode`; `latest` = the last episode / chapter (metadata totals).
 * Without an index (file not loaded yet) it is the all-time total.
 */
export function appearanceCounter(index: AppearanceIndex | null, mode: 'episode' | 'chapter', limit: number, latest = Infinity): AppearanceCounter {
  if (!index) return (e) => e.base_appearances;
  const lists = mode === 'episode' ? index.episodes : index.chapters;
  return (e) => {
    if (!hasList(index, e.entity_id)) return linearEstimate(e, mode, limit, latest);
    const xs = lists.get(e.entity_id);
    return xs ? countUpTo(xs, limit) : 0;
  };
}

/** Is this person's count an estimate? (no appearance list) */
export const isEstimated = (index: AppearanceIndex | null) => (e: Entity) => !!index && !e.canon && !hasList(index, e.entity_id);
