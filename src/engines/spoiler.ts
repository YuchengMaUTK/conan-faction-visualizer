import type {
  CharacterEvent,
  EpisodeChapterMapping,
  Link,
  RevealPoint,
  TimePoint,
} from '../types';
import { eventIndexForMode } from './event-engine';
import { convertTimePoint } from './timeline-utils';

/**
 * Spoiler progress: "I've seen up to anime episode N / manga chapter M".
 * Either field may be missing; when both are missing there is no limit.
 * Something counts as known when it is within progress in EITHER medium.
 */
export interface SpoilerProgress {
  episode?: number;
  chapter?: number;
}

export type IndexMode = 'episode' | 'chapter';

type Indexed = Pick<CharacterEvent, 'episodeIndex' | 'chapterIndex' | 'onlyIn'>;

export function hasProgress(p: SpoilerProgress | null | undefined): p is SpoilerProgress {
  return !!p && (p.episode !== undefined || p.chapter !== undefined);
}

/** The episode/chapter mode a TimePoint is expressed in (dates are converted to episodes). */
export function pointIndex(
  point: TimePoint,
  mappings: EpisodeChapterMapping[]
): { mode: IndexMode; value: number } | null {
  if (point.episodeIndex !== undefined) return { mode: 'episode', value: point.episodeIndex };
  if (point.chapterIndex !== undefined) return { mode: 'chapter', value: point.chapterIndex };
  if (point.publicationDate !== undefined) {
    const ep = convertTimePoint(point, 'episode', mappings).episodeIndex;
    if (ep !== undefined) return { mode: 'episode', value: ep };
  }
  return null;
}

/**
 * Is something with the given reveal point already revealed at `point`?
 * Undefined reveal point = always revealed. Compared in the point's own mode,
 * using the reveal point's own number for that mode and the mapping only as a fallback.
 */
export function isRevealedAt(
  reveal: RevealPoint | undefined,
  point: TimePoint,
  mappings: EpisodeChapterMapping[]
): boolean {
  if (!reveal || (reveal.episodeIndex === undefined && reveal.chapterIndex === undefined)) return true;
  const p = pointIndex(point, mappings);
  if (!p) return false;
  const idx = eventIndexForMode(reveal, p.mode, mappings);
  return idx !== undefined && idx <= p.value;
}

/**
 * Is an indexed item (event / reveal point) within the viewer's progress?
 * Known if within progress in either medium. onlyIn items are only judged in their own medium.
 */
export function isWithinProgress(
  item: Indexed,
  progress: SpoilerProgress | null | undefined,
  mappings: EpisodeChapterMapping[]
): boolean {
  if (!hasProgress(progress)) return true;
  if (progress.episode !== undefined) {
    const ep = eventIndexForMode(item, 'episode', mappings);
    if (ep !== undefined && ep <= progress.episode) return true;
  }
  if (progress.chapter !== undefined) {
    const ch = eventIndexForMode(item, 'chapter', mappings);
    if (ch !== undefined && ch <= progress.chapter) return true;
  }
  return false;
}

/**
 * The furthest index the viewer may see in `mode`: the larger of the progress in that
 * medium and the progress in the other medium converted through the mapping.
 * Returns undefined when there is no limit.
 */
export function progressLimit(
  progress: SpoilerProgress | null | undefined,
  mode: IndexMode,
  mappings: EpisodeChapterMapping[]
): number | undefined {
  if (!hasProgress(progress)) return undefined;
  const candidates: number[] = [];
  const own = mode === 'episode' ? progress.episode : progress.chapter;
  if (own !== undefined) candidates.push(own);
  const otherPoint: TimePoint | null =
    mode === 'episode'
      ? progress.chapter !== undefined ? { chapterIndex: progress.chapter } : null
      : progress.episode !== undefined ? { episodeIndex: progress.episode } : null;
  if (otherPoint && mappings.length > 0) {
    const c = convertTimePoint(otherPoint, mode, mappings);
    const v = mode === 'episode' ? c.episodeIndex : c.chapterIndex;
    if (v !== undefined) candidates.push(v);
  }
  return candidates.length ? Math.max(...candidates) : undefined;
}

/** Clamp a TimePoint so it never goes past the viewer's progress. */
export function clampToProgress(
  point: TimePoint,
  progress: SpoilerProgress | null | undefined,
  mappings: EpisodeChapterMapping[]
): TimePoint {
  if (!hasProgress(progress)) return point;
  const p = pointIndex(point, mappings);
  if (!p) return point;
  const limit = progressLimit(progress, p.mode, mappings);
  if (limit === undefined || p.value <= limit) return point;
  return p.mode === 'episode' ? { episodeIndex: limit } : { chapterIndex: limit };
}

/** Links visible at `point` and within progress (links without revealedAt are always visible). */
export function filterLinksBySpoiler<L extends Link>(
  links: L[],
  point: TimePoint,
  progress: SpoilerProgress | null | undefined,
  mappings: EpisodeChapterMapping[]
): L[] {
  return links.filter(
    (l) =>
      !l.revealedAt ||
      (isRevealedAt(l.revealedAt, point, mappings) && isWithinProgress(l.revealedAt, progress, mappings))
  );
}

/** Events within progress. */
export function filterEventsBySpoiler(
  events: CharacterEvent[],
  progress: SpoilerProgress | null | undefined,
  mappings: EpisodeChapterMapping[]
): CharacterEvent[] {
  return events.filter((e) => isWithinProgress(e, progress, mappings));
}

const STORAGE_KEY = 'conan-visualizer:spoiler-progress';

export function loadProgress(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): SpoilerProgress | null {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw);
    const out: SpoilerProgress = {};
    if (Number.isInteger(v?.episode) && v.episode > 0) out.episode = v.episode;
    if (Number.isInteger(v?.chapter) && v.chapter > 0) out.chapter = v.chapter;
    return hasProgress(out) ? out : null;
  } catch {
    return null;
  }
}

export function saveProgress(
  progress: SpoilerProgress | null,
  storage: Pick<Storage, 'setItem' | 'removeItem'> | undefined = globalThis.localStorage
): void {
  try {
    if (!hasProgress(progress)) storage?.removeItem(STORAGE_KEY);
    else storage?.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    /* storage unavailable (private mode) — progress just isn't remembered */
  }
}
