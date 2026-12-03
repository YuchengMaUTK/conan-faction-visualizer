import { describe, it, expect } from 'vitest';
import rawData from '../../public/conan-data.json';
import type { DataSet, Entity, Persona, TimePoint } from '../types';
import { computeSnapshot } from '../engines/event-engine';
import {
  buildScene,
  classifyZone,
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
  factionFilters: {}, ...o,
});

function sceneAt(point: TimePoint, o: Partial<SceneOptions> = {}) {
  const s = computeSnapshot(data, point);
  const links = filterLinksBySpoiler(data.links, point, null, data.episodeChapterMappings);
  return buildScene(data, snapshotStates(s), links, point, opts(o));
}

describe('faction anchoring', () => {
  it('anchors Justice left, the mole band in the middle and the Black Org right', () => {
    expect(ZONE_ANCHOR.red).toBeLessThan(ZONE_ANCHOR.middle);
    expect(ZONE_BOUNDS.middle[0]).toBeGreaterThan(ZONE_BOUNDS.red[1]);
    expect(ZONE_ANCHOR.middle).toBeLessThan(ZONE_ANCHOR['black-edge']);
    expect(ZONE_ANCHOR['black-edge']).toBeLessThan(ZONE_ANCHOR.black);
  });

  it('zone bounds never overlap across the divider, so co-appearance cannot pull a node across', () => {
    const leftMax = ZONE_BOUNDS.red[1];
    // OTHER is separated vertically (its own band above the others, see layout.test.ts)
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
  it('RED+BLACK personas → middle; a cover identity gives way to the real one; researchers → black edge', () => {
    expect(classifyZone([p('a', 'RED'), p('b', 'BLACK')])).toBe('middle');
    expect(classifyZone([p('a', 'RED'), p('b', 'RED'), p('c', 'BLACK')])).toBe('middle');
    expect(classifyZone([p('a', 'RED', { cover: true }), p('b', 'BLACK')])).toBe('black');
    expect(classifyZone([p('a', 'RED', { cover: true })])).toBe('red');
    expect(classifyZone([p('a', 'BLACK', { sub_faction: 'BO_RESEARCHER' })])).toBe('black-edge');
    expect(classifyZone([p('a', 'BLACK')])).toBe('black');
    expect(classifyZone([p('a', 'RED')])).toBe('red');
  });

  it('puts exactly Akai, Furuya, Morofushi Hiromitsu, Miyano Shiho and Hondou Hidemi in the middle band; Wakita/Rum and Vermouth in the black zone', () => {
    const cross = data.entities.filter((e) => classifyZone(e.personas) === 'middle').map((e) => e.entity_id).sort();
    expect(cross).toEqual(['e_akai', 'e_furuya', 'e_hiromitsu_morofushi', 'e_hondou', 'e_miyano_shiho']);
    // Wakita (RED cover identity) + Rum (BLACK): the real identity decides, never the mole band
    expect(classifyZone(data.entities.find((e) => e.entity_id === 'e_kanenori_wakita')!.personas)).toBe('black');
    expect(classifyZone(data.entities.find((e) => e.entity_id === 'e_vermouth')!.personas)).toBe('black');
  });

  it('there is no neutral faction: every persona is RED or BLACK, BO_RESEARCHER only with BLACK', () => {
    for (const e of data.entities)
      for (const q of e.personas) {
        expect(['RED', 'BLACK'], q.persona_id).toContain(q.faction);
        if (q.sub_faction === 'BO_RESEARCHER') expect(q.faction, q.persona_id).toBe('BLACK');
      }
    const vermouth = data.entities.find((e) => e.entity_id === 'e_vermouth') as Entity;
    const sharon = vermouth.personas.find((x) => x.persona_id === 'p_sharon_vineyard')!;
    expect(personaZone(vermouth, sharon)).toBe('black');
    const sc = sceneAt({ episodeIndex: data.metadata.totalEpisodes });
    // Sharon is a revealed identity of Vermouth, so she merges into Vermouth's node in the black zone
    expect(sc.personaNode.get('p_sharon_vineyard')).toBe('e_vermouth');
    for (const id of ['e_toichi_kuroba', 'e_kaito_kuroba', 'e_chikage_kuroba', 'e_amanda_hughes']) expect(sc.nodes.find((n) => n.id === id)?.zone, id).toBe('red');
    for (const id of ['e_atsushi_miyano', 'e_elena_miyano']) {
      const n = sc.nodes.find((x) => x.id === id)!;
      expect(n.zone, id).toBe('black-edge');
      expect(n.stance?.label, id).toBe('组织研究员');
    }
  });

  it('main characters: quick groups, BLACK personas, cross-faction, FBI/CIA/PSB and anyone with 2+ relations', () => {
    const main = mainLineEntityIds(data);
    expect(main.size).toBeGreaterThanOrEqual(80);
    expect(main.size).toBeLessThan(data.entities.length);
    for (const id of ['e_akai', 'e_furuya', 'e_gin', 'e_vermouth', 'e_jodie', 'e_shinichi']) {
      if (data.entities.some((e) => e.entity_id === id)) expect(main.has(id)).toBe(true);
    }
  });
});

describe('partial merging (two-step reveals)', () => {
  const furuya = (pt: TimePoint) => sceneAt(pt).nodes.filter((n) => n.entityId === 'e_furuya');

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
      const sc = sceneAt(pt);
      expect(sc.nodes.some((n) => n.label.includes('降谷零'))).toBe(false);
      expect(sc.personaNode.has('p_furuya_psb')).toBe(false);
    }
  });

  it('stance label of merged nodes comes only from revealed identities (Furuya File 850 vs 900)', () => {
    const at850 = furuya({ chapterIndex: 850 })[0];
    expect(at850.stance).toEqual({ label: '双面 · 立场未明', tone: 'GOLD' });
    expect(at850.zone).toBe('middle');
    expect(at850.faction).toBe('DUAL'); // gold ring
    const at900 = furuya({ chapterIndex: 900 })[0];
    expect(at900.stance).toEqual({ label: '正义阵营 · 公安', tone: 'RED' });
  });

  it('Akai between File 599 and 824 shows Justice: his FBI identity is already public', () => {
    const akai = sceneAt({ chapterIndex: 700 }).nodes.find((n) => n.id === 'e_akai')!;
    expect(akai.zone).toBe('middle');
    expect(akai.stance).toEqual({ label: '正义阵营 · FBI', tone: 'RED' });
    const kir = sceneAt({ chapterIndex: 700 }).nodes.find((n) => n.id === 'e_hondou')!;
    expect(kir.stance).toEqual({ label: '正义阵营 · CIA', tone: 'RED' });
  });

  it('Akai: FBI alone, then + Moroboshi Dai after File 599, then + Okiya after File 824', () => {
    const akai = (pt: TimePoint) => sceneAt(pt).nodes.filter((n) => n.entityId === 'e_akai');
    const a = akai({ chapterIndex: 598 });
    // Dai is hidden, Okiya is not on stage yet (File 622): the merged node holds only the FBI persona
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
    const kir = sceneAt({ episodeIndex: 450 });
    expect(kir.personaNode.has('p_hondou')).toBe(false);
    expect(kir.nodes.find((n) => n.id === 'p_kir')?.zone).toBe('black');
  });

  it('a persona with its own JOIN is not drawn before it (Okiya: ep 509 / File 622)', () => {
    expect(sceneAt({ episodeIndex: 508 }).personaNode.has('p_akai_okiya')).toBe(false);
    expect(sceneAt({ episodeIndex: 509 }).personaNode.has('p_akai_okiya')).toBe(true);
    expect(sceneAt({ chapterIndex: 621 }).personaNode.has('p_akai_okiya')).toBe(false);
  });
});

describe('scene: single (god) view', () => {
  const latest = { episodeIndex: data.metadata.totalEpisodes };

  it('at the latest point the four moles are merged gold nodes in the middle band; no persona of theirs is drawn alone', () => {
    const sc = sceneAt(latest);
    for (const id of ['e_akai', 'e_furuya', 'e_hondou', 'e_miyano_shiho']) {
      const n = sc.nodes.find((x) => x.id === id)!;
      expect(n.kind).toBe('entity');
      expect(n.zone).toBe('middle');
      expect(n.faction).toBe('DUAL'); // gold ring
    }
    for (const pid of ['p_akai_bo', 'p_furuya_bourbon', 'p_furuya_amuro', 'p_kir', 'p_miyano_shiho', 'p_haibara']) {
      expect(sc.nodes.some((n) => n.id === pid)).toBe(false);
    }
    expect(sc.nodes.find((n) => n.id === 'e_furuya')!.personaIds.sort()).toEqual(['p_furuya_amuro', 'p_furuya_bourbon', 'p_furuya_psb']);
  });

  it('links of merged personas move onto the merged node', () => {
    const sc = sceneAt(latest);
    const amuroLinks = data.links.filter((l) => l.source_persona_id === 'p_furuya_amuro' || l.target_persona_id === 'p_furuya_amuro');
    expect(amuroLinks.length).toBeGreaterThan(0);
    expect(sc.personaNode.get('p_furuya_amuro')).toBe('e_furuya');
    expect(sc.edges.some((e) => e.source === 'e_furuya' || e.target === 'e_furuya')).toBe(true);
    expect(sc.edges.some((e) => e.source === 'p_furuya_amuro' || e.target === 'p_furuya_amuro')).toBe(false);
  });

  it('before Bourbon is revealed (ep 700) he is an ordinary org member, not merged', () => {
    const sc = sceneAt({ episodeIndex: 700 });
    expect(sc.nodes.find((n) => n.id === 'p_furuya_amuro')?.zone).toBe('red');
    const bourbon = sc.nodes.find((n) => n.id === 'p_furuya_bourbon')!;
    expect(bourbon.zone).toBe('black');
    expect(bourbon.kind).toBe('persona');
    expect(sc.nodes.some((n) => n.id === 'e_furuya')).toBe(false);
  });

  it('the Boss is a "BOSS ?" silhouette before ep 942, Renya Karasuma after', () => {
    const before = sceneAt({ episodeIndex: 941 }).nodes.find((n) => n.entityId === 'e_renya_karasuma')!;
    expect(before.silhouette).toBe(true);
    expect(before.label).toBe('BOSS ?');
    expect(before.avatar).toBeUndefined();
    const after = sceneAt({ episodeIndex: 942 }).nodes.find((n) => n.entityId === 'e_renya_karasuma')!;
    expect(after.silhouette).toBe(false);
    expect(after.label).toBe('乌丸莲耶');
  });

  it('every revealed cross-faction entity is one node in the middle band, Vermouth in the black zone', () => {
    const sc = sceneAt(latest);
    const middle = sc.nodes.filter((n) => n.zone === 'middle').map((n) => n.id).sort();
    expect(middle).toEqual(['e_akai', 'e_furuya', 'e_hiromitsu_morofushi', 'e_hondou', 'e_miyano_shiho']);
    expect(sc.nodes.find((n) => n.id === 'e_vermouth')?.zone).toBe('black');
  });

  it('phase 3 reveals: Scotch alone before File 1021, Rum apart from Wakita before File 1066, Kid before Kaito', () => {
    const before = sceneAt({ chapterIndex: 1000 });
    const scotch = before.nodes.find((n) => n.personaIds.includes('p_scotch'))!;
    expect(scotch).toMatchObject({ zone: 'black', label: '苏格兰威士忌', personaIds: ['p_scotch'] });
    expect(before.nodes.some((n) => n.personaIds.includes('p_hiromitsu_morofushi'))).toBe(false);
    const after = sceneAt({ chapterIndex: 1021 });
    expect(after.nodes.find((n) => n.id === 'e_hiromitsu_morofushi')?.zone).toBe('middle');

    const r = sceneAt({ chapterIndex: 1065 });
    expect(r.nodes.find((n) => n.id === 'p_rum')?.zone).toBe('black');
    expect(r.nodes.find((n) => n.personaIds.includes('p_kanenori_wakita'))?.zone).toBe('red');
    const merged = sceneAt({ chapterIndex: 1066 }).nodes.find((n) => n.id === 'e_kanenori_wakita')!;
    expect(merged.personaIds.sort()).toEqual(['p_kanenori_wakita', 'p_rum']);
    expect(merged).toMatchObject({ zone: 'black', faction: 'BLACK', label: '胁田兼则 / 朗姆' });
    expect(merged.stance?.label).toBe('黑衣组织 · 组织核心');

    const k = sceneAt({ chapterIndex: 157 });
    expect(k.nodes.find((n) => n.personaIds.includes('p_kaitou_kid'))?.personaIds).toEqual(['p_kaitou_kid']);
    expect(k.nodes.some((n) => n.personaIds.includes('p_kaito_kuroba'))).toBe(false);
  });

  it('cross-faction links are flagged', () => {
    const sc = sceneAt(latest);
    const gin = sc.edges.find((e) => (e.source === 'e_gin' && e.target === 'e_vermouth') || (e.target === 'e_gin' && e.source === 'e_vermouth'));
    if (gin) expect(gin.cross).toBe(false);
    expect(sc.edges.some((e) => e.cross)).toBe(true);
  });

  it('draws everyone who has appeared: main characters full size, the rest as small outer-ring nodes', () => {
    const sc = sceneAt(latest);
    const drawn = new Set(sc.nodes.map((n) => n.entityId));
    const appeared = new Set(snapshotStates(computeSnapshot(data, latest)).map((s) => s.entity_id));
    for (const id of appeared) expect(drawn.has(id)).toBe(true);
    expect(sc.nodes.some((n) => !n.isMain)).toBe(true);
    // movie-only characters are always drawn, even at the very start
    const early = sceneAt({ episodeIndex: 1 });
    expect(early.nodes.find((n) => n.entityId === 'e_irish')).toMatchObject({ canon: 'movie' });
    expect(early.nodes.find((n) => n.entityId === 'e_akako_koizumi')).toMatchObject({ canon: 'magic_kaito' });
  });

  it('FAKE_DEATH: shown alive with the 假死 badge flag (only after the event); DEATH dimmed', () => {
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
    const at = (ep: number) => buildScene(mini, snapshotStates(computeSnapshot(mini, { episodeIndex: ep })), [], { episodeIndex: ep }, opts());
    expect(at(4).nodes.find((n) => n.entityId === 'e_x')).toMatchObject({ dimmed: false, fakeDead: false });
    expect(at(6).nodes.find((n) => n.entityId === 'e_x')).toMatchObject({ dimmed: false, fakeDead: true, status: 'FAKE_DEAD' });
    expect(at(6).nodes.find((n) => n.entityId === 'e_y')).toMatchObject({ dimmed: true, fakeDead: false });
  });
});
