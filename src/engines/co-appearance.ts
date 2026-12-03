/**
 * Co-appearance counts, computed in the browser from public/appearances.json so that the
 * lines follow the timeline (only issues up to the current point count, so later
 * co-appearances never leak past the viewer's progress).
 */
export interface AppearanceRecord {
  episodes: number[];
  chapters: number[];
}

export interface AppearancesFile {
  totalEpisodes: number;
  totalChapters: number;
  characters: Record<string, AppearanceRecord & { pages?: string[] }>;
}

export interface CoAppearancePair {
  a: string;
  b: string;
  count: number;
}

/** Number of entries in a sorted list that are <= limit (binary search). */
export function countUpTo(sorted: number[], limit: number): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] <= limit) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Shared issues of two sorted lists, counting only values <= limit. */
export function sharedUpTo(a: number[], b: number[], limit: number): number {
  let i = 0;
  let j = 0;
  let n = 0;
  while (i < a.length && j < b.length) {
    const x = a[i];
    const y = b[j];
    if (x > limit || y > limit) break;
    if (x === y) { n++; i++; j++; }
    else if (x < y) i++;
    else j++;
  }
  return n;
}

/**
 * Pairwise co-appearance among `entityIds`, up to `limit` in the given mode.
 * Keeps, for every entity, its `perNode` strongest partners with at least `minCount` shared issues.
 */
export function coAppearancePairs(
  file: AppearancesFile | null,
  entityIds: string[],
  mode: 'episode' | 'chapter',
  limit: number,
  { perNode = 3, minCount = 3 }: { perNode?: number; minCount?: number } = {}
): CoAppearancePair[] {
  if (!file) return [];
  const key = mode === 'episode' ? 'episodes' : 'chapters';
  const ids = entityIds.filter((id) => file.characters[id]);
  const all: CoAppearancePair[] = [];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const count = sharedUpTo(file.characters[ids[i]][key], file.characters[ids[j]][key], limit);
      if (count >= minCount) all.push({ a: ids[i], b: ids[j], count });
    }
  }
  all.sort((x, y) => y.count - x.count);
  const used = new Map<string, number>();
  const kept: CoAppearancePair[] = [];
  for (const p of all) {
    const ua = used.get(p.a) ?? 0;
    const ub = used.get(p.b) ?? 0;
    if (ua >= perNode && ub >= perNode) continue;
    kept.push(p);
    used.set(p.a, ua + 1);
    used.set(p.b, ub + 1);
  }
  return kept;
}
