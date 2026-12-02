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
  ZONE_Y_BAND,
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
    expect(ZONE_ANCHOR.red).toBeLessThan(ZONE_ANCHOR.middle);
    expect(ZONE_ANCHOR.middle).toBe(0.5);
    expect(ZONE_ANCHOR.middle).toBeLessThan(ZONE_ANCHOR['black-edge']);
    expect(ZONE_ANCHOR['black-edge']).toBeLessThan(ZONE_ANCHOR.black);
  });

  it('zone bounds never overlap across the divider, so co-appearance cannot pull a node across', () => {
    const leftMax = ZONE_BOUNDS.red[1];
    const rightMin = Math.min(ZONE_BOUNDS.black[0], ZONE_BOUNDS['black-edge'][0], ZONE_BOUNDS.other[0]);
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

  it('OTHER personas (Sharon Vineyard) get their own neutral strip at the top of the black zone, never the mole band', () => {
    const vermouth = data.entities.find((e) => e.entity_id === 'e_vermouth') as Entity;
    const sharon = vermouth.personas.find((x) => x.persona_id === 'p_sharon_vineyard')!;
    expect(personaZone(vermouth, sharon)).toBe('other');
    expect(ZONE_BOUNDS.other[0]).toBeGreaterThan(ZONE_BOUNDS.middle[1]);
    expect(ZONE_Y_BAND.other![1]).toBeLessThanOrEqual(0.25);
    const sc = sceneAt({ episodeIndex: data.metadata.totalEpisodes });
    const sharonNode = sc.nodes.find((n) => n.id === 'p_sharon_vineyard')!;
    expect(sharonNode.zone).toBe('other');
    expect(sharonNode.masked).toBe(false);
    // links touching OTHER are never drawn as gold cross-faction links
    expect(sc.edges.filter((e) => e.source === 'p_sharon_vineyard' || e.target === 'p_sharon_vineyard').every((e) => !e.cross)).toBe(true);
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

describe('partial merging (two-step reveals)', () => {
  const furuya = (pt: TimePoint) => sceneAt(pt, { godEye: true }).nodes.filter((n) => n.entityId === 'e_furuya');

  it('Furuya at File 822 / 850 / 900: Amuro red + Bourbon black → 安室透 / 波本 in the band → 降谷零 joins', () => {
    const a = furuya({ chapterIndex: 822 });
    expect(a.map((n) => `${n.id}:${n.zone}`).sort()).toEqual(['p_furuya_amuro:red', 'p_furuya_bourbon:black']);
    const b = furuya({ chapterIndex: 850 });
    expect(b).toHaveLength(1);
    expect(b[0]).toMatchObject({ id: 'e_furuya', zone: 'middle', label: '安室透 / 波本' });
    expect(b[0].personaIds.sort()).toEqual(['p_furuya_amuro', 'p_furuya_bourbon']);
    const c = furuya({ chapterIndex: 900 });
    expect(c).toHaveLength(1);
    expect(c[0]).toMatchObject({ id: 'e_furuya', zone: 'middle', label: '降谷零' });
    expect(c[0].personaIds).toHaveLength(3);
  });

  it('the same three states in anime episodes (703 / 750 / 790)', () => {
    expect(furuya({ episodeIndex: 703 }).map((n) => n.id).sort()).toEqual(['p_furuya_amuro', 'p_furuya_bourbon']);
    expect(furuya({ episodeIndex: 750 })[0].label).toBe('安室透 / 波本');
    expect(furuya({ episodeIndex: 790 })[0].label).toBe('降谷零');
  });

  it('"降谷零" never appears anywhere in the scene before File 897 / ep 783', () => {
    for (const pt of [{ chapterIndex: 793 }, { chapterIndex: 896 }, { episodeIndex: 782 }]) {
      for (const godEye of [false, true]) {
        const sc = sceneAt(pt, { godEye, flipped: new Set(['e_furuya']) });
        expect(sc.nodes.some((n) => n.label.includes('降谷零'))).toBe(false);
        expect(sc.personaNode.has('p_furuya_psb')).toBe(false);
      }
    }
  });

  it('stance label of merged nodes comes only from revealed identities (Furuya File 850 vs 900)', () => {
    const at850 = furuya({ chapterIndex: 850 })[0];
    expect(at850.stance).toEqual({ label: '双面 · 立场未明', tone: 'GOLD' });
    expect(at850.zone).toBe('middle');
    expect(at850.faction).toBe('DUAL'); // gold ring
    const at900 = furuya({ chapterIndex: 900 })[0];
    expect(at900.stance).toEqual({ label: '正义阵营 · 公安', tone: 'RED' });
    // surface mode after a flip uses the same rule
    const flipped = sceneAt({ chapterIndex: 850 }, { flipped: new Set(['e_furuya']) }).nodes.find((n) => n.id === 'e_furuya')!;
    expect(flipped.stance?.label).toBe('双面 · 立场未明');
  });

  it('Akai between File 599 and 824 shows Justice: his FBI identity is already public', () => {
    const akai = sceneAt({ chapterIndex: 700 }, { godEye: true }).nodes.find((n) => n.id === 'e_akai')!;
    expect(akai.zone).toBe('middle');
    expect(akai.stance).toEqual({ label: '正义阵营 · FBI', tone: 'RED' });
    const kir = sceneAt({ chapterIndex: 700 }, { godEye: true }).nodes.find((n) => n.id === 'e_hondou')!;
    expect(kir.stance).toEqual({ label: '正义阵营 · CIA', tone: 'RED' });
  });

  it('Akai: FBI alone, then + Moroboshi Dai after File 599, then + Okiya after File 824', () => {
    const akai = (pt: TimePoint) => sceneAt(pt, { godEye: true }).nodes.filter((n) => n.entityId === 'e_akai');
    const a = akai({ chapterIndex: 598 });
    // Dai is hidden, Okiya is not on stage yet (File 622): the god-view node holds only the FBI persona
    expect(a.map((n) => n.id)).toEqual(['e_akai']);
    expect(a[0].personaIds).toEqual(['p_akai_fbi']);
    expect(a[0].zone).toBe('red');
    const b = akai({ chapterIndex: 700 });
    expect(b.map((n) => n.id).sort()).toEqual(['e_akai', 'p_akai_okiya']);
    expect(b.find((n) => n.id === 'e_akai')!.personaIds.sort()).toEqual(['p_akai_bo', 'p_akai_fbi']);
    expect(b.find((n) => n.id === 'e_akai')!.zone).toBe('middle');
    const c = akai({ chapterIndex: 824 });
    expect(c).toHaveLength(1);
    expect(c[0].personaIds).toHaveLength(3);
    expect(c[0].label).toBe('赤井秀一');
  });

  it('hiddenUntilRevealed personas are not drawn, and neither are their links', () => {
    const before = sceneAt({ chapterIndex: 598 });
    expect(before.personaNode.has('p_akai_bo')).toBe(false);
    expect(before.edges.some((e) => e.source === 'p_akai_bo' || e.target === 'p_akai_bo')).toBe(false);
    const kir = sceneAt({ episodeIndex: 450 }, { godEye: true });
    expect(kir.personaNode.has('p_hondou')).toBe(false);
    expect(kir.nodes.find((n) => n.id === 'p_kir')?.zone).toBe('black');
  });

  it('a persona with its own JOIN is not drawn before it (Okiya: ep 509 / File 622)', () => {
    expect(sceneAt({ episodeIndex: 508 }).personaNode.has('p_akai_okiya')).toBe(false);
    expect(sceneAt({ episodeIndex: 509 }).personaNode.has('p_akai_okiya')).toBe(true);
    expect(sceneAt({ chapterIndex: 621 }).personaNode.has('p_akai_okiya')).toBe(false);
  });
});

describe('scene: surface mode and the mole opening', () => {
  const latest = { episodeIndex: data.metadata.totalEpisodes };

  it('masks the four BLACK mole personas in the middle band and keeps their red personas red', () => {
    const sc = sceneAt(latest);
    const masked = sc.nodes.filter((n) => n.masked).map((n) => n.id).sort();
    expect(masked).toEqual(['p_akai_bo', 'p_furuya_bourbon', 'p_kir', 'p_miyano_shiho']);
    // masked labels are codenames only, never real names
    const label = (id: string) => sc.nodes.find((n) => n.id === id)!.label;
    expect(label('p_miyano_shiho')).toBe('雪莉');
    expect(label('p_kir')).toBe('基尔');
    expect(label('p_furuya_bourbon')).toBe('波本');
    expect(label('p_akai_bo')).toBe('黑麦威士忌');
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
      expect(sc.nodes.find((n) => n.id === 'p_furuya_amuro')?.zone).toBe('red');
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
