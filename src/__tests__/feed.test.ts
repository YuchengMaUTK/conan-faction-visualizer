import { describe, it, expect } from 'vitest';
import rawData from '../../public/conan-data.json';
import type { DataSet } from '../types';
import { buildFeed, matchesFilter, type FeedEntry } from '../engines/feed';

const data = rawData as unknown as DataSet;
const feed = (mode: 'episode' | 'chapter') => buildFeed(data, mode, mode === 'episode' ? data.metadata.totalEpisodes : data.metadata.totalChapters, null);
const at = (f: FeedEntry[], i: number) => f.filter((e) => e.index === i && e.main);

describe('大事记: one line per reveal, "A 就是 B"', () => {
  it('episode 704: exactly two reveal lines (Okiya = Akai, Amuro = Bourbon), each the phase-4 EXPOSED event', () => {
    const rows = at(feed('episode'), 704).filter((e) => e.kind === 'reveal');
    expect(rows.map((e) => e.id).sort()).toEqual(['evt-bo-s33-02', 'evt-bo-s33-04']);
    expect(rows.find((e) => e.entityId === 'e_akai')?.revealedPersonaIds).toEqual(['p_akai_okiya']);
    // the Furuya line highlights both identities; 降谷零 (not revealed until ep783) is never named
    expect(rows.find((e) => e.entityId === 'e_furuya')?.revealedPersonaIds?.sort()).toEqual(['p_furuya_amuro', 'p_furuya_bourbon']);
    for (const r of rows) expect(r.title).not.toContain('降谷零');
  });

  it('episode 783: Furuya has exactly one reveal line (the EXPOSED event, with p_furuya_psb attached)', () => {
    const rows = at(feed('episode'), 783).filter((e) => e.entityId === 'e_furuya' && e.kind === 'reveal');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: 'evt-018', kind: 'reveal', revealedPersonaIds: ['p_furuya_psb'] });
  });

  it('manga mode: File 897 has exactly one Furuya line too; File 823 / 824 split the 704 reveals', () => {
    const f = feed('chapter');
    expect(at(f, 897).filter((e) => e.entityId === 'e_furuya' && e.kind === 'reveal')).toHaveLength(1);
    expect(at(f, 823).filter((e) => e.kind === 'reveal').map((e) => e.id)).toEqual(['evt-bo-s33-02']);
    expect(at(f, 824).filter((e) => e.kind === 'reveal').map((e) => e.id)).toEqual(['evt-bo-s33-04']);
  });

  it('no "身份揭晓：X" auto lines are left, and no entity gets two reveal lines at one point', () => {
    for (const mode of ['episode', 'chapter'] as const) {
      const f = feed(mode);
      expect(f.some((e) => e.title.startsWith('身份揭晓'))).toBe(false);
      const keys = f.filter((e) => e.kind === 'reveal').map((e) => `${e.entityId}@${e.index}`);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it('hiddenUntilRevealed true identities read "A 的真实身份：B（子阵营）"', () => {
    const f = feed('chapter');
    expect(f.find((e) => e.id === 'reveal:e_hiromitsu_morofushi@1021')?.title).toBe('苏格兰威士忌的真实身份：诸伏景光（公安）');
    // Kir (File 604) now has its EXPOSED event (phase 4): the reveal is attached to it, no extra line
    expect(f.find((e) => e.id === 'reveal:e_hondou@604')).toBeUndefined();
    expect(f.find((e) => e.id === 'evt-bo-s29-04')?.revealedPersonaIds?.sort()).toEqual(['p_hondou', 'p_kir']);
    // Rum (File 1066): attached to the phase-4 EXPOSED event too
    expect(f.find((e) => e.id === 'evt-bo-s50-03')?.revealedPersonaIds).toEqual(['p_rum']);
    // a reveal without an event at that point still reads "A 就是 B"
    expect(f.find((e) => e.id === 'reveal:e_toichi_kuroba@573')?.title).toMatch(/就是/);
  });
});

describe('大事记: default "主线" filter', () => {
  const f = feed('episode');
  const roster = new Set(data.roster);

  it('keeps reveals, deaths, plot and relationship events, plus only the roster\'s first appearances', () => {
    const main = f.filter((e) => matchesFilter(e, 'main'));
    for (const e of main) if (e.kind === 'join') expect(roster.has(e.entityId!), e.id).toBe(true);
    expect(main.some((e) => e.kind === 'death')).toBe(true);
    expect(main.some((e) => e.kind === 'cp')).toBe(true);
    expect(main.some((e) => e.kind === 'event')).toBe(true);
    // a supporting character's JOIN is only under 登场 / 全部
    const side = f.find((e) => e.id === 'evt-auto-e_detective_kobayashi')!;
    expect(matchesFilter(side, 'main')).toBe(false);
    expect(matchesFilter(side, 'join')).toBe(true);
    expect(matchesFilter(side, 'all')).toBe(true);
    expect(f.filter((e) => matchesFilter(e, 'all'))).toHaveLength(f.length);
    expect(main.length).toBeLessThan(f.length);
  });

  it('JOINs without a main-series number (movie-only) are not on the timeline at all', () => {
    expect(f.some((e) => e.id === 'evt-auto-e_riesling')).toBe(false);
    expect(f.some((e) => e.id === 'evt-auto-e_toshiro_odagiri')).toBe(false);
  });
});
