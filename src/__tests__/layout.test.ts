import { describe, it, expect } from 'vitest';
import rawData from '../../public/conan-data.json';
import type { DataSet, TimePoint } from '../types';
import { computeSnapshot } from '../engines/event-engine';
import { buildScene, snapshotStates } from '../engines/scene';
import { filterLinksBySpoiler } from '../engines/spoiler';
import { createLayout, geometry, inRect, initialPosition, nodeRadii, type SimLink, type SimNode } from '../engines/layout';
import { labelsOverAvatars, placeLabels, type Pos } from '../engines/label-layout';
import appearancesFile from '../../public/appearances.json';
import { appearanceCounter, buildAppearanceIndex } from '../engines/appearance-size';
import type { AppearancesFile } from '../engines/co-appearance';

const data = rawData as unknown as DataSet;
const appIndex = buildAppearanceIndex(appearancesFile as unknown as AppearancesFile);

/** Run the real force layout to rest for the scene at `point` (deterministic enough: positions are clamped). */
function layoutAt(point: TimePoint, w = 1440, h = 730, compact = false, clusterIds: Set<string> | null = null) {
  const sc = buildScene(data, snapshotStates(computeSnapshot(data, point)), filterLinksBySpoiler(data.links, point, null, data.episodeChapterMappings), point, {
    factionFilters: {},
    // avatar size follows the timeline (phase 4), as in the app
    appearances: appearanceCounter(appIndex, point.chapterIndex !== undefined ? 'chapter' : 'episode', (point.chapterIndex ?? point.episodeIndex)!, point.chapterIndex !== undefined ? data.metadata.totalChapters : data.metadata.totalEpisodes),
  });
  const g = geometry(w, h, compact);
  const radius = nodeRadii(sc.nodes, compact);
  const nodes: SimNode[] = sc.nodes.map((n) => ({ id: n.id, node: n, r: radius.get(n.id)!, ...initialPosition(n, g, w) }));
  const links: SimLink[] = sc.edges.map((e) => ({ source: e.source, target: e.target, kind: 'rel', weight: 1, cross: e.cross }));
  const { sim, geo } = createLayout(nodes, links, { w, h, compact, clusterIds });
  sim.stop();
  sim.tick(400);
  const at = (pred: (n: SimNode) => boolean) => nodes.find(pred)!;
  return { nodes, geo, at, scene: sc };
}

const KUROBA = ['p_kaito_kuroba', 'p_kaitou_kid', 'p_toichi_kuroba', 'p_toichi_kid', 'p_chikage_kuroba'];

describe('layout zones (plan A: red, mole band, black — no neutral band)', () => {
  it('three areas side by side; black-edge is the strip of the black zone next to the divider', () => {
    for (const [w, h, c] of [[1440, 730, false], [390, 560, true]] as const) {
      const g = geometry(w, h, c);
      expect(Object.keys(g.rect).sort()).toEqual(['black', 'black-edge', 'middle', 'red']);
      expect(g.rect.red.x1).toBeLessThan(g.rect.middle.x0);
      expect(g.rect.middle.x1).toBeLessThan(g.rect.black.x0);
      const B = g.rect.black, E = g.rect['black-edge'];
      expect(E.x0).toBeGreaterThanOrEqual(B.x0);
      expect(E.x1).toBeLessThanOrEqual(B.x0 + (B.x1 - B.x0) / 3);
      expect([E.y0, E.y1]).toEqual([B.y0, B.y1]);
    }
  });

  it('File 1050 (before the Rum reveal): Wakita is in the red zone, next to the Mouri family; Rum alone is in the black zone', () => {
    const { at, geo, nodes } = layoutAt({ chapterIndex: 1050 });
    const wakita = at((d) => d.node.personaIds.includes('p_kanenori_wakita'));
    expect(wakita.node.zone).toBe('red');
    expect(inRect(geo.rect.red, wakita.x!, wakita.y!)).toBe(true);
    const kogoro = at((d) => d.node.entityId === 'e_kogoro');
    const dist = (a: SimNode, b: SimNode) => Math.hypot(a.x! - b.x!, a.y! - b.y!);
    // closer to Kogoro than most of the red zone is
    const reds = nodes.filter((d) => d.node.zone === 'red' && d !== kogoro && d !== wakita).map((d) => dist(d, kogoro)).sort((a, b) => a - b);
    expect(dist(wakita, kogoro)).toBeLessThan(reds[Math.floor(reds.length / 2)]);
    const rum = at((d) => d.node.personaIds.includes('p_rum'));
    expect(rum.node.personaIds).toEqual(['p_rum']);
    expect(inRect(geo.rect.black, rum.x!, rum.y!)).toBe(true);
  });

  it('File 1066 and later: Wakita merges with p_rum and sits in the black zone', () => {
    for (const point of [{ chapterIndex: 1066 }, { chapterIndex: 1100 }, { episodeIndex: 1079 }]) {
      const { at, geo } = layoutAt(point);
      const w = at((d) => d.node.personaIds.includes('p_rum'));
      expect(w.node.personaIds.sort()).toEqual(['p_kanenori_wakita', 'p_rum']);
      expect(w.node.zone).toBe('black');
      expect(inRect(geo.rect.black, w.x!, w.y!)).toBe(true);
      expect(inRect(geo.rect.red, w.x!, w.y!)).toBe(false);
    }
  });

  it('the Miyano parents (BO_RESEARCHER) are in the black zone, within its left third (next to the divider)', () => {
    const { at, geo } = layoutAt({ episodeIndex: data.metadata.totalEpisodes });
    const B = geo.rect.black;
    for (const id of ['e_atsushi_miyano', 'e_elena_miyano']) {
      const d = at((x) => x.node.entityId === id);
      expect(d.node.zone, id).toBe('black-edge');
      expect(inRect(B, d.x!, d.y!), id).toBe(true);
      expect(d.x!, id).toBeLessThanOrEqual(B.x0 + (B.x1 - B.x0) / 3);
    }
  });

  it('the Kuroba family (Kaito, Kid, Toichi, the first Kid, Chikage) and Amanda are all in the red zone', () => {
    for (const point of [{ episodeIndex: data.metadata.totalEpisodes }, { chapterIndex: data.metadata.totalChapters }]) {
      const { nodes, geo } = layoutAt(point);
      for (const pid of [...KUROBA, 'p_amanda_hughes']) {
        const d = nodes.find((x) => x.node.personaIds.includes(pid));
        if (!d) continue; // hidden identity not drawn on its own
        expect(d.node.zone, pid).toBe('red');
        expect(inRect(geo.rect.red, d.x!, d.y!), pid).toBe(true);
      }
      expect(nodes.filter((x) => KUROBA.some((k) => x.node.personaIds.includes(k))).length).toBeGreaterThanOrEqual(3);
    }
  });

  it('every node lands in the red zone, the mole band or the black zone — nowhere else', () => {
    const points: TimePoint[] = [{ episodeIndex: 1 }, { episodeIndex: 704 }, { chapterIndex: 1050 }, { chapterIndex: 1066 }, { episodeIndex: data.metadata.totalEpisodes }];
    for (const point of points)
      for (const [w, h, c] of [[1440, 730, false], [390, 560, true]] as const) {
        const { nodes, geo } = layoutAt(point, w, h, c);
        for (const d of nodes) {
          const inside = (['red', 'middle', 'black'] as const).filter((z) => inRect(geo.rect[z], d.x!, d.y!));
          expect(inside.length, `${d.id} at ${JSON.stringify(point)}`).toBe(1);
          const want = d.node.zone === 'black-edge' ? 'black' : d.node.zone;
          expect(inside[0], d.id).toBe(want);
        }
      }
  });

  it('a group chip pulling members together never drags a node out of its zone', () => {
    const point = { episodeIndex: data.metadata.totalEpisodes };
    const members = new Set(['e_kaito_kuroba', 'e_shinichi', 'e_yusaku_kudo', 'e_toichi_kuroba', 'e_atsushi_miyano']);
    const { nodes, geo } = layoutAt(point, 1440, 730, false, null);
    const ids = new Set(nodes.filter((d) => members.has(d.node.entityId)).map((d) => d.id));
    const again = layoutAt(point, 1440, 730, false, ids);
    for (const d of again.nodes) expect(inRect(geo.rect[d.node.zone], d.x!, d.y!), d.id).toBe(true);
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

describe('space and labels', () => {
  it('horizontal space follows the head count: the red zone is wider than the black zone, the mole band stays in between', () => {
    const g = geometry(1440, 730, false);
    const wid = (z: 'red' | 'black' | 'middle') => g.rect[z].x1 - g.rect[z].x0;
    expect(wid('red')).toBeGreaterThan(wid('black') * 1.3);
    expect(g.rect.red.x1).toBeLessThan(g.rect.middle.x0);
    expect(g.rect.middle.x1).toBeLessThan(g.rect.black.x0);
    expect(g.rect.black.x1).toBeGreaterThan(1440 * 0.95);
  });

  it('both sides use their own width: red and black nodes are spread, not piled up around one anchor', () => {
    for (const [w, h, c] of [[1440, 730, false], [390, 560, true]] as const) {
      const { nodes, geo } = layoutAt({ episodeIndex: data.metadata.totalEpisodes }, w, h, c);
      for (const zone of ['red', 'black'] as const) {
        const R = geo.rect[zone];
        const xs = nodes.filter((d) => d.node.zone === zone).map((d) => d.x!);
        expect(Math.max(...xs) - Math.min(...xs), `${zone} ${w}`).toBeGreaterThan((R.x1 - R.x0) * (c ? 0.5 : 0.7));
        // the outer half of the zone (away from the divider) is used too
        const outer = zone === 'red' ? xs.filter((x) => x < (R.x0 + R.x1) / 2) : xs.filter((x) => x > (R.x0 + R.x1) / 2);
        expect(outer.length / xs.length, `${zone} ${w}`).toBeGreaterThan(0.3);
      }
    }
  });

  it('after the layout settles, no label of the 85 roster characters overlaps any avatar', () => {
    const roster = new Set(data.roster);
    const points: TimePoint[] = [{ episodeIndex: data.metadata.totalEpisodes }, { episodeIndex: 704 }, { chapterIndex: 1050 }];
    for (const point of points)
      for (const [w, h, c] of [[1440, 730, false], [390, 560, true]] as const) {
        const { nodes, scene } = layoutAt(point, w, h, c);
        const pos = new Map<string, Pos>(nodes.map((d) => [d.id, { x: d.x!, y: d.y!, r: d.r }]));
        const labels = placeLabels(scene.nodes, pos, { compact: c, minX: 4, maxX: w - 4, topLimit: c ? 52 : 62 });
        const rosterLabels = [...labels.keys()].filter((id) => roster.has(scene.nodes.find((n) => n.id === id)!.entityId));
        // the big names are labelled (on desktop most of the roster is)
        expect(rosterLabels.length, `${JSON.stringify(point)} ${w}`).toBeGreaterThan(c ? 10 : 35);
        const bad = labelsOverAvatars(labels, pos).filter((x) => rosterLabels.includes(x.label));
        expect(bad, `${JSON.stringify(point)} ${w}`).toEqual([]);
      }
  });
});
