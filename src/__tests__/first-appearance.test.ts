import { describe, it, expect } from 'vitest';
import rawData from '../../public/conan-data.json';
import type { DataSet } from '../types';
import { computeSnapshot } from '../engines/event-engine';
import { appearancesText, firstAppearanceText } from '../engines/labels';

const data = rawData as unknown as DataSet;
const ent = (id: string) => data.entities.find((e) => e.entity_id === id)!;
const shown = (id: string, ep: number) => {
  const s = computeSnapshot(data, { episodeIndex: ep });
  return [...s.redFaction, ...s.blackFaction].some((c) => c.entity_id === id);
};

describe('first appearance', () => {
  it('every entity has a first_appearance; main-series entities have a main-series number', () => {
    for (const e of data.entities) {
      expect(e.first_appearance, e.entity_id).toBeDefined();
      if (!e.canon) expect(firstAppearanceText(e.first_appearance), e.entity_id).not.toBeNull();
    }
    expect(ent('e_kanenori_wakita').first_appearance).toEqual({ manga_file: 607, anime_episode: 502 });
  });

  it('card text: source-aware, never a placeholder', () => {
    expect(firstAppearanceText(ent('e_toshiro_odagiri').first_appearance)).toBe('剧场版第 4 部');
    expect(firstAppearanceText(ent('e_kanenori_wakita').first_appearance)).toBe('漫画第 607 话 · 动画第 502 集');
    expect(firstAppearanceText(ent('e_akako_koizumi').first_appearance)).toBe('《魔术快斗》第 6 话');
    expect(firstAppearanceText(ent('e_kaito_kuroba').first_appearance)).toBe('《魔术快斗》第 1 话 · 漫画第 156 话 · 动画第 76 集');
    expect(firstAppearanceText(undefined)).toBeNull();
    expect(firstAppearanceText({})).toBeNull();
  });

  it('"动画出场": no "0 集"; movie characters read 主要登场于剧场版', () => {
    expect(appearancesText(ent('e_toshiro_odagiri'))).toBe('主要登场于剧场版');
    expect(appearancesText({ base_appearances: 0 })).toBeNull();
    expect(appearancesText({ base_appearances: 12 })).toBe('12 集');
    for (const e of data.entities) expect(appearancesText(e) ?? '').not.toMatch(/^0 /);
  });

  it('no placeholder JOIN at ep1 / File 1: only characters whose first appearance is episode 1 / File 1', () => {
    const ok = (id: string, field: 'anime_episode' | 'manga_file') => ent(id).first_appearance?.[field] === 1;
    for (const e of data.characterEvents.filter((x) => x.type === 'JOIN')) {
      if (e.episodeIndex === 1) expect(ok(e.entity_id, 'anime_episode'), e.id).toBe(true);
      if (e.chapterIndex === 1) expect(ok(e.entity_id, 'manga_file'), e.id).toBe(true);
    }
    expect(data.characterEvents.filter((x) => x.entity_id === 'e_shinichi' && x.type === 'JOIN')).toHaveLength(1);
  });

  it('timeline: Riesling (Movie 20) is always shown, but not as a "第 1 集" JOIN; Kobayashi (Movie 3, then TV ep146) appears at ep146', () => {
    const j = data.characterEvents.find((e) => e.id === 'evt-auto-e_riesling')!;
    expect(j.episodeIndex).toBeUndefined();
    expect(j.chapterIndex).toBeUndefined();
    expect(shown('e_riesling', 1)).toBe(true);
    expect(shown('e_toshiro_odagiri', 1)).toBe(true);
    expect(shown('e_detective_kobayashi', 145)).toBe(false);
    expect(shown('e_detective_kobayashi', 146)).toBe(true);
    expect(shown('e_kanenori_wakita', 501)).toBe(false);
    expect(shown('e_kanenori_wakita', 502)).toBe(true);
  });
});
