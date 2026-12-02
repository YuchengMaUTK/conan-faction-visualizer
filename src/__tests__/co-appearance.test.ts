import { describe, it, expect } from 'vitest';
import { coAppearancePairs, countUpTo, sharedUpTo, type AppearancesFile } from '../engines/co-appearance';

const file: AppearancesFile = {
  totalEpisodes: 100,
  totalChapters: 100,
  characters: {
    e_a: { episodes: [1, 2, 3, 10, 20, 30], chapters: [5, 6] },
    e_b: { episodes: [2, 3, 10, 30], chapters: [6] },
    e_c: { episodes: [3, 50, 60], chapters: [] },
  },
};

describe('co-appearance (computed in the browser, up to the current point)', () => {
  it('counts shared issues only up to the limit, so later co-appearances never leak', () => {
    expect(sharedUpTo(file.characters.e_a.episodes, file.characters.e_b.episodes, 100)).toBe(4);
    expect(sharedUpTo(file.characters.e_a.episodes, file.characters.e_b.episodes, 10)).toBe(3);
    expect(sharedUpTo(file.characters.e_a.episodes, file.characters.e_b.episodes, 2)).toBe(1);
    expect(countUpTo([1, 5, 9], 5)).toBe(2);
  });
  it('builds pairs per mode with thresholds and a per-node cap', () => {
    expect(coAppearancePairs(file, ['e_a', 'e_b', 'e_c'], 'episode', 100, { minCount: 1 })).toEqual([
      { a: 'e_a', b: 'e_b', count: 4 },
      { a: 'e_a', b: 'e_c', count: 1 },
      { a: 'e_b', b: 'e_c', count: 1 },
    ]);
    expect(coAppearancePairs(file, ['e_a', 'e_b', 'e_c'], 'episode', 5, { minCount: 2 })).toEqual([{ a: 'e_a', b: 'e_b', count: 2 }]);
    expect(coAppearancePairs(file, ['e_a', 'e_b'], 'chapter', 100, { minCount: 1 })).toEqual([{ a: 'e_a', b: 'e_b', count: 1 }]);
    expect(coAppearancePairs(file, ['e_a', 'e_b', 'e_c'], 'episode', 100, { minCount: 1, perNode: 1 })).toHaveLength(2);
    expect(coAppearancePairs(null, ['e_a'], 'episode', 100)).toEqual([]);
  });
});
