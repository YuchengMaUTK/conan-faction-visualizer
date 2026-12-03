import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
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
import type { Scene, SceneNode, SceneEdge } from '../engines/scene';
import { OUTER_ANCHOR, ZONE_ANCHOR, ZONE_BOUNDS, ZONE_Y_BAND, sideOf } from '../engines/scene';
import { CANON_LABEL } from '../engines/labels';
import type { CoAppearancePair } from '../engines/co-appearance';

const BASE_URL = import.meta.env.BASE_URL ?? '/';

interface SimNode extends SimulationNodeDatum {
  id: string;
  r: number;
  node: SceneNode;
}

type SimLink = SimulationLinkDatum<SimNode> & { kind: 'rel' | 'co'; weight: number; cross?: boolean };

export interface RedBlackGraphProps {
  scene: Scene;
  coPairs: CoAppearancePair[];
  showCoAppearance: boolean;
  selectedId: string | null;
  hoveredId: string | null;
  onHover: (id: string | null) => void;
  onNodeClick: (node: SceneNode) => void;
  onBackgroundClick: () => void;
  /** search hits: when set, every other node is faded */
  highlightIds?: ReadonlySet<string> | null;
  /** nodes pulled together (a selected group, or a person and their direct relations) */
  clusterIds?: ReadonlySet<string> | null;
}

const RING: Record<string, string> = {
  RED: 'var(--c-red)',
  BLACK: 'var(--c-steel)',
  OTHER: 'var(--c-neutral)',
  DUAL: 'var(--c-gold)',
};

function avatarUrl(a?: string) {
  if (!a) return undefined;
  return a.startsWith('http') ? a : `${BASE_URL}${a}`;
}

function radiusFor(n: SceneNode, min: number, max: number, compact: boolean): number {
  // supporting characters: small dots on the outer ring of their zone
  if (!n.isMain) return compact ? 4.5 : 7;
  const t = max === min ? 0.5 : Math.sqrt((n.appearances - min) / (max - min));
  const r = (compact ? 7 : 12) + t * (compact ? 11 : 22);
  return n.zone === 'middle' ? Math.max(r, compact ? 14 : 22) : r;
}

/** Edge path with a gentle curve. */
function edgePath(a: SimNode, b: SimNode, bend = 0.12): string {
  const x1 = a.x ?? 0, y1 = a.y ?? 0, x2 = b.x ?? 0, y2 = b.y ?? 0;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const dx = x2 - x1, dy = y2 - y1;
  return `M${x1},${y1} Q${mx - dy * bend},${my + dx * bend} ${x2},${y2}`;
}

export default function RedBlackGraph({
  scene,
  coPairs,
  showCoAppearance,
  selectedId,
  hoveredId,
  onHover,
  onNodeClick,
  onBackgroundClick,
  highlightIds,
  clusterIds,
}: RedBlackGraphProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 1000, h: 560 });
  const simRef = useRef<Simulation<SimNode, SimLink> | null>(null);
  const nodesRef = useRef(new Map<string, SimNode>());
  const [, setTick] = useState(0);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const dragRef = useRef<{ kind: 'pan' | 'node'; id?: string; sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);
  const compact = size.w < 640;

  // --- size ---
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setSize({ w: Math.round(r.width), h: Math.round(r.height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // entity id -> node ids, to map co-appearance pairs (entity level) to drawn nodes
  const nodesByEntity = useMemo(() => {
    const m = new Map<string, SceneNode[]>();
    for (const n of scene.nodes) m.set(n.entityId, [...(m.get(n.entityId) ?? []), n]);
    return m;
  }, [scene.nodes]);

  /** co-appearance edges between drawn nodes: one per entity pair, between their biggest nodes */
  const coEdges = useMemo(() => {
    const pick = (eid: string) => {
      const ns = nodesByEntity.get(eid);
      if (!ns) return undefined;
      return ns.find((n) => n.kind === 'entity') ?? ns[0];
    };
    const maxCount = Math.max(1, ...coPairs.map((p) => p.count));
    const out: { id: string; source: string; target: string; w: number; count: number; sameSide: boolean }[] = [];
    for (const p of coPairs) {
      const a = pick(p.a), b = pick(p.b);
      if (!a || !b || a.id === b.id) continue;
      const side = (z: string) => (z === 'red' || z === 'other' ? 'L' : z === 'middle' ? 'M' : 'R');
      out.push({ id: `co:${a.id}|${b.id}`, source: a.id, target: b.id, w: p.count / maxCount, count: p.count, sameSide: side(a.zone) === side(b.zone) });
    }
    return out;
  }, [coPairs, nodesByEntity]);

  // --- simulation (rebuilt when the scene changes; positions persist by id) ---
  useEffect(() => {
    const { w, h } = size;
    const prev = nodesRef.current;
    const next = new Map<string, SimNode>();
    // node size is normalised per side, so the org side is not dwarfed by the cast of the main story
    const range = new Map<string, [number, number]>();
    for (const n of scene.nodes) {
      const k = sideOf(n.zone);
      const [lo, hi] = range.get(k) ?? [Infinity, -Infinity];
      range.set(k, [Math.min(lo, n.appearances), Math.max(hi, n.appearances)]);
    }
    // where did a node come from? (flip merges personas into an entity node and vice versa)
    const prevByEntity = new Map<string, SimNode[]>();
    for (const sn of prev.values()) prevByEntity.set(sn.node.entityId, [...(prevByEntity.get(sn.node.entityId) ?? []), sn]);

    for (const n of scene.nodes) {
      const [min, max] = range.get(sideOf(n.zone))!;
      const r = radiusFor(n, min, max, compact);
      const old = prev.get(n.id);
      if (old) {
        old.node = n;
        old.r = r;
        next.set(n.id, old);
        continue;
      }
      const siblings = prevByEntity.get(n.entityId);
      let x: number, y: number;
      if (siblings && siblings.length) {
        x = siblings.reduce((s, v) => s + (v.x ?? 0), 0) / siblings.length;
        y = siblings.reduce((s, v) => s + (v.y ?? 0), 0) / siblings.length;
      } else {
        x = (n.isMain ? ZONE_ANCHOR : OUTER_ANCHOR)[n.zone] * w + (Math.random() - 0.5) * w * 0.12;
        y = h / 2 + (Math.random() - 0.5) * h * 0.6;
      }
      next.set(n.id, { id: n.id, r, node: n, x, y });
    }
    nodesRef.current = next;
    const simNodes = [...next.values()];

    const links: SimLink[] = scene.edges.map((e) => ({ source: e.source, target: e.target, kind: 'rel', weight: 1, cross: e.cross }));
    // co-appearance pulls only inside one side: never moves a node across the divider
    for (const c of coEdges) if (c.sameSide) links.push({ source: c.source, target: c.target, kind: 'co', weight: c.w });

    simRef.current?.stop();
    const padTop = compact ? 58 : 76; // zone titles + group chips
    const padBottom = compact ? 22 : 26;
    const side = compact ? 10 : 14; // safe margin left/right (labels are clamped separately)
    // the few people in the middle band are spread evenly down the divider
    const middle = simNodes.filter((d) => d.node.zone === 'middle').sort((a, b) => a.node.entityId.localeCompare(b.node.entityId));
    const slotY = new Map<string, number>();
    // evenly spaced slots, never closer than a node diameter plus its label
    const minGap = Math.max(...middle.map((d) => d.r * 2 + 22), 0);
    const span = Math.max(h - padTop - padBottom - 60, minGap * middle.length);
    middle.forEach((d, i) => slotY.set(d.id, padTop + 30 + ((i + 0.5) / middle.length) * span));
    const yBand = (d: SimNode): [number, number] => {
      const b = ZONE_Y_BAND[d.node.zone];
      const lo = padTop + d.r, hi = h - padBottom - d.r - 14;
      if (!b) return [lo, hi];
      return [Math.max(lo, b[0] * h + padTop * 0.5 + d.r), Math.min(hi, b[1] * h - d.r)];
    };
    const sim = forceSimulation<SimNode, SimLink>(simNodes)
      .force('x', forceX<SimNode>((d) => (d.node.isMain ? ZONE_ANCHOR : OUTER_ANCHOR)[d.node.zone] * w).strength((d) => (d.node.zone === 'middle' ? 0.8 : d.node.isMain ? 0.1 : 0.25)))
      .force('y', forceY<SimNode>((d) => slotY.get(d.id) ?? (yBand(d)[0] + yBand(d)[1]) / 2).strength((d) => (d.node.zone === 'middle' ? 0.5 : 0.06)))
      .force('charge', forceManyBody<SimNode>().strength((d) => (d.node.isMain ? -(compact ? 30 : 60) - d.r * (compact ? 3 : 6) : compact ? -8 : -14)))
      .force('collide', forceCollide<SimNode>((d) => d.r + (d.node.isMain ? (compact ? 5 : 9) : 3)).iterations(2))
      .force(
        'link',
        forceLink<SimNode, SimLink>(links)
          .id((d) => d.id)
          .distance((l) => (l.kind === 'co' ? 60 : compact ? 50 : 80))
          .strength((l) => (l.kind === 'co' ? 0.02 + 0.1 * l.weight : l.cross ? 0.004 : 0.06))
      )
      .force('cluster', (alpha: number) => {
        // pull a selected group / a person's relations towards their centre (zone bounds still apply)
        if (!clusterIds || clusterIds.size < 2) return;
        const ms = simNodes.filter((d) => clusterIds.has(d.id));
        if (ms.length < 2) return;
        const cx = ms.reduce((a, d) => a + (d.x ?? 0), 0) / ms.length;
        const cy = ms.reduce((a, d) => a + (d.y ?? 0), 0) / ms.length;
        // a group (no selected person among them) is pulled harder than a person's relations
        const pull = selectedId && clusterIds.has(selectedId) ? 0.06 : 0.2;
        for (const d of ms) {
          d.vx = (d.vx ?? 0) + (cx - (d.x ?? 0)) * pull * alpha;
          d.vy = (d.vy ?? 0) + (cy - (d.y ?? 0)) * pull * alpha;
        }
      })
      .force('bounds', () => {
        for (const d of simNodes) {
          const [lo, hi] = ZONE_BOUNDS[d.node.zone];
          const minX = Math.max(lo * w, side) + d.r, maxX = Math.min(hi * w, w - side) - d.r;
          if (d.x! < minX) { d.x = minX; d.vx = Math.abs(d.vx ?? 0) * 0.3; }
          if (d.x! > maxX) { d.x = maxX; d.vx = -Math.abs(d.vx ?? 0) * 0.3; }
          const [minY, maxY] = yBand(d);
          if (d.y! < minY) d.y = minY;
          if (d.y! > maxY) d.y = maxY;
          // middle-band nodes stay within reach of their slot so they never overlap
          const slot = slotY.get(d.id);
          if (slot !== undefined) {
            const lim = Math.max(4, minGap / 2 - d.r - 6);
            if (d.y! < slot - lim) d.y = slot - lim;
            if (d.y! > slot + lim) d.y = slot + lim;
          }
        }
      })
      .alpha(prev.size ? 0.6 : 1)
      .alphaDecay(0.035);
    let raf = 0;
    sim.on('tick', () => {
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; setTick((t) => t + 1); });
    });
    simRef.current = sim;
    return () => { sim.stop(); cancelAnimationFrame(raf); };
  }, [scene, coEdges, size, compact, clusterIds]); // eslint-disable-line react-hooks/exhaustive-deps

  // --- neighbourhood for hover / selection highlight ---
  const focusId = hoveredId ?? selectedId;
  const neighbours = useMemo(() => {
    if (!focusId) return highlightIds && highlightIds.size ? new Set(highlightIds) : null;
    const s = new Set<string>([focusId]);
    for (const e of scene.edges) {
      if (e.source === focusId) s.add(e.target);
      if (e.target === focusId) s.add(e.source);
    }
    return s;
  }, [focusId, scene.edges, highlightIds]);

  // --- pan / zoom / drag ---
  const toLocal = useCallback((cx: number, cy: number) => {
    const r = wrapRef.current!.getBoundingClientRect();
    return { x: (cx - r.left - view.x) / view.k, y: (cy - r.top - view.y) / view.k };
  }, [view]);

  const onWheel = (e: React.WheelEvent) => {
    const r = wrapRef.current!.getBoundingClientRect();
    const px = e.clientX - r.left, py = e.clientY - r.top;
    const k = Math.min(3, Math.max(0.5, view.k * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
    setView({ k, x: px - ((px - view.x) / view.k) * k, y: py - ((py - view.y) / view.k) * k });
  };

  const onPointerDown = (e: React.PointerEvent, id?: string) => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    if (id) {
      const n = nodesRef.current.get(id);
      dragRef.current = { kind: 'node', id, sx: e.clientX, sy: e.clientY, ox: n?.x ?? 0, oy: n?.y ?? 0, moved: false };
    } else {
      dragRef.current = { kind: 'pan', sx: e.clientX, sy: e.clientY, ox: view.x, oy: view.y, moved: false };
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
    if (!d.moved) return;
    if (d.kind === 'pan') setView((v) => ({ ...v, x: d.ox + dx, y: d.oy + dy }));
    else if (d.id) {
      const n = nodesRef.current.get(d.id);
      if (!n) return;
      const p = toLocal(e.clientX, e.clientY);
      n.fx = p.x; n.fy = p.y;
      simRef.current?.alphaTarget(0.2).restart();
    }
  };
  const onPointerUp = () => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d) return;
    if (d.kind === 'node' && d.id) {
      const n = nodesRef.current.get(d.id);
      if (n) { n.fx = null; n.fy = null; }
      simRef.current?.alphaTarget(0);
      if (!d.moved && n) onNodeClick(n.node);
    } else if (d.kind === 'pan' && !d.moved) {
      onBackgroundClick();
    }
  };

  const sims = nodesRef.current;
  const labelRank = compact ? 4 : 8;
  const { w, h } = size;

  // greedy label placement: focus first, then the mole band, neighbours, big names; skip collisions
  const labelPos = (() => {
    const out = new Map<string, { x: number; y: number }>();
    const boxes: [number, number, number, number][] = [];
    const k = view.k;
    const minX = (4 - view.x) / k, maxX = (w - 4 - view.x) / k;
    const fs = compact ? 10.5 : 11;
    const cands = scene.nodes
      .map((n) => {
        const sn = sims.get(n.id);
        if (!sn || sn.x === undefined || sn.y === undefined) return null;
        const isFocus = n.id === selectedId || n.id === hoveredId;
        const wanted = isFocus || (neighbours ? neighbours.has(n.id) : n.isMain && (n.rank < labelRank || n.zone === 'middle' || n.silhouette));
        if (!wanted) return null;
        const prio = isFocus ? 0 : n.zone === 'middle' || n.silhouette ? 1 : neighbours ? 2 : 3 + n.rank / 100;
        return { n, sn, isFocus, prio };
      })
      .filter((c): c is NonNullable<typeof c> => !!c)
      .sort((a, b) => a.prio - b.prio);
    // other nodes are obstacles too, so a label never sits on top of someone's avatar
    const circles = scene.nodes
      .map((n) => sims.get(n.id))
      .filter((c): c is SimNode => !!c && c.x !== undefined && c.y !== undefined);
    const hitsNode = (box: [number, number, number, number], self: string) =>
      circles.some((c) => {
        if (c.id === self) return false;
        const cx = Math.max(box[0], Math.min(c.x!, box[2]));
        const cy = Math.max(box[1], Math.min(c.y!, box[3]));
        return (cx - c.x!) ** 2 + (cy - c.y!) ** 2 < (c.r - 1) ** 2;
      });
    for (const { n, sn, isFocus } of cands) {
      const half = (n.label.length * fs) / 2 + 2;
      const x = Math.min(Math.max(sn.x!, minX + half), maxX - half);
      // try below the node first, then above it
      let placed: { y: number; box: [number, number, number, number] } | null = null;
      for (const y of [sn.y! + sn.r + 13, sn.y! - sn.r - 5]) {
        const box: [number, number, number, number] = [x - half, y - fs, x + half, y + 3];
        const topLimit = ((compact ? 52 : 62) - view.y) / k; // keep clear of the zone titles and group chips
        const hit =
          box[1] < topLimit ||
          boxes.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]) ||
          // the two biggest names per side may overlap a small neighbour's avatar rather than vanish
          (n.zone !== 'middle' && (n.rank >= 2 || n.zone === 'other') && hitsNode(box, n.id));
        if (!hit || isFocus) { placed = { y, box }; break; }
      }
      if (!placed) continue;
      const y = placed.y;
      boxes.push(placed.box);
      out.set(n.id, { x: x - sn.x!, y: y - sn.y! });
    }
    return out;
  })(); // recomputed every render (positions move every tick)

  // edge labels: always for a hovered node; for a selected node only when it has few relations
  // (the person card lists them all, so a hub like Furuya does not turn into a pile of text)
  // without a focused person, a highlighted set (group chip / search) lights the lines inside it
  const inSet = (e: SceneEdge) => !focusId && !!highlightIds && highlightIds.has(e.source) && highlightIds.has(e.target);
  const focusEdgeCount = focusId
    ? scene.edges.filter((e) => e.source === focusId || e.target === focusId).length
    : scene.edges.filter(inSet).length;
  const showEdgeLabels = !!hoveredId || focusEdgeCount <= 6;
  const renderEdge = (e: SceneEdge) => {
    const a = sims.get(e.source), b = sims.get(e.target);
    if (!a || !b) return null;
    const active = neighbours ? neighbours.has(e.source) && neighbours.has(e.target) && (e.source === focusId || e.target === focusId || inSet(e)) : false;
    const faded = neighbours && !active;
    const tone = e.cross ? 'cross' : a.node.zone === 'other' || b.node.zone === 'other' ? 'neutral' : a.node.zone === 'red' ? 'red' : 'black';
    return (
      <g key={e.id} className={`edge edge-${tone}${active ? ' is-active' : ''}${faded ? ' is-faded' : ''}`}>
        <path d={edgePath(a, b)} />
        {active && showEdgeLabels && (
          <text x={((a.x ?? 0) + (b.x ?? 0)) / 2} y={((a.y ?? 0) + (b.y ?? 0)) / 2 - 4} className="edge-label">
            {e.label}
          </text>
        )}
      </g>
    );
  };

  return (
    <div
      ref={wrapRef}
      className="rb-graph"
      data-testid="red-black-graph"
      onWheel={onWheel}
      onPointerDown={(e) => onPointerDown(e)}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={() => { if (dragRef.current?.kind === 'pan') dragRef.current = null; }}
    >
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label="红黑阵营关系图">
        <defs>
          <clipPath id="rb-clip" clipPathUnits="objectBoundingBox">
            <circle cx="0.5" cy="0.5" r="0.5" />
          </clipPath>
          <filter id="rb-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {/* zones */}
        <g className="zones" aria-hidden>
          <rect x={w * 0.455} y={0} width={w * 0.09} height={h} className="zone-band" />
          <line x1={w / 2} y1={compact ? 24 : 30} x2={w / 2} y2={h - 8} className="zone-divider" />
          <text x={w * 0.24} y={compact ? 18 : 24} className="zone-label zone-label-red">正 义 阵 营</text>
          <text x={w / 2} y={compact ? 18 : 24} className="zone-label zone-label-gold">{compact ? '卧底' : '卧 底 · 双 面'}</text>
          <text x={w * 0.77} y={compact ? 18 : 24} className="zone-label zone-label-black">黑 衣 组 织</text>
        </g>

        <g transform={`translate(${view.x},${view.y}) scale(${view.k})`}>
          {showCoAppearance && (
            <g className="co-edges">
              {coEdges.map((c) => {
                const a = sims.get(c.source), b = sims.get(c.target);
                if (!a || !b) return null;
                return (
                  <line key={c.id} x1={a.x} y1={a.y} x2={b.x} y2={b.y} strokeWidth={0.5 + c.w * 1.2} strokeOpacity={0.04 + c.w * 0.11}>
                    <title>{`同框 ${c.count} ${'次'}`}</title>
                  </line>
                );
              })}
            </g>
          )}
          <g className="edges">{scene.edges.map(renderEdge)}</g>
          <g className="nodes">
            {scene.nodes.map((n) => {
              const s = sims.get(n.id);
              if (!s || s.x === undefined || s.y === undefined) return null;
              const r = s.r;
              const faded = neighbours ? !neighbours.has(n.id) : false;
              const isFocus = n.id === selectedId || n.id === hoveredId;
              const lp = labelPos.get(n.id);
              const href = avatarUrl(n.avatar);
              const ring = n.silhouette ? '#3a3a42' : RING[n.faction] ?? RING.OTHER;
              const cls = [
                'node',
                'node-enter',
                n.dimmed ? 'is-dimmed' : '',
                n.status === 'EXPOSED' ? 'is-exposed' : '',
                faded ? 'is-faded' : '',
                isFocus ? 'is-focus' : '',
                n.zone === 'middle' ? 'is-mole' : '',
                n.isMain ? '' : 'is-minor',
              ].join(' ');
              return (
                <g
                  key={n.id}
                  transform={`translate(${s.x},${s.y})`}
                  className="node-pos"
                  data-testid={`node-${n.id}`}
                  onPointerDown={(e) => onPointerDown(e, n.id)}
                  onPointerEnter={() => onHover(n.id)}
                  onPointerLeave={() => onHover(null)}
                  role="button"
                  aria-label={`${n.label}${n.fakeDead ? '（假死）' : ''}${n.canon ? `（${CANON_LABEL[n.canon] ?? n.canon}）` : ''}`}
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onNodeClick(n); }}
                >
                  <g className={cls}>
                    {n.zone === 'middle' && <circle r={r + 5} className="mole-halo" />}
                    <circle r={r} className="node-bg" />
                    {n.silhouette ? (
                      <text className="sil-q" dy="0.36em" fontSize={r * 0.95}>?</text>
                    ) : href ? (
                      <image href={href} x={-r} y={-r} width={r * 2} height={r * 2} clipPath="url(#rb-clip)" preserveAspectRatio="xMidYMid slice" className="node-img" />
                    ) : (
                      <text className="node-initial" dy="0.36em" fontSize={r * 0.8}>{n.label.charAt(0)}</text>
                    )}
                    <circle r={r} className="node-ring" stroke={ring} strokeWidth={n.zone === 'middle' ? 2.5 : n.rank < labelRank ? 2.2 : 1.6} strokeDasharray={n.silhouette ? '3 3' : undefined} />
                    {n.dimmed && <line x1={-r * 0.7} y1={-r * 0.7} x2={r * 0.7} y2={r * 0.7} className="dead-mark" />}
                    {n.canon && r >= 9 && (
                      <g className="canon-badge" transform={`translate(0,${r + 1})`} data-testid={`canon-badge-${n.id}`}>
                        <rect x={-17} y={-6} width={34} height={12} rx={6} />
                        <text dy="0.35em">{CANON_LABEL[n.canon] ?? n.canon}</text>
                      </g>
                    )}
                    {n.fakeDead && (
                      <g className="fake-badge" transform={`translate(${r * 0.72},${-r * 0.78})`} data-testid={`fake-badge-${n.id}`}>
                        <rect x={-13} y={-7} width={26} height={14} rx={7} />
                        <text dy="0.35em">假死</text>
                      </g>
                    )}
                  </g>
                  {lp && (
                    <text x={lp.x} y={lp.y} className={`node-label${n.zone === 'middle' ? ' node-label-gold' : n.zone === 'other' ? ' node-label-neutral' : ''}`}>
                      {n.label}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </g>
      </svg>
    </div>
  );
}
