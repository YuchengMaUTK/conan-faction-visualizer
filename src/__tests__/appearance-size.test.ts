/** Phase 4 gate 2: avatar size follows the timeline. */
import { describe, it, expect } from 'vitest';
import rawData from '../../public/conan-data.json';
import appearancesFile from '../../public/appearances.json';
import type { DataSet, TimePoint } from '../types';
import type { AppearancesFile } from '../engines/co-appearance';
import { computeSnapshot } from '../engines/event-engine';
import { buildScene, snapshotStates } from '../engines/scene';
import { filterLinksBySpoiler } from '../engines/spoiler';
import { CANON_RADIUS, nodeRadii } from '../engines/layout';
import { appearanceCounter, buildAppearanceIndex, estimatedEntities, linearEstimate } from '../engines/appearance-size';

const data = rawData as unknown as DataSet;
const index = buildAppearanceIndex(appearancesFile as unknown as AppearancesFile);

function radiiAt(point: TimePoint, compact = false) {
  const mode = point.chapterIndex !== undefined ? 'chapter' : 'episode';
  const limit = (point.chapterIndex ?? point.episodeIndex)!;
  const scene = buildScene(data, snapshotStates(computeSnapshot(data, point)), filterLinksBySpoiler(data.links, point, null, data.episodeChapterMappings), point, {
    factionFilters: {},
    appearances: appearanceCounter(index, mode, limit, mode === 'episode' ? data.metadata.totalEpisodes : data.metadata.totalChapters),
  });
  return { scene, r: nodeRadii(scene.nodes, compact) };
}
const radiusOf = (x: ReturnType<typeof radiiAt>, persona: string) => {
  const n = x.scene.nodes.find((m) => m.personaIds.includes(persona))!;
  return x.r.get(n.id)!;
};

describe('avatar size follows the timeline', () => {
  it('counts only appearances up to the point (binary search on sorted lists)', () => {
    const count = (ep: number) => appearanceCounter(index, 'episode', ep)(data.entities.find((e) => e.entity_id === 'e_furuya')!);
    const first = (appearancesFile as any).characters.e_furuya.episodes[0];
    expect(count(first - 1)).toBe(0);
    expect(count(first)).toBe(1);
    expect(count(700)).toBeGreaterThan(0);
    expect(count(700)).toBeLessThan(count(1221));
    expect(count(1221)).toBe((appearancesFile as any).characters.e_furuya.episodes.filter((x: number) => x <= 1221).length);
  });

  it('Rei Furuya is smaller at episode 700 than at episode 1221', () => {
    expect(radiusOf(radiiAt({ episodeIndex: 700 }), 'p_furuya_amuro')).toBeLessThan(radiusOf(radiiAt({ episodeIndex: 1221 }), 'p_furuya_psb'));
  });

  it('Shinichi is not the biggest avatar at episode 1 (everyone has at most one appearance)', () => {
    const x = radiiAt({ episodeIndex: 1 });
    const max = Math.max(...x.r.values());
    const shinichi = radiusOf(x, 'p_shinichi');
    expect(x.r.size).toBeGreaterThan(1);
    expect([...x.r.values()].filter((v) => v === max).length > 1 || shinichi < max).toBe(true);
  });

  it('movie / Magic Kaito characters keep the same size at every point', () => {
    const points: TimePoint[] = [{ episodeIndex: 1 }, { episodeIndex: 500 }, { episodeIndex: 1221 }, { chapterIndex: 300 }, { chapterIndex: 1169 }];
    const canon = data.entities.filter((e) => e.canon).map((e) => e.personas[0].persona_id);
    expect(canon.length).toBeGreaterThan(0);
    for (const pid of canon) {
      const sizes = new Set(points.map((p) => { const x = radiiAt(p); const n = x.scene.nodes.find((m) => m.personaIds.includes(pid)); return n ? x.r.get(n.id) : undefined; }));
      expect(sizes.size, pid).toBe(1);
    }
    const irish = radiiAt({ episodeIndex: 1221 });
    expect(radiusOf(irish, 'p_irish')).toBe(CANON_RADIUS(false));
  });

  it('people without an appearance list are estimated linearly from their first appearance (no all-time total)', () => {
    const est = estimatedEntities(data, index).map((e) => e.entity_id).sort();
    // listed in the PR: still no "<Name> Appearances" list after the phase-4 refill
    expect(est).toEqual(['e_kaitou_corbeau', 'e_kate_lauren', 'e_man_in_bar_black_organization', 'e_midoriko_nakamori', 'e_renya_karasuma', 'e_superintendent_general_hakuba']);
    const e = { entity_id: 'x', base_appearances: 100, first_appearance: { anime_episode: 101 } } as any;
    expect(linearEstimate(e, 'episode', 100, 1101)).toBe(0);
    expect(linearEstimate(e, 'episode', 601, 1101)).toBe(50);
    expect(linearEstimate(e, 'episode', 5000, 1101)).toBe(100);
  });

  it('Kaito (Kid list refilled) is not bigger than the median of his side at episode 100', () => {
    const x = radiiAt({ episodeIndex: 100 });
    const kaito = x.scene.nodes.find((n) => n.entityId === 'e_kaito_kuroba')!;
    const side = x.scene.nodes.filter((n) => n.isMain && n.zone === kaito.zone && !n.canon).map((n) => x.r.get(n.id)!).sort((a, b) => a - b);
    const median = side[Math.floor(side.length / 2)];
    expect(x.r.get(kaito.id)!).toBeLessThanOrEqual(median);
    expect((appearancesFile as any).characters.e_kaito_kuroba.episodes.length).toBeGreaterThan(20);
  });
});
