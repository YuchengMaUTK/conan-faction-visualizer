import { describe, it, expect } from 'vitest';
import rawData from '../../public/conan-data.json';
import type { DataSet } from '../types';
import { buildStorylines } from '../engines/storyline';

const data = rawData as unknown as DataSet;
const lines = (o: Partial<Parameters<typeof buildStorylines>[1]> = {}) =>
  buildStorylines(data, { mode: 'episode', limit: data.metadata.totalEpisodes, godEye: false, ...o });

describe('storyline', () => {
  it('Shiho starts in the org band and defects to Justice at ep 129', () => {
    const l = lines().find((x) => x.entityId === 'e_miyano_shiho')!;
    expect(l.points[0].band).toBe('BLACK');
    expect(l.points[l.points.length - 1]).toEqual({ x: 129, band: 'RED' });
    expect(l.markers.some((m) => m.type === 'DEFECT' && m.x === 129)).toBe(true);
    expect(l.tone).toBe('mole');
  });

  it('death ends a line', () => {
    const akemi = lines().find((x) => x.entityId === 'e_akemi_miyano' || x.label === '宫野明美')!;
    expect(akemi.ended).toBe(true);
    expect(akemi.end).toBe(128);
  });

  it('honours the spoiler limit: no events or reveals past it, the Boss stays anonymous', () => {
    const ls = lines({ limit: 900, progress: { episode: 900 } });
    for (const l of ls) for (const m of l.markers) expect(m.x).toBeLessThanOrEqual(900);
    const boss = ls.find((x) => x.entityId === 'e_renya_karasuma')!;
    expect(boss.label).toBe('BOSS ?');
    expect(ls.find((x) => x.entityId === 'e_furuya')!.markers.some((m) => m.type === 'REVEAL')).toBe(true);
    expect(lines({ limit: 700 }).find((x) => x.entityId === 'e_furuya')!.tone).toBe('black');
    // Furuya's label follows the partial reveal: never 降谷零 before File 897
    const fur = (limit: number) => lines({ mode: 'chapter', limit }).find((x) => x.entityId === 'e_furuya')!.label;
    expect(fur(822)).toBe('安室透');
    expect(fur(850)).toBe('安室透 / 波本');
    expect(fur(900)).toBe('降谷零');
  });

  it('follows the timeline mode and onlyIn (manga-only events vanish in anime mode)', () => {
    const manga = data.characterEvents.find((e) => e.onlyIn === 'manga' && e.type !== 'PLOT');
    const chapterLines = lines({ mode: 'chapter', limit: data.metadata.totalChapters });
    expect(chapterLines.length).toBeGreaterThan(20);
    if (manga) {
      const ep = lines().find((x) => x.entityId === manga.entity_id);
      expect(ep?.markers.some((m) => m.x === manga.chapterIndex && m.type === manga.type) ?? false).toBe(false);
    }
  });
});
