import { describe, it, expect } from 'vitest';
import rawData from '../../public/conan-data.json';
import type { DataSet, TimePoint } from '../types';
import { computeSnapshot } from '../engines/event-engine';
import { buildScene, snapshotStates } from '../engines/scene';
import { filterLinksBySpoiler } from '../engines/spoiler';
import { createLayout, geometry, inRect, initialPosition, type SimLink, type SimNode } from '../engines/layout';

const data = rawData as unknown as DataSet;

/** Run the real force layout to rest for the scene at `point` (deterministic enough: positions are clamped). */
function layoutAt(point: TimePoint, w = 1440, h = 730, compact = false, clusterIds: Set<string> | null = null) {
  const sc = buildScene(data, snapshotStates(computeSnapshot(data, point)), filterLinksBySpoiler(data.links, point, null, data.episodeChapterMappings), point, { factionFilters: {} });
  const g = geometry(w, h, compact);
  const nodes: SimNode[] = sc.nodes.map((n) => ({ id: n.id, node: n, r: n.isMain ? 16 : 6, ...initialPosition(n, g, w) }));
  const links: SimLink[] = sc.edges.map((e) => ({ source: e.source, target: e.target, kind: 'rel', weight: 1, cross: e.cross }));
  const { sim, geo } = createLayout(nodes, links, { w, h, compact, clusterIds });
  sim.stop();
  sim.tick(400);
  const at = (pred: (n: SimNode) => boolean) => nodes.find(pred)!;
  return { nodes, geo, at };
}

describe('layout zones', () => {
  it('the OTHER band does not overlap the red, mole or black zones', () => {
    for (const [w, h, c] of [[1440, 730, false], [390, 560, true]] as const) {
      const g = geometry(w, h, c);
      for (const z of ['red', 'middle', 'black', 'black-edge'] as const) expect(g.rect[z].y0).toBeGreaterThan(g.rect.other.y1);
      expect(g.rect.red.x1).toBeLessThan(g.rect.middle.x0);
      expect(g.rect.middle.x1).toBeLessThan(g.rect.black.x0);
    }
  });

  it('Wakita before the Rum reveal (File 1050) sits in the OTHER band, not in the black zone; Rum alone is in the black zone', () => {
    const { at, geo } = layoutAt({ chapterIndex: 1050 });
    const wakita = at((d) => d.node.personaIds.includes('p_kanenori_wakita'));
    expect(wakita.node.zone).toBe('other');
    expect(inRect(geo.rect.other, wakita.x!, wakita.y!)).toBe(true);
    expect(inRect(geo.rect.black, wakita.x!, wakita.y!)).toBe(false);
    const rum = at((d) => d.node.personaIds.includes('p_rum'));
    expect(rum.node.personaIds).toEqual(['p_rum']);
    expect(inRect(geo.rect.black, rum.x!, rum.y!)).toBe(true);
  });

  it('after the Rum reveal (File 1066) Wakita merges with p_rum and sits on the black side', () => {
    const { at, geo } = layoutAt({ chapterIndex: 1066 });
    const w = at((d) => d.node.personaIds.includes('p_rum'));
    expect(w.node.personaIds.sort()).toEqual(['p_kanenori_wakita', 'p_rum']);
    expect(w.node.zone).toBe('black-edge');
    expect(inRect(geo.rect['black-edge'], w.x!, w.y!)).toBe(true);
    expect(inRect(geo.rect.other, w.x!, w.y!)).toBe(false);
  });

  it('the Miyano parents (BO_RESEARCHER), Kaito, Toichi and Amanda stay in the OTHER band at the latest point', () => {
    const { at, geo } = layoutAt({ episodeIndex: data.metadata.totalEpisodes });
    for (const id of ['e_atsushi_miyano', 'e_elena_miyano', 'e_kaito_kuroba', 'e_toichi_kuroba', 'e_amanda_hughes']) {
      const d = at((x) => x.node.entityId === id);
      expect(d.node.zone, id).toBe('other');
      expect(inRect(geo.rect.other, d.x!, d.y!), id).toBe(true);
    }
  });

  it('a group chip pulling members together never drags an OTHER node out of its band', () => {
    const point = { episodeIndex: data.metadata.totalEpisodes };
    const members = new Set(['e_kaito_kuroba', 'e_shinichi', 'e_yusaku_kudo', 'e_toichi_kuroba']);
    const { nodes, geo } = layoutAt(point, 1440, 730, false, null);
    const ids = new Set(nodes.filter((d) => members.has(d.node.entityId)).map((d) => d.id));
    const again = layoutAt(point, 1440, 730, false, ids);
    for (const d of again.nodes.filter((x) => x.node.zone === 'other')) expect(inRect(geo.rect.other, d.x!, d.y!)).toBe(true);
  });

  it('supporting characters are spread on a ring, not stacked in one column at the screen edge', () => {
    for (const [w, h, c] of [[1440, 730, false], [390, 560, true]] as const) {
      const { nodes, geo } = layoutAt({ episodeIndex: data.metadata.totalEpisodes }, w, h, c);
      const minors = nodes.filter((d) => !d.node.isMain && d.node.zone === 'red');
      expect(minors.length).toBeGreaterThan(10);
      const xs = minors.map((d) => d.x!);
      const R = geo.rect.red;
      // spread across the zone width, not a strip of the leftmost 15 %
      expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan((R.x1 - R.x0) * 0.5);
      const nearEdge = minors.filter((d) => d.x! < R.x0 + (R.x1 - R.x0) * 0.12).length;
      expect(nearEdge / minors.length).toBeLessThan(0.4);
    }
  });
});
