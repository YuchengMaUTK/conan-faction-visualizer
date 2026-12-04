import { describe, it, expect } from 'vitest';
import { computeSnapshot, getKeyEvents, statusFromEventType, eventIndexForMode } from '../engines/event-engine';
import { buildScene, snapshotStates } from '../engines/scene';
import { checkReferenceConsistency } from '../engines/data-store';
import type { DataSet, CharacterEvent } from '../types';

function makeData(events: CharacterEvent[]): DataSet {
  return {
    metadata: { version: '1.0.0', lastUpdated: '2026-01-01', totalEpisodes: 100, totalChapters: 100 },
    entities: [
      {
        entity_id: 'e_akai',
        true_name: { en: 'Shuichi Akai' },
        status: 'alive',
        base_appearances: 10,
        personas: [
          { persona_id: 'p_akai_fbi', name: { en: 'Shuichi Akai' }, faction: 'RED', avatar: '', is_default_display: true },
          { persona_id: 'p_akai_okiya', name: { en: 'Subaru Okiya' }, faction: 'RED', avatar: '', is_default_display: false },
        ],
      },
      {
        entity_id: 'e_gin',
        true_name: { en: 'Gin' },
        status: 'alive',
        base_appearances: 20,
        personas: [{ persona_id: 'p_gin', name: { en: 'Gin' }, faction: 'BLACK', avatar: '', is_default_display: true }],
      },
    ],
    characterEvents: events,
    links: [],
    relationshipEvents: [],
    episodeChapterMappings: [],
    storyArcs: [],
  };
}

const statusOf = (data: DataSet, ep: number, entity: string) => {
  const s = computeSnapshot(data, { episodeIndex: ep });
  return [...s.redFaction, ...s.blackFaction].find((c) => c.entity_id === entity)?.status;
};

describe('event-engine — PLOT and FAKE_DEATH', () => {
  it('statusFromEventType maps the new types', () => {
    expect(statusFromEventType('PLOT')).toBeNull();
    expect(statusFromEventType('FAKE_DEATH')).toBe('FAKE_DEAD');
    expect(statusFromEventType('DEATH')).toBe('DEAD');
  });

  it('PLOT does not change the current status', () => {
    const data = makeData([
      { id: 'a', entity_id: 'e_gin', type: 'JOIN', episodeIndex: 1, description: '' },
      { id: 'b', entity_id: 'e_gin', type: 'EXPOSED', episodeIndex: 5, description: '' },
      { id: 'c', entity_id: 'e_gin', type: 'PLOT', episodeIndex: 8, description: '' },
    ]);
    expect(statusOf(data, 8, 'e_gin')).toBe('EXPOSED');
  });

  it('a PLOT event alone does not make a character appear', () => {
    const data = makeData([
      { id: 'a', entity_id: 'e_gin', type: 'PLOT', episodeIndex: 1, description: '' },
      { id: 'b', entity_id: 'e_gin', type: 'JOIN', episodeIndex: 3, description: '' },
    ]);
    expect(statusOf(data, 2, 'e_gin')).toBeUndefined();
    expect(statusOf(data, 3, 'e_gin')).toBe('ACTIVE');
  });

  it('PLOT events are still timeline key events and mark hasCurrentEvent', () => {
    const data = makeData([
      { id: 'a', entity_id: 'e_gin', type: 'JOIN', episodeIndex: 1, description: 'join' },
      { id: 'b', entity_id: 'e_gin', type: 'PLOT', episodeIndex: 4, description: 'plot' },
    ]);
    expect(getKeyEvents(data).map((k) => k.description)).toContain('plot');
    const gin = computeSnapshot(data, { episodeIndex: 4 }).blackFaction[0];
    expect(gin.hasCurrentEvent).toBe(true);
    expect(gin.status).toBe('ACTIVE');
  });

  it('FAKE_DEATH yields FAKE_DEAD; a JOIN with a persona_id only brings back that persona', () => {
    const data = makeData([
      { id: 'a', entity_id: 'e_akai', type: 'JOIN', episodeIndex: 1, description: '' },
      { id: 'b', entity_id: 'e_akai', type: 'FAKE_DEATH', episodeIndex: 10, description: '' },
      { id: 'c', entity_id: 'e_akai', persona_id: 'p_akai_okiya', type: 'JOIN', episodeIndex: 20, description: '' },
    ]);
    const persona = (ep: number, id: string) => snapshotStates(computeSnapshot(data, { episodeIndex: ep })).find((c) => c.persona_id === id)?.status;
    expect(statusOf(data, 10, 'e_akai')).toBe('FAKE_DEAD');
    expect(persona(19, 'p_akai_okiya')).toBeUndefined();
    expect(persona(20, 'p_akai_okiya')).toBe('ACTIVE');
    expect(persona(20, 'p_akai_fbi')).toBe('FAKE_DEAD');
  });

  it('FAKE_DEATH is a death until its revealedAt, alive after', () => {
    const data = makeData([
      { id: 'a', entity_id: 'e_akai', type: 'JOIN', episodeIndex: 1, description: '' },
      { id: 'b', entity_id: 'e_akai', persona_id: 'p_akai_fbi', type: 'FAKE_DEATH', episodeIndex: 10, revealedAt: { episodeIndex: 30 }, description: '' },
    ]);
    const fbi = (ep: number) => sceneAt(data, ep).nodes.find((n) => n.personaIds.includes('p_akai_fbi'))!;
    expect(statusOf(data, 29, 'e_akai')).toBe('DEAD');
    expect(fbi(29).dimmed).toBe(true);
    expect(fbi(29).fakeDead).toBe(false);
    expect(fbi(30).dimmed).toBe(false);
    expect(fbi(30).fakeDead).toBe(true);
  });

  it('DEATH with a persona_id only kills that persona; the other one stays alive', () => {
    const data = makeData([
      { id: 'a', entity_id: 'e_akai', persona_id: 'p_akai_fbi', type: 'JOIN', episodeIndex: 1, description: '' },
      { id: 'b', entity_id: 'e_akai', persona_id: 'p_akai_okiya', type: 'DEATH', episodeIndex: 5, description: '' },
    ]);
    const st = snapshotStates(computeSnapshot(data, { episodeIndex: 6 }));
    expect(st.find((c) => c.persona_id === 'p_akai_okiya')?.status).toBe('DEAD');
    // an identity without a JOIN of its own appears with the entity's first JOIN
    expect(st.find((c) => c.persona_id === 'p_akai_fbi')?.status).toBe('ACTIVE');
  });

  it('anime mode: an event with only a chapterIndex beyond the last mapping is hidden (not animated yet)', () => {
    const mappings = [{ episodeIndex: 1, chapterIndex: 1, publicationDate: '1996-01' }, { episodeIndex: 1077, chapterIndex: 1061, publicationDate: '2023-04' }];
    expect(eventIndexForMode({ chapterIndex: 1150 }, 'episode', mappings)).toBeUndefined();
    expect(eventIndexForMode({ chapterIndex: 1150 }, 'chapter', mappings)).toBe(1150);
    expect(eventIndexForMode({ chapterIndex: 1000 }, 'episode', mappings)).toBeDefined();
    expect(eventIndexForMode({ chapterIndex: 1150, episodeIndex: 1210 }, 'episode', mappings)).toBe(1210);
  });

  const sceneAt = (data: DataSet, ep: number) =>
    buildScene(data, snapshotStates(computeSnapshot(data, { episodeIndex: ep })), [], { episodeIndex: ep }, { factionFilters: {} });

  it('FAKE_DEAD is drawn alive (not dimmed) with the fake-death badge flag', () => {
    const data = makeData([
      { id: 'a', entity_id: 'e_akai', type: 'JOIN', episodeIndex: 1, description: '' },
      { id: 'b', entity_id: 'e_akai', type: 'FAKE_DEATH', episodeIndex: 10, description: '' },
      { id: 'c', entity_id: 'e_gin', type: 'JOIN', episodeIndex: 1, description: '' },
    ]);
    const before = sceneAt(data, 9).nodes.find((n) => n.entityId === 'e_akai')!;
    expect(before.fakeDead).toBe(false);
    const akai = sceneAt(data, 10).nodes.find((n) => n.entityId === 'e_akai')!;
    expect(akai.dimmed).toBe(false);
    expect(akai.fakeDead).toBe(true);
    expect(sceneAt(data, 10).nodes.find((n) => n.entityId === 'e_gin')!.fakeDead).toBe(false);
  });

  it('DEATH is drawn dimmed and never gets the fake-death badge', () => {
    const data = makeData([
      { id: 'a', entity_id: 'e_gin', type: 'JOIN', episodeIndex: 1, description: '' },
      { id: 'b', entity_id: 'e_gin', type: 'DEATH', episodeIndex: 2, description: '' },
    ]);
    const gin = sceneAt(data, 2).nodes.find((n) => n.entityId === 'e_gin')!;
    expect(gin.dimmed).toBe(true);
    expect(gin.fakeDead).toBe(false);
  });
});

describe('data-store — CharacterEvent.persona_id', () => {
  it('keeps a persona_id that belongs to the entity and drops a foreign one', () => {
    const data = makeData([
      { id: 'a', entity_id: 'e_akai', persona_id: 'p_akai_okiya', type: 'JOIN', episodeIndex: 1, description: '' },
      { id: 'b', entity_id: 'e_akai', persona_id: 'p_gin', type: 'PLOT', episodeIndex: 2, description: '' },
      { id: 'c', entity_id: 'e_gin', type: 'JOIN', episodeIndex: 1, description: '' },
    ]);
    const { cleaned, warnings } = checkReferenceConsistency(data);
    expect(cleaned.characterEvents.find((e) => e.id === 'a')?.persona_id).toBe('p_akai_okiya');
    expect(cleaned.characterEvents.find((e) => e.id === 'b')?.persona_id).toBeUndefined();
    expect(cleaned.characterEvents.find((e) => e.id === 'c')?.persona_id).toBeUndefined();
    expect(warnings.some((w) => w.path === 'characterEvents[b].persona_id')).toBe(true);
  });
});

describe('event-engine — anime/manga order differs (mode-specific indices)', () => {
  // Real mappings where the anime aired cases out of manga order
  const mappings = [
    { episodeIndex: 1, chapterIndex: 1, publicationDate: '1994-01' },
    { episodeIndex: 128, chapterIndex: 13, publicationDate: '1994-04' },
    { episodeIndex: 118, chapterIndex: 185, publicationDate: '1998-08' },
    { episodeIndex: 129, chapterIndex: 176, publicationDate: '1998-06' },
  ];
  const withMappings = (events: CharacterEvent[]) => ({ ...makeData(events), episodeChapterMappings: mappings });
  const chapterStatus = (data: DataSet, ch: number, entity: string) => {
    const s = computeSnapshot(data, { chapterIndex: ch });
    return [...s.redFaction, ...s.blackFaction].find((c) => c.entity_id === entity)?.status;
  };

  it('ep128/ch13: uses the event chapter in chapter mode and the event episode in episode mode', () => {
    const data = withMappings([
      { id: 'a', entity_id: 'e_gin', type: 'JOIN', episodeIndex: 1, chapterIndex: 1, description: '' },
      { id: 'b', entity_id: 'e_gin', type: 'DEATH', episodeIndex: 128, chapterIndex: 16, description: '' },
    ]);
    // manga: already happened by chapter 20, even though episode 128 is "late"
    expect(chapterStatus(data, 20, 'e_gin')).toBe('DEAD');
    expect(chapterStatus(data, 15, 'e_gin')).toBe('ACTIVE');
    // anime: not yet at episode 100
    expect(statusOf(data, 100, 'e_gin')).toBe('ACTIVE');
    expect(statusOf(data, 128, 'e_gin')).toBe('DEAD');
  });

  it('ep118/ch185: an event late in the manga but early in the anime', () => {
    const data = withMappings([
      { id: 'a', entity_id: 'e_gin', type: 'JOIN', episodeIndex: 118, chapterIndex: 187, description: '' },
    ]);
    expect(statusOf(data, 118, 'e_gin')).toBe('ACTIVE');
    expect(statusOf(data, 117, 'e_gin')).toBeUndefined();
    // chapter 180 is after episode 118's nearest chapter (if we wrongly converted) but before ch187
    expect(chapterStatus(data, 180, 'e_gin')).toBeUndefined();
    expect(chapterStatus(data, 187, 'e_gin')).toBe('ACTIVE');
  });

  it('falls back to the mapping only when the event lacks that mode', () => {
    const data = withMappings([
      { id: 'a', entity_id: 'e_gin', type: 'JOIN', episodeIndex: 128, description: '' }, // no chapter → ep128 ≈ ch13
    ]);
    expect(chapterStatus(data, 12, 'e_gin')).toBeUndefined();
    expect(chapterStatus(data, 13, 'e_gin')).toBe('ACTIVE');
  });
});

describe('event-engine — onlyIn (adaptation-specific events)', () => {
  const mappings = [
    { episodeIndex: 1, chapterIndex: 1, publicationDate: '1994-01' },
    { episodeIndex: 5, chapterIndex: 33, publicationDate: '1994-09' },
  ];
  const data = {
    ...makeData([
      { id: 'a', entity_id: 'e_gin', type: 'JOIN', episodeIndex: 1, chapterIndex: 1, description: '' },
      // manga-only: anime ep5 replaced Gin and Vodka with lookalikes
      { id: 'b', entity_id: 'e_gin', type: 'PLOT', chapterIndex: 33, onlyIn: 'manga', description: 'train' },
    ]),
    episodeChapterMappings: mappings,
  };
  const ginAt = (tp: { episodeIndex?: number; chapterIndex?: number }) =>
    computeSnapshot(data, tp).blackFaction.find((c) => c.entity_id === 'e_gin');

  it('shows a manga-only event in chapter mode', () => {
    expect(ginAt({ chapterIndex: 33 })?.currentEvent?.id).toBe('b');
  });

  it('never maps a manga-only event back into episode mode (ch33 would map to ep5)', () => {
    expect(eventIndexForMode({ chapterIndex: 33, onlyIn: 'manga' }, 'episode', mappings)).toBeUndefined();
    expect(eventIndexForMode({ chapterIndex: 33 }, 'episode', mappings)).toBe(5);
    expect(ginAt({ episodeIndex: 5 })?.hasCurrentEvent).toBe(false);
    expect(ginAt({ episodeIndex: 5 })?.status).toBe('ACTIVE');
  });

  it('getKeyEvents keeps onlyIn so the slider can hide the marker in anime mode', () => {
    const k = getKeyEvents(data).find((x) => x.description === 'train');
    expect(k?.onlyIn).toBe('manga');
    expect(k?.timePoint).toEqual({ chapterIndex: 33 });
  });
});
