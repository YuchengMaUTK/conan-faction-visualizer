/**
 * Force layout of the red/black graph (pure: no React, so it can be tested).
 *
 * Three areas, side by side: red (left), the mole band (middle), black (right). There is no
 * neutral band any more (plan A): Kaito, Toichi, Amanda and Wakita before the Rum reveal are red,
 * the Miyano parents (BO_RESEARCHER) sit in black-edge, the strip of the black zone next to the
 * divider. Every tick a bounds force clamps each node into its zone rectangle, so no relation line
 * can pull a node into another zone.
 * Cohesion groups (the Kuroba family / Kaitou Kid) are pulled together a little at all times, so
 * they form their own cluster inside the red zone.
 * Main characters gather around their zone anchor; supporting characters are spread on an
 * elliptical outer ring inside their zone (not stacked in a column at the screen edge).
 */
import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from 'd3-force';
import type { SceneNode, Zone } from './scene';
import { sideOf, ZONE_ANCHOR, ZONE_BOUNDS } from './scene';

export interface SimNode extends SimulationNodeDatum {
  id: string;
  r: number;
  node: SceneNode;
}

export type SimLink = SimulationLinkDatum<SimNode> & { kind: 'rel' | 'co'; weight: number; cross?: boolean };

export interface Rect { x0: number; x1: number; y0: number; y1: number }

export interface Geometry {
  padTop: number;
  padBottom: number;
  /** zone rectangles in px (nodes are clamped inside, minus their radius) */
  rect: Record<Zone, Rect>;
}

/**
 * Node radius: supporting characters are small dots; main characters scale with their appearances
 * (up to the current point: scene.ts / appearance-size.ts), normalised per side at that point so the
 * org side is not dwarfed by the cast of the main story. Movie / Magic Kaito characters (canon) are
 * left out of the normalisation and always get the same medium size.
 */
export function nodeRadii(nodes: SceneNode[], compact: boolean): Map<string, number> {
  const range = new Map<string, [number, number]>();
  for (const n of nodes) {
    if (n.canon) continue;
    const k = sideOf(n.zone);
    const [lo, hi] = range.get(k) ?? [Infinity, -Infinity];
    range.set(k, [Math.min(lo, n.appearances), Math.max(hi, n.appearances)]);
  }
  const out = new Map<string, number>();
  for (const n of nodes) {
    if (!n.isMain) { out.set(n.id, compact ? 4.5 : 7); continue; }
    if (n.canon) { out.set(n.id, CANON_RADIUS(compact)); continue; }
    const [min, max] = range.get(sideOf(n.zone))!;
    const t = max === min ? 0.5 : Math.sqrt((n.appearances - min) / (max - min));
    const r = (compact ? 7 : 12) + t * (compact ? 11 : 22);
    out.set(n.id, n.zone === 'middle' ? Math.max(r, compact ? 14 : 22) : r);
  }
  return out;
}

/** Fixed medium radius of main movie / Magic Kaito characters (t = 0.5 on the main-character scale). */
export const CANON_RADIUS = (compact: boolean) => (compact ? 7 + 0.5 * 11 : 12 + 0.5 * 22);

/** Zone rectangles for a canvas of w × h. */
export function geometry(w: number, h: number, compact: boolean): Geometry {
  const padTop = compact ? 58 : 76; // zone titles + group chips
  const padBottom = compact ? 22 : 26;
  const side = compact ? 10 : 14;
  const bottom = h - padBottom - 14;
  const below = padTop;
  const r = (z: Zone, y0: number, y1: number): Rect => ({
    x0: Math.max(ZONE_BOUNDS[z][0] * w, side),
    x1: Math.min(ZONE_BOUNDS[z][1] * w, w - side),
    y0,
    y1: Math.max(y0 + 20, y1),
  });
  return {
    padTop,
    padBottom,
    rect: {
      red: r('red', below, bottom),
      middle: r('middle', below, bottom),
      'black-edge': r('black-edge', below, bottom),
      black: r('black', below, bottom),
    },
  };
}

export interface LayoutOptions {
  w: number;
  h: number;
  compact: boolean;
  /** nodes pulled together (group chip, or a person and their relations) */
  clusterIds?: ReadonlySet<string> | null;
  selectedId?: string | null;
  /** first run (alpha 1) or a re-layout of nodes that already have positions */
  warm?: boolean;
  /** node-id sets that are always pulled together a little (the Kuroba family cluster) */
  cohesion?: ReadonlyArray<ReadonlySet<string>>;
}

/** Outer-ring targets for the supporting characters of the red and black zones. */
export function ringTargets(nodes: SimNode[], g: Geometry): Map<string, { x: number; y: number }> {
  const out = new Map<string, { x: number; y: number }>();
  for (const zone of ['red', 'black'] as const) {
    const ms = nodes.filter((d) => !d.node.isMain && d.node.zone === zone).sort((a, b) => a.node.entityId.localeCompare(b.node.entityId));
    if (!ms.length) continue;
    const R = g.rect[zone];
    const cx = (R.x0 + R.x1) / 2, cy = (R.y0 + R.y1) / 2;
    // a band of two staggered rings a little inside the zone edge (not a frame along the border)
    const rx = (R.x1 - R.x0) / 2, ry = (R.y1 - R.y0) / 2;
    // start at the outer side (left for red, right for black) so the side next to the divider fills last
    const start = zone === 'red' ? Math.PI : 0;
    ms.forEach((d, i) => {
      const t = start + (i / ms.length) * Math.PI * 2;
      const k = i % 2 === 0 ? 0.9 : 0.78;
      out.set(d.id, { x: cx + rx * k * Math.cos(t), y: cy + ry * k * Math.sin(t) });
    });
  }
  return out;
}

/**
 * Spread targets for the main characters: a sunflower (Vogel spiral) over each zone's ellipse, so
 * both sides use their full width instead of piling up around one anchor. The biggest names get the
 * inner slots. Supporting characters keep the outer ring (ringTargets).
 */
export function spreadTargets(nodes: SimNode[], g: Geometry): Map<string, { x: number; y: number }> {
  const out = new Map<string, { x: number; y: number }>();
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (const zone of ['red', 'black', 'black-edge'] as const) {
    const ms = nodes
      .filter((d) => d.node.isMain && d.node.zone === zone)
      .sort((a, b) => b.r - a.r || a.node.entityId.localeCompare(b.node.entityId));
    if (!ms.length) continue;
    const R = g.rect[zone];
    const cx = (R.x0 + R.x1) / 2, cy = (R.y0 + R.y1) / 2;
    const k = zone === 'black-edge' ? 0.6 : zone === 'black' ? 0.85 : 0.72;
    const rx = ((R.x1 - R.x0) / 2) * k, ry = ((R.y1 - R.y0) / 2) * (zone === 'black-edge' ? 0.8 : k);
    ms.forEach((d, i) => {
      const rad = Math.sqrt((i + 0.5) / ms.length);
      const t = i * golden;
      out.set(d.id, { x: cx + rx * rad * Math.cos(t), y: cy + ry * rad * Math.sin(t) });
    });
  }
  return out;
}

export function createLayout(simNodes: SimNode[], links: SimLink[], o: LayoutOptions): { sim: Simulation<SimNode, SimLink>; geo: Geometry } {
  const { w, h, compact } = o;
  const g = geometry(w, h, compact);
  const ring = ringTargets(simNodes, g);
  const spread = spreadTargets(simNodes, g);

  // the few people in the middle band are spread evenly down the divider
  const middle = simNodes.filter((d) => d.node.zone === 'middle').sort((a, b) => a.node.entityId.localeCompare(b.node.entityId));
  const slotY = new Map<string, number>();
  const minGap = Math.max(...middle.map((d) => d.r * 2 + 22), 0);
  const M = g.rect.middle;
  const span = Math.max(M.y1 - M.y0 - 20, minGap * middle.length);
  middle.forEach((d, i) => slotY.set(d.id, M.y0 + 10 + ((i + 0.5) / middle.length) * span));

  const centerY = (d: SimNode) => (g.rect[d.node.zone].y0 + g.rect[d.node.zone].y1) / 2;
  const edge = (d: SimNode) => d.node.zone === 'black-edge';
  const isCover = (l: SimLink) => !!(l.source as SimNode).node?.cover || !!(l.target as SimNode).node?.cover;

  const sim = forceSimulation<SimNode, SimLink>(simNodes)
    .force(
      'x',
      forceX<SimNode>((d) => ring.get(d.id)?.x ?? spread.get(d.id)?.x ?? ZONE_ANCHOR[d.node.zone] * w).strength((d) =>
        d.node.zone === 'middle' ? 0.8 : ring.has(d.id) ? 0.35 : edge(d) ? 0.3 : d.node.zone === 'black' ? 0.3 : 0.12
      )
    )
    .force(
      'y',
      forceY<SimNode>((d) => ring.get(d.id)?.y ?? slotY.get(d.id) ?? spread.get(d.id)?.y ?? centerY(d)).strength((d) =>
        d.node.zone === 'middle' ? 0.5 : ring.has(d.id) ? 0.35 : d.node.zone === 'black' ? 0.3 : 0.12
      )
    )
    .force('charge', forceManyBody<SimNode>().strength((d) => (d.node.isMain ? -(compact ? 30 : 60) - d.r * (compact ? 3 : 6) : compact ? -6 : -10)))
    .force('collide', forceCollide<SimNode>((d) => d.r + (d.node.isMain ? (compact ? 5 : 9) : compact ? 4 : 6)).iterations(2))
    .force(
      'link',
      forceLink<SimNode, SimLink>(links)
        .id((d) => d.id)
        .distance((l) => (l.kind === 'co' ? 60 : compact ? 50 : 80))
        // a cover identity (Wakita before the Rum reveal) stays right next to the people it is embedded with (the Mouri family)
        .strength((l) => (l.kind === 'co' ? 0.02 + 0.1 * l.weight : l.cross ? 0.004 : isCover(l) ? 0.35 : 0.06))
    )
    .force('cohesion', (alpha: number) => {
      // always-on, gentle: keeps a family (the Kurobas and both Kids) together as one cluster
      for (const ids of o.cohesion ?? []) {
        const ms = simNodes.filter((d) => ids.has(d.id));
        if (ms.length < 2) continue;
        const cx = ms.reduce((a, d) => a + (d.x ?? 0), 0) / ms.length;
        const cy = ms.reduce((a, d) => a + (d.y ?? 0), 0) / ms.length;
        for (const d of ms) {
          d.vx = (d.vx ?? 0) + (cx - (d.x ?? 0)) * 0.12 * alpha;
          d.vy = (d.vy ?? 0) + (cy - (d.y ?? 0)) * 0.12 * alpha;
        }
      }
    })
    .force('cluster', (alpha: number) => {
      // pull a selected group / a person's relations towards their centre (zone bounds still apply)
      const ids = o.clusterIds;
      if (!ids || ids.size < 2) return;
      const ms = simNodes.filter((d) => ids.has(d.id));
      if (ms.length < 2) return;
      const cx = ms.reduce((a, d) => a + (d.x ?? 0), 0) / ms.length;
      const cy = ms.reduce((a, d) => a + (d.y ?? 0), 0) / ms.length;
      // a group (no selected person among them) is pulled harder than a person's relations
      const pull = o.selectedId && ids.has(o.selectedId) ? 0.06 : 0.2;
      for (const d of ms) {
        d.vx = (d.vx ?? 0) + (cx - (d.x ?? 0)) * pull * alpha;
        d.vy = (d.vy ?? 0) + (cy - (d.y ?? 0)) * pull * alpha;
      }
    })
    .force('bounds', () => {
      for (const d of simNodes) {
        const R = g.rect[d.node.zone];
        const minX = R.x0 + d.r, maxX = R.x1 - d.r;
        const minY = R.y0 + d.r, maxY = R.y1 - d.r;
        // clamp where the node will be after this tick (position += velocity), so it never ends a tick outside
        const nx = d.x! + (d.vx ?? 0), ny = d.y! + (d.vy ?? 0);
        if (nx < minX) { d.x = minX; d.vx = Math.abs(d.vx ?? 0) * 0.3; }
        if (nx > maxX) { d.x = maxX; d.vx = -Math.abs(d.vx ?? 0) * 0.3; }
        if (ny < minY) { d.y = minY; d.vy = Math.abs(d.vy ?? 0) * 0.3; }
        if (ny > maxY) { d.y = maxY; d.vy = -Math.abs(d.vy ?? 0) * 0.3; }
        // middle-band nodes stay within reach of their slot so they never overlap
        const slot = slotY.get(d.id);
        if (slot !== undefined) {
          const lim = Math.max(4, minGap / 2 - d.r - 6);
          if (d.y! < slot - lim) d.y = slot - lim;
          if (d.y! > slot + lim) d.y = slot + lim;
        }
      }
    })
    .alpha(o.warm ? 0.6 : 1)
    .alphaDecay(0.035);
  return { sim, geo: g };
}

/** Initial position of a node that has no previous position. */
export function initialPosition(n: SceneNode, g: Geometry, w: number): { x: number; y: number } {
  const R = g.rect[n.zone];
  const x = ZONE_ANCHOR[n.zone] * w;
  return {
    x: Math.min(R.x1, Math.max(R.x0, x + (Math.random() - 0.5) * (R.x1 - R.x0) * 0.5)),
    y: R.y0 + (0.2 + Math.random() * 0.6) * (R.y1 - R.y0),
  };
}

/** Is (x, y) inside the zone rectangle? */
export function inRect(R: Rect, x: number, y: number): boolean {
  return x >= R.x0 && x <= R.x1 && y >= R.y0 && y <= R.y1;
}
