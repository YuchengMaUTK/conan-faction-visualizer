/**
 * Avatar size follows the timeline (phase 4 gate 2).
 *
 * The appearance count of a person is the number of their episodes (anime mode) or chapters (manga
 * mode) up to the current point, from public/appearances.json — not the all-time total, which made
 * later characters big at early points (a spoiler). The lists are sorted once and counted with a
 * binary search, so moving the pill costs O(people · log n).
 *
 * - appearances.json is per entity, so a merged node (Akai, Furuya …) counts the union of all its
 *   identities' appearances.
 * - Movie / Magic Kaito characters (Entity.canon) are not counted: they get a fixed medium size
 *   (layout.ts nodeRadii).
 * - Main-series people without data in appearances.json fall back to Entity.base_appearances.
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

/** Main-series entities with no appearance data at all: they keep base_appearances (listed in the PR). */
export function fallbackEntities(data: DataSet, index: AppearanceIndex | null): Entity[] {
  return data.entities.filter((e) => !e.canon && !(index && (index.episodes.has(e.entity_id) || index.chapters.has(e.entity_id))));
}

/**
 * Counter for buildScene: appearances of an entity up to `limit` (the current point, already capped by
 * the spoiler progress) in `mode`. Without an index (file not loaded yet) it is the all-time total.
 */
export function appearanceCounter(index: AppearanceIndex | null, mode: 'episode' | 'chapter', limit: number): AppearanceCounter {
  if (!index) return (e) => e.base_appearances;
  const lists = mode === 'episode' ? index.episodes : index.chapters;
  return (e) => {
    if (!index.episodes.has(e.entity_id) && !index.chapters.has(e.entity_id)) return e.base_appearances;
    const xs = lists.get(e.entity_id);
    return xs ? countUpTo(xs, limit) : 0;
  };
}
