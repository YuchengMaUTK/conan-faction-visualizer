import { useEffect, useMemo, useRef, useState } from 'react';
import type { StoryArc } from '../types';
import { FEED_FILTERS, matchesFilter, type FeedEntry, type FeedFilter, type FeedKind } from '../engines/feed';
import { arcAt, subArcAt } from '../engines/arcs';

export type { FeedKind };
export type FeedItem = Pick<FeedEntry, 'id' | 'index' | 'title' | 'kind' | 'entityId' | 'personaId'> & Partial<Pick<FeedEntry, 'main' | 'revealedPersonaIds' | 'entityIds' | 'personaIds' | 'status'>>;

export interface EventsPanelProps {
  open: boolean;
  items: FeedItem[];
  arcs: StoryArc[];
  mode: 'episode' | 'chapter';
  current: number;
  /** only-this-person filter: the selected node */
  focus: { entityId: string; personaIds: string[]; label: string } | null;
  onClearFocus: () => void;
  onJump: (index: number) => void;
  onClose: () => void;
  /** filter chip ("主线" by default; lifted so the timeline ticks can follow it) */
  filter?: FeedFilter;
  onFilter?: (f: FeedFilter) => void;
}

const KIND_LABEL: Record<FeedKind, string> = { reveal: '揭晓', death: '死亡', join: '登场', cp: '情感', relation: '关系', event: '剧情' };

/**
 * 大事记: key events grouped by story arc, on the right of the graph (collapsible).
 * Follows the capsule timeline — the list scrolls to the current point, later events are greyed —
 * and clicking an event moves the pill there. Only events within the viewer's spoiler progress
 * are passed in.
 */
export default function EventsPanel(p: EventsPanelProps) {
  // controlled by the app (so the timeline ticks follow it); uncontrolled fallback for standalone use
  const [local, setLocal] = useState<FeedFilter>('main');
  const filter: FeedFilter = p.filter ?? local;
  const setFilter = (f: FeedFilter) => (p.onFilter ? p.onFilter(f) : setLocal(f));
  const listRef = useRef<HTMLDivElement>(null);
  const unit = p.mode === 'episode' ? '集' : '话';

  const shown = useMemo(
    () =>
      p.items.filter((it) => {
        // items without `main` (older callers) count as main
        if (!matchesFilter({ kind: it.kind, main: it.main ?? true }, filter)) return false;
        if (p.focus && it.entityIds) {
          // a relationship change: shown for either person (only if that identity is the one drawn)
          const i = it.entityIds.indexOf(p.focus.entityId);
          if (i < 0 || !p.focus.personaIds.includes(it.personaIds![i])) return false;
        } else if (p.focus) {
          if (it.entityId !== p.focus.entityId) return false;
          if (it.personaId && !p.focus.personaIds.includes(it.personaId)) return false;
        }
        return true;
      }),
    [p.items, filter, p.focus]
  );

  // level-1 arcs are the section titles, level-2 sub-arcs the sub-headings inside them
  const groups = useMemo(() => {
    const out: { arc: StoryArc | null; items: { it: FeedItem; sub: StoryArc | null; subStart: boolean }[] }[] = [];
    for (const it of shown) {
      const arc = arcAt(p.arcs, p.mode, it.index) ?? null;
      const sub = subArcAt(p.arcs, p.mode, it.index) ?? null;
      let last = out[out.length - 1];
      if (!last || last.arc?.id !== arc?.id) { last = { arc, items: [] }; out.push(last); }
      const prev = last.items[last.items.length - 1];
      last.items.push({ it, sub, subStart: !!sub && prev?.sub?.id !== sub.id });
    }
    return out;
  }, [shown, p.arcs, p.mode]);

  // the item at (or last before) the current point
  const nowId = useMemo(() => {
    let id: string | null = null;
    for (const it of shown) if (it.index <= p.current) id = it.id;
    return id;
  }, [shown, p.current]);

  useEffect(() => {
    if (!p.open || !nowId || !listRef.current) return;
    const list = listRef.current;
    const el = [...list.querySelectorAll<HTMLElement>('[data-feed-id]')].find((x) => x.dataset.feedId === nowId);
    // scroll the list only (scrollIntoView would also scroll the page)
    if (el) list.scrollTo?.({ top: el.offsetTop - list.clientHeight / 2 + el.clientHeight / 2, behavior: 'smooth' });
  }, [nowId, p.open]);

  return (
    <aside className={`events-panel${p.open ? ' is-open' : ''}`} aria-hidden={!p.open} aria-label="大事记" data-testid="events-panel">
      <div className="feed-head">
        <div>
          <h2>大事记</h2>
          <p className="muted small">按篇章排列 · 跟随药丸 · 灰色是还没到的</p>
        </div>
        <button className="card-close" onClick={p.onClose} aria-label="收起大事记">×</button>
      </div>
      <div className="feed-chips">
        {FEED_FILTERS.map((f) => (
          <button key={f.key} className={`chip${filter === f.key ? ' on' : ''}`} onClick={() => setFilter(f.key)} data-testid={`feed-filter-${f.key}`}>{f.label}</button>
        ))}
        {p.focus && (
          <button className="chip on chip-focus" onClick={p.onClearFocus} title="取消人物筛选">只看：{p.focus.label} ✕</button>
        )}
      </div>
      <div className="feed-list" ref={listRef}>
        {groups.length === 0 && <p className="muted small">进度内没有符合条件的事件</p>}
        {groups.map((g, gi) => (
          <section key={`${g.arc?.id ?? 'none'}-${gi}`}>
            <h3 className="feed-arc">— {g.arc?.name ?? '序章'} —</h3>
            {g.items.map(({ it, sub, subStart }) => [
              subStart && sub ? <h4 key={`sub-${sub.id}-${it.id}`} className="feed-subarc" data-testid="feed-subarc">{sub.name}</h4> : null,
              <button
                key={it.id}
                data-feed-id={it.id}
                className={`feed-ev${it.id === nowId ? ' is-now' : ''}${it.index > p.current ? ' is-future' : ''}`}
                onClick={() => p.onJump(it.index)}
                title="跳到这个时间点"
              >
                <span className="feed-no">{it.index} {unit}</span>
                <span className="feed-t">
                  <i className={`feed-tag tag-${it.kind}`}>{KIND_LABEL[it.kind]}</i>
                  {it.status && <b className="feed-status" data-testid="feed-status">{it.status}</b>}
                  {it.title}
                </span>
              </button>,
            ])}
          </section>
        ))}
      </div>
    </aside>
  );
}
