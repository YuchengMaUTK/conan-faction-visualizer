import { describe, it, expect } from 'vitest';
import rawData from '../../public/conan-data.json';
import type { DataSet, Entity, Persona, TimePoint } from '../types';
import { computeSnapshot } from '../engines/event-engine';
import {
  buildScene,
  classifyZone,
  isCrossFaction,
  mainLineEntityIds,
  personaZone,
  snapshotStates,
  ZONE_ANCHOR,
  ZONE_BOUNDS,
  type SceneOptions,
} from '../engines/scene';
import { filterLinksBySpoiler } from '../engines/spoiler';

const data = rawData as unknown as DataSet;

const p = (id: string, faction: Persona['faction'], extra: Partial<Persona> = {}): Persona => ({
  persona_id: id, name: { en: id, zh: id }, faction, avatar: '', is_default_display: false, ...extra,
});

const opts = (o: Partial<SceneOptions> = {}): SceneOptions => ({
  godEye: false, flipped: new Set(), showSupporting: false, factionFilters: {}, ...o,
});

function sceneAt(point: TimePoint, o: Partial<SceneOptions> = {}) {
  const s = computeSnapshot(data, point);
  const links = filterLinksBySpoiler(data.links, point, null, data.episodeChapterMappings);
  return buildScene(data, snapshotStates(s), links, point, opts(o));
}

describe('faction anchoring', () => {
  it('anchors Justice left, the mole band in the middle and the Black Org right', () => {
    expect(ZONE_ANCHOR.red).toBeLessThan(ZONE_ANCHOR.other);
    expect(ZONE_ANCHOR.other).toBeLessThan(ZONE_ANCHOR.middle);
    expect(ZONE_ANCHOR.middle).toBe(0.5);
    expect(ZONE_ANCHOR.middle).toBeLessThan(ZONE_ANCHOR['black-edge']);
    expect(ZONE_ANCHOR['black-edge']).toBeLessThan(ZONE_ANCHOR.black);
  });

  it('zone bounds never overlap across the divider, so co-appearance cannot pull a node across', () => {
    const leftMax = Math.max(ZONE_BOUNDS.red[1], ZONE_BOUNDS.other[1]);
    const rightMin = Math.min(ZONE_BOUNDS.black[0], ZONE_BOUNDS['black-edge'][0]);
    expect(leftMax).toBeLessThan(ZONE_BOUNDS.middle[0]);
    expect(ZONE_BOUNDS.middle[1]).toBeLessThan(rightMin);
    for (const [zone, [lo, hi]] of Object.entries(ZONE_BOUNDS)) {
      const a = ZONE_ANCHOR[zone as keyof typeof ZONE_ANCHOR];
      expect(a).toBeGreaterThanOrEqual(lo);
      expect(a).toBeLessThanOrEqual(hi);
    }
  });
});

describe('middle-band classification', () => {
  it('RED+BLACK personas → middle; BLACK+OTHER → black side next to the divider', () => {
    expect(classifyZone([p('a', 'RED'), p('b', 'BLACK')])).toBe('middle');
    expect(classifyZone([p('a', 'RED'), p('b', 'RED'), p('c', 'BLACK')])).toBe('middle');
    expect(classifyZone([p('a', 'BLACK'), p('b', 'OTHER')])).toBe('black-edge');
    expect(classifyZone([p('a', 'BLACK')])).toBe('black');
    expect(classifyZone([p('a', 'RED')])).toBe('red');
    expect(classifyZone([p('a', 'OTHER')])).toBe('other');
  });

  it('puts exactly Akai, Furuya, Miyano Shiho and Hondou Hidemi in the middle band, Vermouth on the black edge', () => {
    const cross = data.entities.filter((e) => isCrossFaction(e.personas)).map((e) => e.entity_id).sort();
    expect(cross).toEqual(['e_akai', 'e_furuya', 'e_hondou', 'e_miyano_shiho']);
    const vermouth = data.entities.find((e) => e.entity_id === 'e_vermouth')!;
    expect(classifyZone(vermouth.personas)).toBe('black-edge');
  });

  it('an OTHER persona of an org member stays by the org (Sharon Vineyard)', () => {
    const vermouth = data.entities.find((e) => e.entity_id === 'e_vermouth') as Entity;
    const sharon = vermouth.personas.find((x) => x.persona_id === 'p_sharon_vineyard')!;
    expect(personaZone(vermouth, sharon)).toBe('black-edge');
  });

  it('main line: BLACK personas, cross-faction, FBI/CIA/PSB and anyone in a link (~40-50 people)', () => {
    const main = mainLineEntityIds(data);
    expect(main.size).toBeGreaterThanOrEqual(35);
    expect(main.size).toBeLessThanOrEqual(55);
    for (const id of ['e_akai', 'e_furuya', 'e_gin', 'e_vermouth', 'e_jodie', 'e_shinichi']) {
      if (data.entities.some((e) => e.entity_id === id)) expect(main.has(id)).toBe(true);
    }
  });
});

describe('scene: surface mode and the mole opening', () => {
  const latest = { episodeIndex: data.metadata.totalEpisodes };

  it('masks the four BLACK mole personas in the middle band and keeps their red personas red', () => {
    const sc = sceneAt(latest);
    const masked = sc.nodes.filter((n) => n.masked).map((n) => n.id).sort();
    expect(masked).toEqual(['p_akai_bo', 'p_furuya_bourbon', 'p_kir', 'p_miyano_shiho']);
    for (const n of sc.nodes.filter((x) => x.masked)) expect(n.zone).toBe('middle');
    expect(sc.nodes.find((n) => n.id === 'p_furuya_amuro')?.zone).toBe('red');
    expect(sc.nodes.find((n) => n.id === 'p_haibara')?.zone).toBe('red');
    expect(sc.maskedEntityIds.sort()).toEqual(['e_akai', 'e_furuya', 'e_hondou', 'e_miyano_shiho']);
  });

  it('does not redirect links onto the masked node', () => {
    const sc = sceneAt(latest);
    const amuroLinks = data.links.filter((l) => l.source_persona_id === 'p_furuya_amuro' || l.target_persona_id === 'p_furuya_amuro');
    const nodeEdges = sc.edges.filter((e) => e.source === 'p_furuya_amuro' || e.target === 'p_furuya_amuro');
    expect(nodeEdges.length).toBe(amuroLinks.length);
    expect(sc.edges.some((e) => e.source === 'p_furuya_bourbon' && amuroLinks.some((l) => l.target_persona_id === e.target))).toBe(false);
  });

  it('flipping merges the revealed personas into one gold node in the middle band', () => {
    const sc = sceneAt(latest, { flipped: new Set(['e_furuya']) });
    const node = sc.nodes.find((n) => n.id === 'e_furuya')!;
    expect(node.kind).toBe('entity');
    expect(node.zone).toBe('middle');
    expect(node.faction).toBe('DUAL');
    expect(node.personaIds.sort()).toEqual(['p_furuya_amuro', 'p_furuya_bourbon', 'p_furuya_psb']);
    expect(sc.nodes.some((n) => n.id === 'p_furuya_amuro' || n.id === 'p_furuya_bourbon')).toBe(false);
    expect(sc.maskedEntityIds).not.toContain('e_furuya');
  });

  it('before Bourbon is revealed (ep 700) he is an ordinary org member: not masked, not merged', () => {
    for (const godEye of [false, true]) {
      const sc = sceneAt({ episodeIndex: 700 }, { godEye });
      const bourbon = sc.nodes.find((n) => n.id === 'p_furuya_bourbon')!;
      expect(bourbon.masked).toBe(false);
      expect(bourbon.zone).toBe('black');
      expect(bourbon.kind).toBe('persona');
    }
  });

  it('the Boss is a "BOSS ?" silhouette before ep 942, Renya Karasuma after', () => {
    const before = sceneAt({ episodeIndex: 941 }, { godEye: true }).nodes.find((n) => n.entityId === 'e_renya_karasuma')!;
    expect(before.silhouette).toBe(true);
    expect(before.label).toBe('BOSS ?');
    expect(before.avatar).toBeUndefined();
    const after = sceneAt({ episodeIndex: 942 }, { godEye: true }).nodes.find((n) => n.entityId === 'e_renya_karasuma')!;
    expect(after.silhouette).toBe(false);
    expect(after.label).toBe('乌丸莲耶');
  });

  it('god view: every revealed cross-faction entity is one node in the middle band, Vermouth on the black edge', () => {
    const sc = sceneAt(latest, { godEye: true });
    const middle = sc.nodes.filter((n) => n.zone === 'middle').map((n) => n.id).sort();
    expect(middle).toEqual(['e_akai', 'e_furuya', 'e_hondou', 'e_miyano_shiho']);
    expect(sc.nodes.find((n) => n.id === 'e_vermouth')?.zone).toBe('black-edge');
    expect(sc.nodes.every((n) => !n.masked)).toBe(true);
  });

  it('cross-faction links are flagged', () => {
    const sc = sceneAt(latest, { godEye: true });
    const gin = sc.edges.find((e) => (e.source === 'e_gin' && e.target === 'e_vermouth') || (e.target === 'e_gin' && e.source === 'e_vermouth'));
    if (gin) expect(gin.cross).toBe(false);
    expect(sc.edges.some((e) => e.cross)).toBe(true);
  });

  it('shows supporting characters only when asked', () => {
    const a = sceneAt(latest).nodes.length;
    const b = sceneAt(latest, { showSupporting: true }).nodes.length;
    expect(b).toBeGreaterThan(a);
  });

  it('FAKE_DEATH: dimmed (dead) in surface mode, alive in god view; DEATH dimmed in both', () => {
    const mini: DataSet = {
      ...data,
      entities: [
        { entity_id: 'e_x', true_name: { en: 'X' }, status: 'alive', base_appearances: 5, personas: [p('p_x', 'BLACK', { is_default_display: true })] },
        { entity_id: 'e_y', true_name: { en: 'Y' }, status: 'dead', base_appearances: 5, personas: [p('p_y', 'BLACK', { is_default_display: true })] },
      ],
      links: [],
      characterEvents: [
        { id: 'a', entity_id: 'e_x', type: 'JOIN', episodeIndex: 1, description: '' },
        { id: 'b', entity_id: 'e_x', type: 'FAKE_DEATH', episodeIndex: 5, description: '' },
        { id: 'c', entity_id: 'e_y', type: 'JOIN', episodeIndex: 1, description: '' },
        { id: 'd', entity_id: 'e_y', type: 'DEATH', episodeIndex: 5, description: '' },
      ],
    };
    const pt = { episodeIndex: 6 };
    const states = snapshotStates(computeSnapshot(mini, pt));
    const surf = buildScene(mini, states, [], pt, opts());
    const god = buildScene(mini, states, [], pt, opts({ godEye: true }));
    expect(surf.nodes.find((n) => n.entityId === 'e_x')?.dimmed).toBe(true);
    expect(god.nodes.find((n) => n.entityId === 'e_x')?.dimmed).toBe(false);
    expect(surf.nodes.find((n) => n.entityId === 'e_y')?.dimmed).toBe(true);
    expect(god.nodes.find((n) => n.entityId === 'e_y')?.dimmed).toBe(true);
  });
});
