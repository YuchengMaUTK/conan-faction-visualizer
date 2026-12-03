import { describe, it, expect } from 'vitest';
import rawData from '../../public/conan-data.json';
import type { DataSet, EpisodeChapterMapping, Link } from '../types';
import {
  clampToProgress,
  filterEventsBySpoiler,
  filterLinksBySpoiler,
  isRevealedAt,
  isWithinProgress,
  loadProgress,
  progressLimit,
  saveProgress,
} from '../engines/spoiler';

const data = rawData as unknown as DataSet;
const M = data.episodeChapterMappings;

const mappings: EpisodeChapterMapping[] = [
  { episodeIndex: 100, chapterIndex: 120, publicationDate: '2000-01' },
  { episodeIndex: 200, chapterIndex: 260, publicationDate: '2002-01' },
];

const link = (extra: Partial<Link> = {}): Link => ({
  source_persona_id: 'p_a', target_persona_id: 'p_b', type: 'rivalry', label: { en: 'x' }, ...extra,
});

describe('reveal points', () => {
  it('no reveal point = always revealed', () => {
    expect(isRevealedAt(undefined, { episodeIndex: 1 }, mappings)).toBe(true);
  });
  it('compares in the point mode, using the reveal point own number for that mode', () => {
    const r = { episodeIndex: 150, chapterIndex: 190 };
    expect(isRevealedAt(r, { episodeIndex: 149 }, mappings)).toBe(false);
    expect(isRevealedAt(r, { episodeIndex: 150 }, mappings)).toBe(true);
    expect(isRevealedAt(r, { chapterIndex: 189 }, mappings)).toBe(false);
    expect(isRevealedAt(r, { chapterIndex: 190 }, mappings)).toBe(true);
  });
  it('falls back to the mapping when the reveal point lacks that mode', () => {
    expect(isRevealedAt({ episodeIndex: 200 }, { chapterIndex: 250 }, mappings)).toBe(false);
    expect(isRevealedAt({ episodeIndex: 200 }, { chapterIndex: 260 }, mappings)).toBe(true);
  });
});

describe('spoiler progress', () => {
  it('no progress = no limit', () => {
    expect(isWithinProgress({ episodeIndex: 999 }, null, mappings)).toBe(true);
    expect(progressLimit(null, 'episode', mappings)).toBeUndefined();
  });
  it('known if within progress in either medium', () => {
    const prog = { episode: 100, chapter: 300 };
    expect(isWithinProgress({ episodeIndex: 150, chapterIndex: 200 }, prog, mappings)).toBe(true); // read it in the manga
    expect(isWithinProgress({ episodeIndex: 150, chapterIndex: 400 }, prog, mappings)).toBe(false);
    expect(isWithinProgress({ episodeIndex: 90, chapterIndex: 400 }, prog, mappings)).toBe(true); // watched it
  });
  it('onlyIn items are only judged in their own medium', () => {
    expect(isWithinProgress({ chapterIndex: 50, onlyIn: 'manga' }, { episode: 500 }, mappings)).toBe(false);
    expect(isWithinProgress({ chapterIndex: 50, onlyIn: 'manga' }, { chapter: 60 }, mappings)).toBe(true);
  });
  it('limit per mode takes the further medium (converted via mapping)', () => {
    expect(progressLimit({ episode: 100 }, 'episode', mappings)).toBe(100);
    expect(progressLimit({ chapter: 260 }, 'episode', mappings)).toBe(200);
    expect(progressLimit({ episode: 200, chapter: 120 }, 'chapter', mappings)).toBe(260);
  });
  it('clamps the time point to progress', () => {
    expect(clampToProgress({ episodeIndex: 999 }, { episode: 150 }, mappings)).toEqual({ episodeIndex: 150 });
    expect(clampToProgress({ episodeIndex: 50 }, { episode: 150 }, mappings)).toEqual({ episodeIndex: 50 });
    expect(clampToProgress({ chapterIndex: 999 }, { chapter: 300 }, mappings)).toEqual({ chapterIndex: 300 });
    expect(clampToProgress({ episodeIndex: 999 }, null, mappings)).toEqual({ episodeIndex: 999 });
  });
  it('filters events past progress', () => {
    const evs = [
      { id: 'a', entity_id: 'e', type: 'JOIN' as const, episodeIndex: 10, description: '' },
      { id: 'b', entity_id: 'e', type: 'DEATH' as const, episodeIndex: 500, description: '' },
    ];
    expect(filterEventsBySpoiler(evs, { episode: 100 }, mappings).map((e) => e.id)).toEqual(['a']);
  });
  it('persists progress in storage and ignores junk', () => {
    const mem = new Map<string, string>();
    const st = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
    saveProgress({ episode: 500 }, st);
    expect(loadProgress(st)).toEqual({ episode: 500 });
    saveProgress(null, st);
    expect(loadProgress(st)).toBeNull();
    mem.set('conan-visualizer:spoiler-progress', '{"episode":-3,"chapter":"x"}');
    expect(loadProgress(st)).toBeNull();
  });
});

describe('link revealedAt', () => {
  it('links without revealedAt always pass; with it they follow the time point and progress', () => {
    const ls = [link(), link({ target_persona_id: 'p_c', revealedAt: { episodeIndex: 150, chapterIndex: 190 } })];
    expect(filterLinksBySpoiler(ls, { episodeIndex: 149 }, null, mappings)).toHaveLength(1);
    expect(filterLinksBySpoiler(ls, { episodeIndex: 150 }, null, mappings)).toHaveLength(2);
    // time point past it but the viewer has not seen it
    expect(filterLinksBySpoiler(ls, { episodeIndex: 300 }, { episode: 120, chapter: 150 }, mappings)).toHaveLength(1);
    expect(filterLinksBySpoiler(ls, { episodeIndex: 300 }, { chapter: 190 }, mappings)).toHaveLength(2);
  });

  it('every link to the Boss is revealed at ep 942 / File 1008', () => {
    const boss = data.links.filter((l) => l.target_persona_id === 'p_renya_karasuma' || l.source_persona_id === 'p_renya_karasuma');
    const n = boss.length;
    expect(n).toBeGreaterThanOrEqual(2);
    for (const l of boss) expect(l.revealedAt).toEqual({ episodeIndex: 942, chapterIndex: 1008 });
    const visible = (pt: { episodeIndex?: number; chapterIndex?: number }) =>
      filterLinksBySpoiler(data.links, pt, null, M).filter((l) => l.target_persona_id === 'p_renya_karasuma' || l.source_persona_id === 'p_renya_karasuma').length;
    expect(visible({ episodeIndex: 941 })).toBe(0);
    expect(visible({ episodeIndex: 942 })).toBe(n);
    expect(visible({ chapterIndex: 1007 })).toBe(0);
    expect(visible({ chapterIndex: 1008 })).toBe(n);
  });

  it('all persona reveal points are present (phase 3 adds Scotch/Hiromitsu, Kaito/Kid, first Kid, Rum; phase 4 adds Asaka)', () => {
    const ids = data.entities.flatMap((e) => e.personas).filter((x) => x.revealedAt).map((x) => x.persona_id).sort();
    expect(ids).toEqual([
      'p_akai_bo', 'p_akai_okiya', 'p_asaka', 'p_furuya_amuro', 'p_furuya_bourbon', 'p_furuya_psb', 'p_hiromitsu_morofushi', 'p_hondou', 'p_kaito_kuroba', 'p_kir', 'p_miyano_shiho', 'p_renya_karasuma', 'p_rum', 'p_sharon_vineyard', 'p_toichi_kid',
    ]);
    const hidden = data.entities.flatMap((e) => e.personas).filter((x) => x.hiddenUntilRevealed).map((x) => x.persona_id).sort();
    expect(hidden).toEqual(['p_akai_bo', 'p_asaka', 'p_furuya_psb', 'p_hiromitsu_morofushi', 'p_hondou', 'p_kaito_kuroba']);
  });
});
