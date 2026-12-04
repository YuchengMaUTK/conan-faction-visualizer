import { describe, it, expect } from 'vitest';
import rawData from '../../public/conan-data.json';
import type { DataSet } from '../types';
import { cpEntries, relationshipIdsFor } from '../engines/cp';

const data = rawData as unknown as DataSet;
const all = () => true;

describe('CP panel', () => {
  it('maps relationshipId to links in either direction', () => {
    expect(relationshipIdsFor({ source_persona_id: 'p_shinichi', target_persona_id: 'p_ran', type: 'romantic', label: { en: '' } })).toEqual([
      'rel-shinichi-ran', 'rel-ran-shinichi',
    ]);
  });

  it('relationship state follows the timeline (Shinichi × Ran confess at ep 621)', () => {
    const at = (ep: number) => cpEntries(data, data.links, { episodeIndex: ep }, null, all).find((c) => c.id === 'p_shinichi--p_ran')!;
    expect(at(620).status).toBeUndefined();
    expect(at(620).history).toHaveLength(0);
    expect(at(621).status).toBe('已表白');
    expect(at(621).history.map((h) => h.id)).toEqual(['revt-001']);
    expect(at(800).status).toBe('已表白');
  });

  it('honours spoiler progress and the link status fallback', () => {
    const c = cpEntries(data, data.links, { episodeIndex: 1000 }, { episode: 500 }, all);
    expect(c.find((x) => x.id === 'p_shinichi--p_ran')!.status).toBeUndefined();
    expect(c.find((x) => x.id === 'p_sato--p_takagi')!.status).toBe('交往中');
    // phase 5: SEPARATED (order 1) then ENDED_BY_DEATH (order 2) at ep497
    expect(c.find((x) => x.link.source_persona_id === 'p_akai_bo')!.status).toBe('已故');
  });

  it('lists a CP only when both people are on screen', () => {
    const c = cpEntries(data, data.links, { episodeIndex: 1000 }, null, (p) => p !== 'p_akai_bo');
    expect(c.some((x) => x.link.source_persona_id === 'p_akai_bo')).toBe(false);
    expect(c.every((x) => x.link.type === 'romantic')).toBe(true);
  });
});
