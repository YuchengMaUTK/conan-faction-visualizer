import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../store';
import { useUi } from '../store/ui';
import type { TimePoint } from '../types';
import { buildScene, codenameLabel, mainLineEntityIds, snapshotStates, type SceneNode } from '../engines/scene';
import { eventIndexForMode } from '../engines/event-engine';
import { isWithinProgress, progressLimit, hasProgress } from '../engines/spoiler';
import { coAppearancePairs, type AppearancesFile } from '../engines/co-appearance';
import { cpEntries, relationshipEventsUpTo } from '../engines/cp';
import { parseUrlState, serializeUrlState } from '../engines/url-state';
import RedBlackGraph from './RedBlackGraph';
import CapsuleTimeline, { type TimelineEvent } from './CapsuleTimeline';
import PersonCard from './PersonCard';
import EventsPanel, { type FeedItem } from './EventsPanel';
import FilterDrawer from './FilterDrawer';
import SpoilerDialog from './SpoilerDialog';
import ErrorBoundary from './ErrorBoundary';

interface Props {
  dataUrl: string;
  appearancesUrl: string;
}

export default function RedBlackApp({ dataUrl, appearancesUrl }: Props) {
  const store = useStore();
  const ui = useUi();
  const {
    loadingState, loadError, dataSet, factionSnapshot, links, timelineMode, currentTimePoint,
    graphFactionFilters, spoilerProgress, selectedCharacterId, searchQuery, searchResults,
  } = store;
  const [appearances, setAppearances] = useState<AppearancesFile | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedCP, setSelectedCP] = useState<string | null>(null);
  const urlApplied = useRef(false);

  useEffect(() => { store.loadData(dataUrl); }, [dataUrl]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    fetch(appearancesUrl).then((r) => (r.ok ? r.json() : null)).then(setAppearances).catch(() => setAppearances(null));
  }, [appearancesUrl]);

  const mode: 'episode' | 'chapter' = timelineMode === 'chapter' ? 'chapter' : 'episode';
  const total = dataSet ? (mode === 'episode' ? dataSet.metadata.totalEpisodes : dataSet.metadata.totalChapters) : 1;
  const mappings = dataSet?.episodeChapterMappings ?? [];
  const limit = Math.min(total, progressLimit(spoilerProgress, mode, mappings) ?? total);
  const current = (mode === 'episode' ? currentTimePoint.episodeIndex : currentTimePoint.chapterIndex) ?? limit;
  const point: TimePoint = mode === 'episode' ? { episodeIndex: current } : { chapterIndex: current };

  // ---- URL state: read once after load, then keep in sync ----
  useEffect(() => {
    if (loadingState !== 'loaded' || !dataSet || urlApplied.current) return;
    urlApplied.current = true;
    const s = parseUrlState(window.location.search);
    ui.setFeedOpen(s.feedOpen);
    if (s.group && dataSet.groups?.some((g) => g.id === s.group)) ui.setActiveGroup(s.group);
    ui.setShowCoAppearance(s.showCoAppearance);
    for (const k of s.filtersOff) store.setGraphFactionFilter(k, false);
    if (s.time?.chapterIndex !== undefined) store.setTimelineMode('chapter');
    if (s.time) store.setTimePoint(s.time);
    if (s.selected) store.selectCharacter(s.selected);
  }, [loadingState, dataSet]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!urlApplied.current) return;
    const qs = serializeUrlState({
      // the latest point is the default: keep the plain URL clean
      time: current >= total ? undefined : point,
      selected: selectedCharacterId ?? undefined,
      group: ui.activeGroup ?? undefined,
      feedOpen: ui.feedOpen,
      showCoAppearance: ui.showCoAppearance,
      filtersOff: Object.entries(graphFactionFilters).filter(([, v]) => !v).map(([k]) => k),
    });
    const url = `${window.location.pathname}${qs}${window.location.hash}`;
    if (url !== `${window.location.pathname}${window.location.search}${window.location.hash}`) window.history.replaceState(null, '', url);
  }, [ui.feedOpen, ui.activeGroup, current, total, mode, selectedCharacterId, ui.showCoAppearance, graphFactionFilters]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- scene ----
  const scene = useMemo(() => {
    if (!dataSet || !factionSnapshot) return null;
    return buildScene(dataSet, snapshotStates(factionSnapshot), links, point, {
      factionFilters: graphFactionFilters,
    });
  }, [dataSet, factionSnapshot, links, current, mode, graphFactionFilters]); // eslint-disable-line react-hooks/exhaustive-deps

  const coPairs = useMemo(() => {
    if (!scene || !ui.showCoAppearance) return [];
    const ids = [...new Set(scene.nodes.map((n) => n.entityId))];
    return coAppearancePairs(appearances, ids, mode, current, { perNode: 3, minCount: 3 });
  }, [scene, appearances, mode, current, ui.showCoAppearance]);

  // ---- timeline events ----
  const timelineEvents: TimelineEvent[] = useMemo(() => {
    if (!dataSet) return [];
    const out: TimelineEvent[] = [];
    for (const e of dataSet.characterEvents) {
      const i = eventIndexForMode(e, mode, mappings);
      if (i === undefined || i > limit || !isWithinProgress(e, spoilerProgress, mappings)) continue;
      out.push({ index: i, title: e.description, kind: e.type === 'DEATH' ? 'death' : e.type === 'EXPOSED' || e.type === 'DEFECT' ? 'exposed' : 'event' });
    }
    for (const e of relationshipEventsUpTo(dataSet.relationshipEvents, mode === 'episode' ? { episodeIndex: limit } : { chapterIndex: limit }, spoilerProgress, mappings)) {
      out.push({ index: e.index, title: `♥ ${e.description}`, kind: 'cp' });
    }
    for (const en of dataSet.entities) for (const p of en.personas) {
      if (!p.revealedAt) continue;
      const i = eventIndexForMode(p.revealedAt, mode, mappings);
      if (i === undefined || i > limit || !isWithinProgress(p.revealedAt, spoilerProgress, mappings)) continue;
      out.push({ index: i, title: `身份揭晓：${codenameLabel(p)}`, kind: 'reveal' });
    }
    return out.sort((a, b) => a.index - b.index);
  }, [dataSet, mode, mappings, limit, spoilerProgress]);

  // ---- 大事记 feed: key events (first appearances only for main characters), reveals, CP steps ----
  const mainIds = useMemo(() => (dataSet ? mainLineEntityIds(dataSet) : new Set<string>()), [dataSet]);
  const feedItems: FeedItem[] = useMemo(() => {
    if (!dataSet) return [];
    const out: FeedItem[] = [];
    for (const e of dataSet.characterEvents) {
      if (e.type === 'JOIN' && !mainIds.has(e.entity_id)) continue;
      const i = eventIndexForMode(e, mode, mappings);
      if (i === undefined || i > limit || !isWithinProgress(e, spoilerProgress, mappings)) continue;
      const kind = e.type === 'DEATH' ? 'death' : e.type === 'JOIN' ? 'join' : e.type === 'EXPOSED' || e.type === 'DEFECT' ? 'reveal' : 'event';
      out.push({ id: e.id, index: i, title: e.description, kind, entityId: e.entity_id, personaId: e.persona_id });
    }
    for (const e of relationshipEventsUpTo(dataSet.relationshipEvents, mode === 'episode' ? { episodeIndex: limit } : { chapterIndex: limit }, spoilerProgress, mappings)) {
      out.push({ id: `cp:${e.id}`, index: e.index, title: e.description, kind: 'cp' });
    }
    for (const en of dataSet.entities) for (const p of en.personas) {
      if (!p.revealedAt) continue;
      const i = eventIndexForMode(p.revealedAt, mode, mappings);
      if (i === undefined || i > limit || !isWithinProgress(p.revealedAt, spoilerProgress, mappings)) continue;
      out.push({ id: `reveal:${p.persona_id}`, index: i, title: `身份揭晓：${codenameLabel(p)}`, kind: 'reveal', entityId: en.entity_id, personaId: p.persona_id });
    }
    return out.sort((a, b) => a.index - b.index);
  }, [dataSet, mainIds, mode, mappings, limit, spoilerProgress]);

  const stops = useMemo(() => [...new Set(timelineEvents.map((e) => e.index))], [timelineEvents]);

  const setIndex = useCallback((i: number) => {
    store.setTimePoint(mode === 'episode' ? { episodeIndex: i } : { chapterIndex: i });
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- playback through key events ----
  useEffect(() => {
    if (!ui.playing) return;
    const id = window.setInterval(() => {
      const cur = (useStore.getState().timelineMode === 'chapter' ? useStore.getState().currentTimePoint.chapterIndex : useStore.getState().currentTimePoint.episodeIndex) ?? 0;
      const next = stops.find((s) => s > cur);
      if (next === undefined) { useUi.getState().setPlaying(false); return; }
      setIndex(next);
    }, 1700 / ui.speed);
    return () => window.clearInterval(id);
  }, [ui.playing, ui.speed, stops, setIndex]);

  const togglePlay = () => {
    if (!ui.playing && stops.length && current >= stops[stops.length - 1]) setIndex(stops[0]);
    ui.setPlaying(!ui.playing);
  };

  // event caption at the current point
  const nowEvents = useMemo(() => timelineEvents.filter((e) => e.index === current), [timelineEvents, current]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // ---- selection ----
  const selectedNode: SceneNode | null = useMemo(() => {
    if (!scene || !selectedCharacterId) return null;
    return (
      scene.nodes.find((n) => n.id === selectedCharacterId) ??
      scene.nodes.find((n) => n.entityId === selectedCharacterId) ??
      scene.nodes.find((n) => n.personaIds.includes(selectedCharacterId)) ??
      null
    );
  }, [scene, selectedCharacterId]);

  const onNodeClick = (n: SceneNode) => store.selectCharacter(n.id);

  // ---- CP panel ----
  const cps = useMemo(() => {
    if (!dataSet || !scene) return [];
    const labelOf = (pid: string) => scene.nodes.find((n) => n.id === scene.personaNode.get(pid))?.label ?? pid;
    return cpEntries(dataSet, links, point, spoilerProgress, (pid) => scene.personaNode.has(pid)).map((c) => ({
      id: c.id,
      a: labelOf(c.link.source_persona_id),
      b: labelOf(c.link.target_persona_id),
      label: c.link.label.zh || c.link.label.en,
      status: c.status,
      history: c.history.map((h) => ({ index: h.index, text: h.description })),
      nodes: [scene.personaNode.get(c.link.source_persona_id)!, scene.personaNode.get(c.link.target_persona_id)!],
    }));
  }, [dataSet, scene, links, current, mode, spoilerProgress]); // eslint-disable-line react-hooks/exhaustive-deps
  const cpHighlight = useMemo(() => {
    const c = cps.find((x) => x.id === selectedCP);
    return c ? new Set(c.nodes) : null;
  }, [cps, selectedCP]);

  // search: only the personas that matched (spoiler-safe) → the nodes they are drawn as
  const searchNodes: SceneNode[] = useMemo(() => {
    if (!scene || !searchQuery.trim()) return [];
    const hits = new Set(searchResults);
    return scene.nodes.filter((n) => n.personaIds.some((p) => hits.has(p)));
  }, [scene, searchQuery, searchResults]);

  // group chip: highlight the members and pull them together
  const groups = dataSet?.groups ?? [];
  const groupNodes = useMemo(() => {
    const g = groups.find((x) => x.id === ui.activeGroup);
    if (!g || !scene) return null;
    const members = new Set(g.members);
    return new Set(scene.nodes.filter((n) => members.has(n.entityId)).map((n) => n.id));
  }, [groups, ui.activeGroup, scene]);

  const searchHits = useMemo(() => {
    if (cpHighlight) return cpHighlight;
    if (groupNodes) return groupNodes;
    if (!searchQuery.trim()) return null;
    return new Set(searchNodes.map((n) => n.id));
  }, [searchNodes, searchQuery, cpHighlight, groupNodes]);

  // clicking a person pulls their family and friends (direct relations) next to them
  const clusterIds = useMemo(() => {
    if (groupNodes) return groupNodes;
    if (!selectedNode || !scene) return null;
    const s = new Set<string>([selectedNode.id]);
    for (const e of scene.edges) {
      if (e.source === selectedNode.id) s.add(e.target);
      if (e.target === selectedNode.id) s.add(e.source);
    }
    return s.size > 1 ? s : null;
  }, [groupNodes, selectedNode, scene]);

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setToast('链接已复制，可直接分享当前视图');
    } catch {
      setToast(window.location.href);
    }
  };

  if (loadingState === 'loading' || loadingState === 'idle') {
    return <div className="rb-loading"><span className="rb-title">赤と黒</span><p>数据加载中…</p></div>;
  }
  if (loadingState === 'error' || !dataSet || !scene) {
    return (
      <div className="rb-error">
        <p>数据加载失败</p>
        <pre>{loadError}</pre>
        <button onClick={() => store.loadData(dataUrl)}>重试</button>
      </div>
    );
  }

  const progressLabel = !hasProgress(spoilerProgress)
    ? '防剧透：未设置'
    : `我看到：${[spoilerProgress.episode ? `动画第 ${spoilerProgress.episode} 集` : '', spoilerProgress.chapter ? `漫画第 ${spoilerProgress.chapter} 话` : ''].filter(Boolean).join(' / ')}`;

  return (
    <div className={`rb-app${ui.drawerOpen ? ' drawer-open' : ''}${ui.feedOpen ? ' feed-open' : ''}`}>
      <div className="grain" aria-hidden />
      <header className="rb-header">
        <div className="rb-brand">
          <h1 className="rb-title">赤と黒</h1>
          <span className="rb-sub">名侦探柯南 · 红黑阵营图</span>
        </div>
        <div className="rb-actions">
          <div className="rb-search-wrap">
            <input
              className="rb-search"
              type="search"
              placeholder="搜索人物 / 日文名 / 代号 / 别名"
              value={searchQuery}
              onChange={(e) => store.setSearchQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && searchNodes[0]) { store.selectCharacter(searchNodes[0].id); store.setSearchQuery(''); } }}
              aria-label="搜索人物"
              data-testid="search-input"
            />
            {searchQuery.trim() && (
              <ul className="search-results" data-testid="search-results">
                {searchNodes.length === 0 && <li className="muted small">当前时间点没有找到</li>}
                {searchNodes.slice(0, 8).map((n) => (
                  <li key={n.id}>
                    <button onClick={() => { store.selectCharacter(n.id); store.setSearchQuery(''); ui.setActiveGroup(null); }}>
                      {n.label}{n.codename && codenameLabel({ codename: n.codename } as never) !== n.label && <small> · {codenameLabel({ codename: n.codename } as never)}</small>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button className={`icon-btn${ui.feedOpen ? ' is-on' : ''}`} onClick={() => ui.setFeedOpen(!ui.feedOpen)} aria-expanded={ui.feedOpen} data-testid="feed-btn" title="大事记">
            <svg viewBox="0 0 20 20" width="16" height="16"><path d="M5 4h10M5 8h10M5 12h6M5 16h8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
            <span>大事记</span>
          </button>
          <button className="icon-btn" onClick={() => ui.setDrawerOpen(!ui.drawerOpen)} aria-expanded={ui.drawerOpen} data-testid="filter-btn" title="筛选">
            <svg viewBox="0 0 20 20" width="16" height="16"><path d="M3 5h14M6 10h8M8.5 15h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            <span>筛选</span>
          </button>
          <button className="icon-btn" onClick={share} title="复制分享链接" data-testid="share-btn">
            <svg viewBox="0 0 20 20" width="16" height="16"><path d="M8 12l4-4M7 9.5 5.2 11.3a2.6 2.6 0 0 0 3.6 3.6L10.6 13M13 10.5l1.8-1.8a2.6 2.6 0 0 0-3.6-3.6L9.4 7" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" /></svg>
            <span>分享</span>
          </button>
        </div>
      </header>

      <div className="rb-main">
        <FilterDrawer
          cps={cps}
          unit={mode === 'episode' ? '集' : '话'}
          selectedCP={selectedCP}
          onSelectCP={setSelectedCP}
          open={ui.drawerOpen}
          filters={graphFactionFilters}
          onFilter={store.setGraphFactionFilter}
          showCoAppearance={ui.showCoAppearance}
          onShowCoAppearance={ui.setShowCoAppearance}
          coAvailable={!!appearances}
          onClose={() => ui.setDrawerOpen(false)}
          nodeCount={scene.nodes.length}
          subKeys={[...new Set(dataSet.entities.flatMap((e) => e.personas.map((q) => q.sub_faction).filter((x): x is string => !!x)))]}
          edgeCount={scene.edges.length}
        />

        <main className="rb-stage">
          {groups.some((g) => g.quick) && (
            <nav className="group-chips" aria-label="群组" data-testid="group-chips">
              {groups.filter((g) => g.quick).map((g) => (
                <button
                  key={g.id}
                  className={`chip${ui.activeGroup === g.id ? ' on' : ''}`}
                  onClick={() => { ui.setActiveGroup(ui.activeGroup === g.id ? null : g.id); store.selectCharacter(null); setSelectedCP(null); }}
                  data-testid={`group-${g.id}`}
                >
                  {g.name.zh ?? g.name.en}
                </button>
              ))}
            </nav>
          )}
          <ErrorBoundary>
              <RedBlackGraph
                scene={scene}
                coPairs={coPairs}
                showCoAppearance={ui.showCoAppearance}
                selectedId={selectedNode?.id ?? null}
                hoveredId={ui.hoveredId}
                onHover={ui.setHovered}
                onNodeClick={onNodeClick}
                onBackgroundClick={() => { store.selectCharacter(null); ui.setActiveGroup(null); }}
                highlightIds={searchHits}
                clusterIds={clusterIds}
              />
          </ErrorBoundary>

          {nowEvents.length > 0 && (
            <div className={`event-caption${ui.playing ? ' is-live' : ''}`} key={current} data-testid="event-caption">
              <span className="when">{mode === 'episode' ? `第 ${current} 集` : `第 ${current} 话`}</span>
              <span className="what">{nowEvents.slice(0, 2).map((e) => e.title).join('；')}{nowEvents.length > 2 ? ` 等 ${nowEvents.length} 件事` : ''}</span>
            </div>
          )}

          {toast && <div className="rb-toast" role="status">{toast}</div>}

          {selectedNode && (
            <PersonCard
              node={selectedNode}
              dataSet={dataSet}
              point={point}
              mode={mode}
              progress={spoilerProgress}
              onClose={() => store.selectCharacter(null)}
              onJump={setIndex}
              onPick={(id) => store.selectCharacter(id)}
              scene={scene}
            />
          )}
        </main>

        <EventsPanel
          open={ui.feedOpen}
          items={feedItems}
          arcs={dataSet.storyArcs}
          mode={mode}
          current={current}
          focus={selectedNode ? { entityId: selectedNode.entityId, personaIds: selectedNode.personaIds, label: selectedNode.label } : null}
          onClearFocus={() => store.selectCharacter(null)}
          onJump={setIndex}
          onClose={() => ui.setFeedOpen(false)}
        />
      </div>

      <CapsuleTimeline
        mode={mode}
        current={current}
        total={total}
        limit={limit}
        events={timelineEvents}
        arcs={dataSet.storyArcs}
        playing={ui.playing}
        speed={ui.speed}
        progressLabel={progressLabel}
        onChange={setIndex}
        onModeChange={(m) => store.setTimelineMode(m)}
        onPlayToggle={togglePlay}
        onSpeedChange={ui.setSpeed}
        onOpenSpoiler={() => ui.setSpoilerOpen(true)}
      />

      {ui.spoilerOpen && (
        <SpoilerDialog
          progress={spoilerProgress}
          totalEpisodes={dataSet.metadata.totalEpisodes}
          totalChapters={dataSet.metadata.totalChapters}
          onSave={(p) => { store.setSpoilerProgress(p); ui.setSpoilerOpen(false); }}
          onClose={() => ui.setSpoilerOpen(false)}
        />
      )}
    </div>
  );
}
