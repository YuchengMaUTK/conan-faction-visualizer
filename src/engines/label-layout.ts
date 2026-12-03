/**
 * Name labels of the red/black graph (pure, testable).
 *
 * Labels are drawn in their own layer above every avatar. They are placed greedily, most important
 * first (focused person, highlighted group, mole band, then bigger nodes first), trying several slots
 * around the node; a slot is rejected if it overlaps another label, any avatar, or the zone titles.
 * A label that finds no free slot is left out, except for the focused person / highlighted group,
 * which are placed below the node anyway (still above every avatar, never hidden).
 * So the name of a main character (the phase-3 roster) is never covered by an avatar.
 */
import type { SceneNode } from './scene';

export interface Pos { x: number; y: number; r: number }
export type Box = [number, number, number, number];
export interface PlacedLabel { x: number; y: number; box: Box }

export interface LabelOptions {
  selectedId?: string | null;
  hoveredId?: string | null;
  /** neighbourhood of the focused node, or the highlighted set */
  neighbours?: ReadonlySet<string> | null;
  /** group chip / search hits */
  highlightIds?: ReadonlySet<string> | null;
  compact: boolean;
  /** visible x range and the top limit (zone titles, group chips), in graph coordinates */
  minX: number;
  maxX: number;
  topLimit: number;
}

export const labelFontSize = (compact: boolean) => (compact ? 10.5 : 11);

/** Approximate text width: CJK glyphs are 1 em, Latin about 0.6 em. */
export function textWidth(s: string, fs: number): number {
  let w = 0;
  for (const ch of s) w += /[\u0000-ɏ]/.test(ch) ? 0.6 : 1;
  return w * fs;
}

function circleHitsBox(c: Pos, b: Box, pad = 1): boolean {
  const cx = Math.max(b[0], Math.min(c.x, b[2]));
  const cy = Math.max(b[1], Math.min(c.y, b[3]));
  return (cx - c.x) ** 2 + (cy - c.y) ** 2 < (c.r + pad) ** 2;
}

const boxesHit = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

/** Place the labels for `nodes` at positions `pos` (absolute label anchor: text centre x, baseline y). */
export function placeLabels(nodes: SceneNode[], pos: ReadonlyMap<string, Pos>, o: LabelOptions): Map<string, PlacedLabel> {
  const fs = labelFontSize(o.compact);
  const labelRank = o.compact ? 4 : 8;
  const focusId = o.hoveredId ?? o.selectedId ?? null;
  const cands = nodes
    .map((n) => {
      const p = pos.get(n.id);
      if (!p) return null;
      const isFocus = n.id === o.selectedId || n.id === o.hoveredId;
      const wanted = isFocus || (o.neighbours
        ? o.neighbours.has(n.id)
        : n.isMain && (n.rank < labelRank || n.zone === 'middle' || n.silhouette || !!n.roster));
      if (!wanted) return null;
      // group chip / search: every member is named, whatever its size
      const must = isFocus || (!focusId && !!o.highlightIds && o.highlightIds.has(n.id));
      const tier = isFocus ? 0 : must ? 1 : n.zone === 'middle' || n.silhouette ? 2 : n.roster ? 3 : 4;
      return { n, p, isFocus, must, prio: tier * 1000 - p.r };
    })
    .filter((c): c is NonNullable<typeof c> => !!c)
    .sort((a, b) => a.prio - b.prio);

  const circles = nodes.map((n) => ({ id: n.id, ...pos.get(n.id)! })).filter((c) => c.x !== undefined);
  const out = new Map<string, PlacedLabel>();
  const boxes: Box[] = [];
  for (const { n, p, isFocus, must } of cands) {
    const half = textWidth(n.label, fs) / 2 + 2;
    const sx = p.r + 4 + half;
    const tries: [number, number][] = [
      [p.x, p.y + p.r + 13], [p.x, p.y - p.r - 5],
      [p.x + sx, p.y + 4], [p.x - sx, p.y + 4],
      [p.x, p.y + p.r + 26], [p.x, p.y - p.r - 18],
      [p.x + sx, p.y - 10], [p.x - sx, p.y - 10],
      [p.x + sx, p.y + 18], [p.x - sx, p.y + 18],
    ];
    let placed: PlacedLabel | null = null;
    for (const [tx, y] of tries) {
      const x = Math.min(Math.max(tx, o.minX + half), o.maxX - half);
      const box: Box = [x - half, y - fs, x + half, y + 3];
      const hit = box[1] < o.topLimit || boxes.some((b) => boxesHit(box, b)) || circles.some((c) => c.id !== n.id && circleHitsBox(c, box));
      if (!hit) { placed = { x, y, box }; break; }
    }
    if (!placed && (must || isFocus)) {
      const x = Math.min(Math.max(p.x, o.minX + half), o.maxX - half);
      const y = p.y + p.r + 13;
      placed = { x, y, box: [x - half, y - fs, x + half, y + 3] };
    }
    if (!placed) continue;
    boxes.push(placed.box);
    out.set(n.id, placed);
  }
  return out;
}

/** Labels that overlap an avatar other than their own node (should be none for roster members). */
export function labelsOverAvatars(labels: ReadonlyMap<string, PlacedLabel>, pos: ReadonlyMap<string, Pos>): { label: string; avatar: string }[] {
  const out: { label: string; avatar: string }[] = [];
  for (const [id, l] of labels)
    for (const [cid, c] of pos) if (cid !== id && circleHitsBox(c, l.box, 0)) out.push({ label: id, avatar: cid });
  return out;
}
