/**
 * Phase 5 (relationships change with the story): relationship states on the drawn lines, the
 * dead-end grey rule (FAKE_DEATH back to normal after its reveal), `order` at one point, the
 * "关系" feed filter — on the real dataset (validate-data's order check: scripts/validate-data.test.ts).
 */
import { describe, it, expect } from 'vitest';
import rawData from '../../public/conan-data.json';
import type { DataSet, RelationshipEvent, TimePoint } from '../types';
import { computeSnapshot } from '../engines/event-engine';
import { buildScene, snapshotStates } from '../engines/scene';
import { filterLinksBySpoiler } from '../engines/spoiler';
import { getCPHistory, linkKey, linkStatesAt } from '../engines/relationship-engine';
import { relationshipEventsUpTo } from '../engines/cp';
import { buildFeed, matchesFilter } from '../engines/feed';

const data = rawData as unknown as DataSet;

/** The app's pipeline: snapshot → spoiler-filtered links → scene with relationship states. */
function sceneAt(point: TimePoint, d: DataSet = data) {
  const states = linkStatesAt(d, point, null);
  return buildScene(d, snapshotStates(computeSnapshot(d, point)), filterLinksBySpoiler(d.links, point, null, d.episodeChapterMappings), point, {
    factionFilters: {},
    linkState: (l) => states.get(linkKey(l)),
  });
}
function edgeAt(point: TimePoint, a: string, b: string) {
  const s = sceneAt(point);
  const na = s.personaNode.get(a), nb = s.personaNode.get(b);
  if (!na || !nb) return undefined;
  return s.edges.find((e) => (e.source === na && e.target === nb) || (e.source === nb && e.target === na));
}
const historyText = (point: TimePoint, a: string, b: string) => {
  const link = data.links.find((l) => (l.source_persona_id === a && l.target_persona_id === b) || (l.source_persona_id === b && l.target_persona_id === a))!;
  return (linkStatesAt(data, point, null).get(linkKey(link))?.history ?? []).map((e) => e.description).join('\n');
};

describe('Akai ↔ Akemi', () => {
  it('ep100 / ep128: no line (the relationship and Dai Moroboshi are revealed at ep497)', () => {
    expect(edgeAt({ episodeIndex: 100 }, 'p_akai_bo', 'p_akemi')).toBeUndefined();
    expect(edgeAt({ episodeIndex: 128 }, 'p_akai_bo', 'p_akemi')).toBeUndefined();
  });
  it('ep500: ENDED_BY_DEATH, after SEPARATED at the same point (order 1 → 2)', () => {
    const e = edgeAt({ episodeIndex: 500 }, 'p_akai_bo', 'p_akemi')!;
    expect(e.status).toBe('ENDED_BY_DEATH');
    expect(e.statusLabel).toBe('已故');
    expect(getCPHistory(data, 'rel-akai_bo-akemi').map((h) => h.newStatus)).toEqual(['SEPARATED', 'ENDED_BY_DEATH']);
  });
});

describe('Shinichi ↔ Ran', () => {
  it('ep600: base label, no state; ep928: DATING', () => {
    const before = edgeAt({ episodeIndex: 600 }, 'p_shinichi', 'p_ran')!;
    expect(before.status).toBeUndefined();
    expect(before.label).toBe('青梅竹马');
    expect(edgeAt({ episodeIndex: 928 }, 'p_shinichi', 'p_ran')!.status).toBe('DATING');
  });
});

describe('Furuya ↔ Akai', () => {
  it('File 850: no line', () => {
    expect(edgeAt({ chapterIndex: 850 }, 'p_furuya_psb', 'p_akai_fbi')).toBeUndefined();
  });
  it('File 900: ESTRANGED with the base label, Scotch not mentioned yet', () => {
    const e = edgeAt({ chapterIndex: 900 }, 'p_furuya_psb', 'p_akai_fbi')!;
    expect(e.status).toBe('ESTRANGED');
    expect(e.label).toBe('宿怨（降谷执意要抓赤井）');
    expect(e.label).not.toMatch(/苏格兰|景光/);
    expect(historyText({ chapterIndex: 900 }, 'p_furuya_psb', 'p_akai_fbi')).not.toMatch(/苏格兰|景光/);
  });
  it('File 940: the reason (Scotch) is in the File 938 event', () => {
    expect(historyText({ chapterIndex: 940 }, 'p_furuya_psb', 'p_akai_fbi')).toMatch(/苏格兰/);
    expect(edgeAt({ chapterIndex: 940 }, 'p_furuya_psb', 'p_akai_fbi')!.status).toBe('ESTRANGED');
  });
});

describe('dead ends are grey only while the viewer believes it', () => {
  it('Akai ↔ Conan: grey at ep600 (fake death before its reveal), normal again from File 824', () => {
    expect(edgeAt({ episodeIndex: 600 }, 'p_akai_fbi', 'p_conan')!.dead).toBe(true);
    expect(edgeAt({ chapterIndex: 823 }, 'p_akai_fbi', 'p_conan')!.dead).toBe(true);
    expect(edgeAt({ chapterIndex: 824 }, 'p_akai_fbi', 'p_conan')!.dead).toBeFalsy();
    expect(edgeAt({ chapterIndex: 1000 }, 'p_akai_fbi', 'p_conan')!.dead).toBeFalsy();
    // before the "death" the line is normal too
    expect(edgeAt({ episodeIndex: 503 }, 'p_akai_fbi', 'p_conan')!.dead).toBeFalsy();
  });
  it('a real death: Calvados ↔ Vermouth is grey, its own ENDED_BY_DEATH event is the state', () => {
    const e = edgeAt({ episodeIndex: 400 }, 'p_calvados', 'p_vermouth')!;
    expect(e.dead).toBe(true);
    expect(e.status).toBe('ENDED_BY_DEATH');
  });
  it('a dead end without an event is still grey (Gin ↔ Pisco after File 242)', () => {
    const links = data.links.filter((l) => [l.source_persona_id, l.target_persona_id].includes('p_pisco'));
    expect(links.length).toBeGreaterThan(0);
    const s = sceneAt({ chapterIndex: 300 });
    const pisco = s.personaNode.get('p_pisco')!;
    const edges = s.edges.filter((e) => e.source === pisco || e.target === pisco);
    expect(edges.length).toBeGreaterThan(0);
    expect(edges.every((e) => e.dead)).toBe(true);
    expect(edges.every((e) => !e.status)).toBe(true);
  });
});

describe('order at one point', () => {
  const ev = (id: string, order?: number): RelationshipEvent => ({ id, relationshipId: 'rel-x-y', episodeIndex: 10, newStatus: 'DATING', description: id, ...(order !== undefined ? { order } : {}) });
  it('sorts by order ascending; events without order last, in array order', () => {
    const events = [ev('a'), ev('b', 2), ev('c'), ev('d', 1), { ...ev('early'), episodeIndex: 5 }];
    expect(relationshipEventsUpTo(events, { episodeIndex: 10 }, null, []).map((e) => e.id)).toEqual(['early', 'd', 'b', 'a', 'c']);
  });
  it('getCPHistory uses the same order', () => {
    const d = { ...data, relationshipEvents: [ev('a'), ev('b', 2), ev('c', 1)] } as DataSet;
    expect(getCPHistory(d, 'rel-x-y').map((e) => e.id)).toEqual(['c', 'b', 'a']);
  });
});

describe('大事记 "关系" filter', () => {
  const feed = buildFeed(data, 'chapter', 1169, null);
  it('relationship changes are in 主线 and in 关系 (romantic ones also in 情感)', () => {
    const rel = feed.filter((e) => matchesFilter(e, 'relation'));
    expect(rel.length).toBe(data.relationshipEvents.filter((e) => e.chapterIndex !== undefined).length);
    expect(rel.every((e) => e.main)).toBe(true);
    expect(rel.some((e) => e.kind === 'relation')).toBe(true);
    expect(rel.some((e) => e.kind === 'cp')).toBe(true);
    expect(feed.filter((e) => matchesFilter(e, 'cp')).every((e) => e.kind === 'cp')).toBe(true);
  });
  it('names both people (for "只看：某人") and the new state', () => {
    const e = feed.find((x) => x.id === 'rel:revt5-furuya-akai-scotch')!;
    expect(e.entityIds).toEqual(['e_furuya', 'e_akai']);
    expect(e.status).toBe('结怨');
    expect(e.index).toBe(938);
  });
  it('nothing before its link is revealed: the Furuya ↔ Akai feud is not listed before File 898', () => {
    expect(buildFeed(data, 'chapter', 897, null).some((x) => x.id.startsWith('rel:revt5-furuya-akai'))).toBe(false);
  });
});
