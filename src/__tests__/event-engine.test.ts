import { describe, it, expect } from 'vitest';
import { computeSnapshot, getKeyEvents, statusFromEventType } from '../engines/event-engine';
import { buildGraphData } from '../engines/graph-adapter';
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
  return [...s.redFaction, ...s.blackFaction, ...s.otherFaction].find((c) => c.entity_id === entity)?.status;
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

  it('FAKE_DEATH yields FAKE_DEAD; a later JOIN brings the character back', () => {
    const data = makeData([
      { id: 'a', entity_id: 'e_akai', type: 'JOIN', episodeIndex: 1, description: '' },
      { id: 'b', entity_id: 'e_akai', type: 'FAKE_DEATH', episodeIndex: 10, description: '' },
      { id: 'c', entity_id: 'e_akai', persona_id: 'p_akai_okiya', type: 'JOIN', episodeIndex: 20, description: '' },
    ]);
    expect(statusOf(data, 10, 'e_akai')).toBe('FAKE_DEAD');
    expect(statusOf(data, 20, 'e_akai')).toBe('ACTIVE');
  });

  it('FAKE_DEAD is hidden in Surface Mode and shown in God Eye Mode', () => {
    const data = makeData([
      { id: 'a', entity_id: 'e_akai', type: 'JOIN', episodeIndex: 1, description: '' },
      { id: 'b', entity_id: 'e_akai', type: 'FAKE_DEATH', episodeIndex: 10, description: '' },
      { id: 'c', entity_id: 'e_gin', type: 'JOIN', episodeIndex: 1, description: '' },
    ]);
    const snap = computeSnapshot(data, { episodeIndex: 10 });
    const surface = buildGraphData(snap, [], data.entities, false, {});
    const godEye = buildGraphData(snap, [], data.entities, true, {});
    expect(surface.nodes.map((n) => n.entity_id)).not.toContain('e_akai');
    expect(godEye.nodes.map((n) => n.entity_id)).toContain('e_akai');
  });

  it('DEATH stays hidden in both modes', () => {
    const data = makeData([
      { id: 'a', entity_id: 'e_gin', type: 'JOIN', episodeIndex: 1, description: '' },
      { id: 'b', entity_id: 'e_gin', type: 'DEATH', episodeIndex: 2, description: '' },
    ]);
    const snap = computeSnapshot(data, { episodeIndex: 2 });
    expect(buildGraphData(snap, [], data.entities, false, {}).nodes).toHaveLength(0);
    expect(buildGraphData(snap, [], data.entities, true, {}).nodes).toHaveLength(0);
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
