import { useMemo, useRef, useState } from 'react';
import type { StoryArc } from '../types';
import { arcAt, arcsOf, subArcAt } from '../engines/arcs';

export { arcAt };

export interface TimelineEvent {
  index: number;
  title: string;
  kind: 'event' | 'death' | 'reveal' | 'exposed' | 'cp' | 'relation';
}

export interface CapsuleTimelineProps {
  mode: 'episode' | 'chapter';
  current: number;
  total: number;
  /** furthest index allowed by the spoiler guard */
  limit: number;
  events: TimelineEvent[];
  arcs: StoryArc[];
  playing: boolean;
  speed: number;
  progressLabel: string;
  onChange: (index: number) => void;
  onModeChange: (mode: 'episode' | 'chapter') => void;
  onPlayToggle: () => void;
  onSpeedChange: (s: number) => void;
  onOpenSpoiler: () => void;
}

const SPEEDS = [0.5, 1, 2, 4];

export default function CapsuleTimeline({
  mode,
  current,
  total,
  limit,
  events,
  arcs,
  playing,
  speed,
  progressLabel,
  onChange,
  onModeChange,
  onPlayToggle,
  onSpeedChange,
  onOpenSpoiler,
}: CapsuleTimelineProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{ pct: number; text: string } | null>(null);
  const pct = (i: number) => ((Math.min(Math.max(i, 1), total) - 1) / Math.max(1, total - 1)) * 100;
  const unit = mode === 'episode' ? '集' : '话';
  const arc = arcAt(arcs, mode, current);
  const sub = subArcAt(arcs, mode, current);

  // level-1 arc labels only, thinned so they never overlap (level-2 sub-arcs go in the bubble)
  const arcMarks = useMemo(() => {
    const out: { id: string; name: string; p: number }[] = [];
    let last = -100;
    for (const a of arcsOf(arcs, mode, 1)) {
      const i = a.start;
      if (i > limit) continue;
      const p = pct(i);
      if (p - last < 7.5) continue;
      out.push({ id: a.id, name: a.name, p });
      last = p;
    }
    return out;
  }, [arcs, mode, limit, total]); // eslint-disable-line react-hooks/exhaustive-deps

  const eventsByIndex = useMemo(() => {
    const m = new Map<number, TimelineEvent[]>();
    for (const e of events) m.set(e.index, [...(m.get(e.index) ?? []), e]);
    return m;
  }, [events]);

  const pickFromPointer = (clientX: number) => {
    const r = trackRef.current!.getBoundingClientRect();
    const t = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    return Math.round(1 + t * (total - 1));
  };

  return (
    <section className="capsule-timeline" data-testid="timeline-slider" aria-label="APTX 4869 时间轴">
      <button
        className={`play-btn${playing ? ' is-playing' : ''}`}
        onClick={onPlayToggle}
        aria-label={playing ? '暂停' : '播放关键事件'}
        title={playing ? '暂停' : '按关键事件自动播放'}
        data-testid="play-btn"
      >
        {playing ? (
          <svg viewBox="0 0 20 20" width="16" height="16"><rect x="4" y="3" width="4" height="14" rx="1" /><rect x="12" y="3" width="4" height="14" rx="1" /></svg>
        ) : (
          <svg viewBox="0 0 20 20" width="16" height="16"><path d="M5 3 L17 10 L5 17 Z" /></svg>
        )}
      </button>

      <div className="tl-body">
        <div className="tl-top">
          <div className="tl-controls">
            <div className="seg" role="group" aria-label="时间轴单位">
              <button className={mode === 'episode' ? 'on' : ''} onClick={() => onModeChange('episode')} data-testid="mode-btn-episode">动画集数</button>
              <button className={mode === 'chapter' ? 'on' : ''} onClick={() => onModeChange('chapter')} data-testid="mode-btn-chapter">漫画话数</button>
            </div>
            <label className="speed">
              <span>速度</span>
              <select value={speed} onChange={(e) => onSpeedChange(Number(e.target.value))} aria-label="播放速度">
                {SPEEDS.map((s) => <option key={s} value={s}>{s}×</option>)}
              </select>
            </label>
            <button className="spoiler-chip" onClick={onOpenSpoiler} data-testid="spoiler-chip" title="防剧透：设置看到的进度">
              <span className="lock" aria-hidden>◐</span> {progressLabel}
            </button>
          </div>
        </div>

        <div
          className={`tl-track${playing ? ' is-playing' : ''}${hover ? ' is-hovering' : ''}`}
          ref={trackRef}
          onPointerDown={(e) => {
            trackRef.current?.setPointerCapture?.(e.pointerId);
            onChange(Math.min(limit, pickFromPointer(e.clientX)));
          }}
          onPointerMove={(e) => {
            const i = pickFromPointer(e.clientX);
            if (e.buttons === 1) onChange(Math.min(limit, i));
            const ev = eventsByIndex.get(i);
            const hs = i <= limit ? subArcAt(arcs, mode, i) : undefined;
            setHover({ pct: pct(i), text: `第 ${i} ${unit}${hs ? ` · 「${hs.name}」` : ''}${i > limit ? ' · 超出你的进度' : ev ? ' · ' + ev.map((x) => x.title).join('；') : ''}` });
          }}
          onPointerLeave={() => setHover(null)}
        >
          {/* bubble above the pill: current episode / chapter and arc */}
          <div className="tl-bubble" style={{ left: `clamp(var(--bubble-half), ${pct(current)}%, calc(100% - var(--bubble-half)))` }} data-testid="timeline-now">
            第 {current} {unit}
            {arc && <em> · {arc.name}</em>}
          </div>
          {/* level-2 sub-arc: a subtitle above the bubble while the point is inside it */}
          {sub && (
            <div className="tl-bubble-sub" style={{ left: `clamp(var(--bubble-half), ${pct(current)}%, calc(100% - var(--bubble-half)))` }} data-testid="timeline-subarc">
              {sub.name}
            </div>
          )}
          <div className="tl-bubble-tip" style={{ left: `${pct(current)}%` }} aria-hidden />

          <div className="tl-line" aria-hidden>
            <div className="tl-done" style={{ width: `${pct(current)}%` }} />
            {limit < total && <div className="tl-locked" style={{ left: `${pct(limit)}%` }} title="超出你的观看进度（防剧透）" />}
          </div>
          {events.map((e, i) => (
            <button
              key={`${e.index}-${i}`}
              className={`tl-mark ${e.kind === 'reveal' ? 'tl-dot' : 'tl-tick'} tick-${e.kind}${e.index <= current ? ' is-past' : ''}`}
              style={{ left: `${pct(e.index)}%` }}
              onPointerDown={(ev) => { ev.stopPropagation(); onChange(e.index); }}
              aria-label={`第 ${e.index} ${unit}：${e.title}`}
              tabIndex={-1}
            />
          ))}
          {/* the APTX 4869 pill is the handle: left red, right white, seam + highlight; wobbles while playing */}
          <div
            className="tl-pill"
            style={{ left: `${pct(current)}%` }}
            data-testid="timeline-pill"
            onPointerDown={(e) => {
              // grabbing the pill must not jump the time point; dragging is handled by the track
              e.stopPropagation();
              trackRef.current?.setPointerCapture?.(e.pointerId);
            }}
            aria-hidden
          >
            <span className="tl-pill-glow" />
            <svg viewBox="0 0 60 30" className="tl-pill-svg">
              <defs>
                <linearGradient id="aptx-red" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#ff5b6b" /><stop offset=".55" stopColor="#d21f35" /><stop offset="1" stopColor="#8e0f20" />
                </linearGradient>
                <linearGradient id="aptx-white" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#ffffff" /><stop offset=".6" stopColor="#e9e5dc" /><stop offset="1" stopColor="#b9b3a6" />
                </linearGradient>
              </defs>
              <path d="M15 1 h15 v28 h-15 a14 14 0 0 1 0 -28 z" fill="url(#aptx-red)" />
              <path d="M30 1 h15 a14 14 0 0 1 0 28 h-15 z" fill="url(#aptx-white)" />
              <line x1="30" y1="1" x2="30" y2="29" stroke="#7a1420" strokeWidth="1.5" />
              <path d="M8 8 q9 -5 19 -4" stroke="#fff" strokeOpacity=".7" strokeWidth="2.6" fill="none" strokeLinecap="round" />
              <path d="M35 6 q8 -2 13 0" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" />
            </svg>
          </div>
          <input
            type="range"
            className="sr-only"
            min={1}
            max={total}
            value={current}
            onChange={(e) => onChange(Math.min(limit, Number(e.target.value)))}
            aria-label="时间点"
            data-testid="timeline-range"
          />
          {hover && <div className="tl-hover" style={{ left: `${Math.min(88, Math.max(12, hover.pct))}%` }}>{hover.text}</div>}
        </div>

        <div className="tl-arcs" aria-hidden>
          {arcMarks.map((a) => (
            <span key={a.id} style={{ left: `${a.p}%` }}>{a.name}</span>
          ))}
        </div>
      </div>
    </section>
  );
}
