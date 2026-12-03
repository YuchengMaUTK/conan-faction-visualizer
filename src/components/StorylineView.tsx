import { useEffect, useMemo, useRef, useState } from 'react';
import type { StoryArc } from '../types';
import type { StoryLine, StoryMarker } from '../engines/storyline';

export interface StorylineViewProps {
  lines: StoryLine[];
  arcs: StoryArc[];
  mode: 'episode' | 'chapter';
  total: number;
  limit: number;
  current: number;
  onPick: (entityId: string) => void;
  onJump: (index: number) => void;
}

const TONE: Record<StoryLine['tone'], string> = { red: 'var(--c-red-soft)', black: 'var(--c-steel)', mole: 'var(--c-gold)' };
const MARK_GLYPH: Record<StoryMarker['type'], string> = { JOIN: '●', EXPOSED: '◆', DEFECT: '▲', DEATH: '✕', FAKE_DEATH: '✕', LEAVE: '○', REVEAL: '◇' };

export default function StorylineView({ lines, arcs, mode, total, limit, current, onPick, onJump }: StorylineViewProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(1100);
  const [availH, setAvailH] = useState(700);
  const [hover, setHover] = useState<string | null>(null);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => { setW(Math.max(360, el.clientWidth)); setAvailH(el.clientHeight); });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const compact = w < 640;
  const left = compact ? 44 : 70;
  const right = compact ? 70 : 130;
  const top = 26;

  // lanes per band, in order of first appearance
  const layout = useMemo(() => {
    const red = lines.filter((l) => l.points[l.points.length - 1].band === 'RED');
    const black = lines.filter((l) => l.points[l.points.length - 1].band === 'BLACK');
    // lines that live in both bands get a lane in each
    const laneOf = new Map<string, { RED: number; BLACK: number }>();
    let r = 0, b = 0;
    for (const l of lines) {
      const bands = new Set(l.points.map((p) => p.band));
      laneOf.set(l.entityId, { RED: bands.has('RED') ? r++ : -1, BLACK: bands.has('BLACK') ? b++ : -1 });
    }
    return { laneOf, redCount: Math.max(r, 1), blackCount: Math.max(b, 1), red, black };
  }, [lines]);

  const gap = compact ? 26 : 34;
  // fit all lanes into the visible height when possible (13–17px per lane), scroll otherwise
  const lane = Math.max(compact ? 11 : 13, Math.min(17, Math.floor((availH - 150 - gap) / (layout.redCount + layout.blackCount))));
  const bandH = { RED: layout.redCount * lane + 24, BLACK: layout.blackCount * lane + 24 };
  const y0 = { RED: top, BLACK: top + bandH.RED + gap };
  const h = y0.BLACK + bandH.BLACK + 46;
  const x = (i: number) => left + ((i - 1) / Math.max(1, total - 1)) * (w - left - right);
  const yOf = (l: StoryLine, band: 'RED' | 'BLACK') => {
    const ln = layout.laneOf.get(l.entityId)![band];
    return y0[band] + 14 + Math.max(0, ln) * lane;
  };

  const pathOf = (l: StoryLine) => {
    let d = '';
    l.points.forEach((p, i) => {
      const px = x(p.x), py = yOf(l, p.band);
      if (i === 0) d += `M${px},${py}`;
      else {
        const prev = l.points[i - 1];
        const ppx = Math.max(x(prev.x), px - 26), ppy = yOf(l, prev.band);
        d += ` H${ppx} C${ppx + 13},${ppy} ${px - 13},${py} ${px},${py}`;
      }
    });
    d += ` H${x(l.end)}`;
    return d;
  };

  // arc labels on two rows, skipping any that would still collide
  const arcTicks = (() => {
    const sorted = arcs
      .map((a) => ({ a, i: mode === 'episode' ? a.startEpisodeIndex : a.startChapterIndex }))
      .filter((t) => t.i <= limit)
      .sort((p, q) => p.i - q.i);
    const lastEnd = [-Infinity, -Infinity];
    return sorted.map((t) => {
      const px = left + ((t.i - 1) / Math.max(1, total - 1)) * (w - left - right);
      const width = t.a.name.length * 10 + 8;
      const row = lastEnd[0] <= px ? 0 : lastEnd[1] <= px ? 1 : -1;
      if (row >= 0) lastEnd[row] = px + width;
      return { ...t, row };
    });
  })();

  return (
    <div className="storyline" ref={wrapRef} data-testid="storyline-view">
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label="故事线：人物在正义与组织之间的走向">
        <rect x={left} y={y0.RED} width={w - left - right} height={bandH.RED} className="sl-band sl-band-red" />
        <rect x={left} y={y0.BLACK} width={w - left - right} height={bandH.BLACK} className="sl-band sl-band-black" />
        <text x={left - 10} y={y0.RED + bandH.RED / 2} className="sl-band-label red">正义</text>
        <text x={left - 10} y={y0.BLACK + bandH.BLACK / 2} className="sl-band-label black">组织</text>
        {limit < total && (
          <g>
            <rect x={x(limit)} y={top - 6} width={x(total) - x(limit)} height={h - top - 22} className="sl-locked" />
            <text x={(x(limit) + x(total)) / 2} y={top + 8} className="sl-locked-label">未看 · 防剧透</text>
          </g>
        )}
        {arcTicks.map(({ a, i, row }) => (
          <g key={a.id} className="sl-arc" onClick={() => onJump(i)}>
            <line x1={x(i)} x2={x(i)} y1={top - 6} y2={h - 30 + row * 13} />
            {row >= 0 && <text x={x(i) + 3} y={h - 20 + row * 13}>{a.name}</text>}
          </g>
        ))}
        <line x1={x(current)} x2={x(current)} y1={top - 8} y2={h - 26} className="sl-now" />

        {lines.map((l) => {
          const faded = hover && hover !== l.entityId;
          const last = l.points[l.points.length - 1];
          return (
            <g
              key={l.entityId}
              className={`sl-line tone-${l.tone}${faded ? ' is-faded' : ''}`}
              onPointerEnter={() => setHover(l.entityId)}
              onPointerLeave={() => setHover(null)}
              onClick={() => onPick(l.entityId)}
            >
              <path d={pathOf(l)} stroke={TONE[l.tone]} />
              <path d={pathOf(l)} className="sl-hit" />
              {l.markers.map((m, i) => (
                <text key={i} x={x(m.x)} y={yOf(l, m.band)} dy="0.35em" className={`sl-mark mk-${m.type}`}>
                  {MARK_GLYPH[m.type]}
                  <title>{`${l.label} · ${m.label} · ${mode === 'episode' ? '第' + m.x + '集' : '第' + m.x + '话'}`}</title>
                </text>
              ))}
              <text x={x(l.end) + 6} y={yOf(l, last.band)} dy="0.35em" className="sl-name">
                {l.label}{l.ended ? ' ✕' : ''}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="sl-legend">
        <span><b className="mk-JOIN">●</b> 登场</span>
        <span><b className="mk-REVEAL">◇</b> 身份揭晓</span>
        <span><b className="mk-EXPOSED">◆</b> 暴露</span>
        <span><b className="mk-DEFECT">▲</b> 叛逃</span>
        <span><b className="mk-DEATH">✕</b> 死亡 / 假死</span>
        <span><i className="sw sw-mole" /> 卧底 · 双面</span>
      </p>
    </div>
  );
}
