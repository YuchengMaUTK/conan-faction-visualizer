/**
 * Story arcs on the timeline (pure).
 * - level 1 (default): the labels under the capsule timeline and the 大事记 section titles;
 * - level 2: sub-arcs (phase 4) — the subtitle in the bubble above the pill while the point is inside
 *   one (hover / playback), and a sub-heading in the 大事记. They never get a label of their own, so
 *   they never overlap the level-1 labels.
 * An arc without a start number for a mode (not animated yet, or not in the main manga) does not
 * exist in that mode.
 */
import type { StoryArc } from '../types';

export type ArcMode = 'episode' | 'chapter';

export const arcLevel = (a: StoryArc): 1 | 2 => a.level ?? 1;

export function arcStart(a: StoryArc, mode: ArcMode): number | undefined {
  return mode === 'episode' ? a.startEpisodeIndex : a.startChapterIndex;
}

/** Last index of the arc (its start when no end is given). */
export function arcEnd(a: StoryArc, mode: ArcMode): number | undefined {
  return (mode === 'episode' ? a.endEpisodeIndex : a.endChapterIndex) ?? arcStart(a, mode);
}

/** Arcs of one level that exist in this mode, sorted by start. */
export function arcsOf(arcs: StoryArc[], mode: ArcMode, level: 1 | 2): (StoryArc & { start: number })[] {
  return arcs
    .filter((a) => arcLevel(a) === level)
    .map((a) => ({ ...a, start: arcStart(a, mode) }))
    .filter((a): a is StoryArc & { start: number } => a.start !== undefined)
    .sort((x, y) => x.start - y.start);
}

/** The level-1 arc the index falls in: the one with the latest start at or before it. */
export function arcAt(arcs: StoryArc[], mode: ArcMode, index: number): StoryArc | undefined {
  let found: StoryArc | undefined;
  for (const a of arcsOf(arcs, mode, 1)) if (a.start <= index) found = a;
  return found;
}

/** The level-2 sub-arc the index is inside (start ≤ index ≤ end), if any. */
export function subArcAt(arcs: StoryArc[], mode: ArcMode, index: number): StoryArc | undefined {
  let found: StoryArc | undefined;
  for (const a of arcsOf(arcs, mode, 2)) if (a.start <= index && index <= (arcEnd(a, mode) ?? a.start)) found = a;
  return found;
}
