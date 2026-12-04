/**
 * Phase 4 (BO timeline, second half): persona-scoped status, FAKE_DEATH reveal points,
 * codename-only identities, not-yet-animated events and level-2 sub-arcs, on the real dataset.
 */
import { describe, it, expect } from 'vitest';
import rawData from '../../public/conan-data.json';
import type { DataSet, TimePoint } from '../types';
import { computeSnapshot, eventIndexForMode } from '../engines/event-engine';
import { buildScene, snapshotStates, type SceneNode } from '../engines/scene';
import { filterLinksBySpoiler } from '../engines/spoiler';
import { buildFeed } from '../engines/feed';
import { arcAt, arcsOf, subArcAt } from '../engines/arcs';

const data = rawData as unknown as DataSet;
const sceneAt = (point: TimePoint) =>
  buildScene(data, snapshotStates(computeSnapshot(data, point)), filterLinksBySpoiler(data.links, point, null, data.episodeChapterMappings), point, { factionFilters: {} });
const nodeOf = (nodes: SceneNode[], persona: string) => nodes.find((n) => n.personaIds.includes(persona));

describe('Akai: fake death on p_akai_fbi, Okiya on his own until File 824 / ep704', () => {
  it('ep600: FBI Akai (with Moroboshi) is grey; Okiya is a separate red node from ep509', () => {
    const { nodes } = sceneAt({ episodeIndex: 600 });
    const akai = nodeOf(nodes, 'p_akai_fbi')!;
    expect(akai.dimmed).toBe(true);
    expect(akai.fakeDead).toBe(false);
    const okiya = nodeOf(nodes, 'p_akai_okiya')!;
    expect(okiya.id).toBe('p_akai_okiya');
    expect(okiya.kind).toBe('persona');
    expect(okiya.zone).toBe('red');
    expect(okiya.dimmed).toBe(false);
    expect(nodeOf(sceneAt({ episodeIndex: 508 }).nodes, 'p_akai_okiya')).toBeUndefined();
  });

  it('ep703 vs ep704: separate and grey before, one live node after', () => {
    const before = sceneAt({ episodeIndex: 703 }).nodes;
    expect(nodeOf(before, 'p_akai_fbi')!.dimmed).toBe(true);
    expect(nodeOf(before, 'p_akai_okiya')!.id).toBe('p_akai_okiya');
    const after = sceneAt({ episodeIndex: 704 }).nodes;
    const merged = nodeOf(after, 'p_akai_fbi')!;
    expect(merged.id).toBe('e_akai');
    expect(merged.personaIds).toEqual(expect.arrayContaining(['p_akai_fbi', 'p_akai_okiya']));
    expect(merged.dimmed).toBe(false);
  });

  it('File 900: merged and alive', () => {
    const merged = nodeOf(sceneAt({ chapterIndex: 900 }).nodes, 'p_akai_fbi')!;
    expect(merged.kind).toBe('entity');
    expect(merged.dimmed).toBe(false);
    // and grey in chapter mode before File 824
    expect(nodeOf(sceneAt({ chapterIndex: 700 }).nodes, 'p_akai_fbi')!.dimmed).toBe(true);
  });

  it('every FAKE_DEATH has a revealedAt not before the event', () => {
    const fakes = data.characterEvents.filter((e) => e.type === 'FAKE_DEATH');
    expect(fakes.length).toBe(3);
    for (const e of fakes) {
      expect(e.revealedAt).toBeDefined();
      expect(e.revealedAt!.chapterIndex!).toBeGreaterThanOrEqual(e.chapterIndex!);
      expect(e.revealedAt!.episodeIndex!).toBeGreaterThanOrEqual(e.episodeIndex!);
    }
  });
});

describe('Sherry and Camel', () => {
  it("Sherry's fake death only touches p_miyano_shiho: Haibara stays alive", () => {
    const st = snapshotStates(computeSnapshot(data, { chapterIndex: 900 }));
    expect(st.find((s) => s.persona_id === 'p_miyano_shiho')!.status).toBe('FAKE_DEAD');
    expect(st.find((s) => s.persona_id === 'p_haibara')!.status).not.toMatch(/DEAD/);
  });

  it('Camel is never shown dead in anime mode (fake death and reveal both in ep1079); alive after File 1066', () => {
    expect(nodeOf(sceneAt({ episodeIndex: 1079 }).nodes, 'p_andre_camel')!.dimmed).toBe(false);
    expect(nodeOf(sceneAt({ chapterIndex: 1065 }).nodes, 'p_andre_camel')!.dimmed).toBe(true);
    const c = nodeOf(sceneAt({ chapterIndex: 1066 }).nodes, 'p_andre_camel')!;
    expect(c.dimmed).toBe(false);
    expect(c.fakeDead).toBe(true);
  });
});

describe('codename before the person: Bourbon and Rum', () => {
  it('Bourbon from File 622 as a "波本 ?" silhouette; no face before Amuro appears in File 793', () => {
    expect(nodeOf(sceneAt({ chapterIndex: 621 }).nodes, 'p_furuya_bourbon')).toBeUndefined();
    const b = nodeOf(sceneAt({ chapterIndex: 622 }).nodes, 'p_furuya_bourbon')!;
    expect(b.silhouette).toBe(true);
    expect(b.avatar).toBeUndefined();
    expect(b.zone).toBe('black');
    expect(b.label).toBe('波本 ?');
    expect(nodeOf(sceneAt({ chapterIndex: 622 }).nodes, 'p_furuya_amuro')).toBeUndefined();
  });

  it('Bourbon stays a silhouette until his reveal (File 823 / ep704): no Amuro face at File 800 or ep700', () => {
    for (const pt of [{ chapterIndex: 800 }, { chapterIndex: 822 }, { episodeIndex: 700 }]) {
      const b = nodeOf(sceneAt(pt).nodes, 'p_furuya_bourbon')!;
      expect(b.id, JSON.stringify(pt)).toBe('p_furuya_bourbon');
      expect(b.silhouette).toBe(true);
      expect(b.avatar).toBeUndefined();
      expect(b.label).toBe('波本 ?');
    }
    const merged = nodeOf(sceneAt({ chapterIndex: 823 }).nodes, 'p_furuya_bourbon')!;
    expect(merged.id).toBe('e_furuya');
    expect(merged.silhouette).toBe(false);
    expect(merged.avatar).toBeDefined();
  });

  it('Rum from File 898 as a "朗姆 ?" silhouette, merged with Wakita from File 1066', () => {
    expect(nodeOf(sceneAt({ chapterIndex: 897 }).nodes, 'p_rum')).toBeUndefined();
    const r = nodeOf(sceneAt({ chapterIndex: 898 }).nodes, 'p_rum')!;
    expect(r.silhouette).toBe(true);
    expect(r.label).toBe('朗姆 ?');
    expect(r.zone).toBe('black');
    expect(nodeOf(sceneAt({ chapterIndex: 1066 }).nodes, 'p_rum')!.id).toBe('e_kanenori_wakita');
  });
});

describe('Rumi Wakasa = Asaka', () => {
  it('p_asaka is hidden until File 1109, then merged into Rumi; the EXPOSED event merges with the reveal line', () => {
    expect(nodeOf(sceneAt({ chapterIndex: 1108 }).nodes, 'p_asaka')).toBeUndefined();
    const n = nodeOf(sceneAt({ chapterIndex: 1109 }).nodes, 'p_asaka')!;
    expect(n.id).toBe('e_rumi_wakasa');
    const feed = buildFeed(data, 'chapter', 1109, null);
    const line = feed.find((e) => e.id === 'evt-bo-s51-05')!;
    expect(line.title).toMatch(/^若狭留美就是浅香/);
    expect(line.revealedPersonaIds).toContain('p_asaka');
    expect(feed.some((e) => e.id.startsWith('reveal:e_rumi_wakasa'))).toBe(false);
  });
});

describe('not animated yet', () => {
  it('chapter-only events past the last mapping are hidden in anime mode, shown in manga mode', () => {
    const late = data.characterEvents.filter((e) => e.episodeIndex === undefined && (e.chapterIndex ?? 0) >= 1144);
    expect(late.length).toBeGreaterThan(0);
    for (const e of late) {
      expect(e.onlyIn).toBeUndefined();
      expect(eventIndexForMode(e, 'episode', data.episodeChapterMappings)).toBeUndefined();
      expect(eventIndexForMode(e, 'chapter', data.episodeChapterMappings)).toBe(e.chapterIndex);
    }
    const ids = new Set(late.map((e) => e.id));
    expect(buildFeed(data, 'episode', data.metadata.totalEpisodes, null).some((e) => ids.has(e.id))).toBe(false);
    expect(buildFeed(data, 'chapter', data.metadata.totalChapters, null).filter((e) => ids.has(e.id)).length).toBe(ids.size);
  });
});

describe('story arc levels', () => {
  it('13 level-1 arcs label the timeline; 11 level-2 sub-arcs only show inside their range', () => {
    expect(data.storyArcs.filter((a) => (a.level ?? 1) === 1).length).toBe(13);
    expect(data.storyArcs.filter((a) => a.level === 2).length).toBe(11);
    expect(arcAt(data.storyArcs, 'episode', 702)!.level ?? 1).toBe(1);
    expect(subArcAt(data.storyArcs, 'episode', 702)!.name).toBe('神秘列车篇');
    expect(subArcAt(data.storyArcs, 'episode', 710)).toBeUndefined();
    expect(data.storyArcs.some((a) => a.name === '疤痕赤井篇')).toBe(true);
  });

  it('arcs that are not animated (混沌篇) or not in the main manga (警察学校篇) do not exist in that mode', () => {
    const ep = arcsOf(data.storyArcs, 'episode', 1).map((a) => a.id);
    const ch = arcsOf(data.storyArcs, 'chapter', 1).map((a) => a.id);
    expect(ep).not.toContain('arc-013');
    expect(ch).toContain('arc-013');
    expect(ch).not.toContain('arc-011');
    expect(ep).toContain('arc-011');
  });
});

describe('Akemi Miyano: anime first appearance is episode 128', () => {
  it('not on the map at episode 100 in anime mode; there from episode 128; manga mode still from File 13', () => {
    expect(nodeOf(sceneAt({ episodeIndex: 100 }).nodes, 'p_akemi')).toBeUndefined();
    expect(nodeOf(sceneAt({ episodeIndex: 128 }).nodes, 'p_akemi')).toBeDefined();
    expect(nodeOf(sceneAt({ chapterIndex: 13 }).nodes, 'p_akemi')).toBeDefined();
    const e = data.entities.find((x) => x.entity_id === 'e_akemi')!;
    expect(e.first_appearance).toMatchObject({ manga_file: 13, anime_episode: 128 });
    expect(e.first_appearance!.note).toMatch(/407671/);
  });
});
