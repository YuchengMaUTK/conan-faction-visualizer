import { useEffect, useMemo, useState } from 'react';
import type { CharacterEventType, DataSet, Persona, TimePoint } from '../types';
import type { SceneNode } from '../engines/scene';
import { codenameLabel, FACTION_LABEL, isCrossFaction, revealedPersonas, SUB_LABEL } from '../engines/scene';
import { eventIndexForMode } from '../engines/event-engine';
import { isWithinProgress, type SpoilerProgress } from '../engines/spoiler';

const BASE_URL = import.meta.env.BASE_URL ?? '/';

const EVENT_LABEL: Record<CharacterEventType, string> = {
  JOIN: '登场', LEAVE: '离开', DEATH: '死亡', EXPOSED: '身份暴露', DEFECT: '叛逃', PLOT: '剧情', FAKE_DEATH: '假死',
};
export interface PersonCardProps {
  node: SceneNode;
  dataSet: DataSet;
  point: TimePoint;
  mode: 'episode' | 'chapter';
  progress: SpoilerProgress | null;
  godEye: boolean;
  onClose: () => void;
  onJump: (index: number) => void;
}

export default function PersonCard({ node, dataSet, point, mode, progress, godEye, onClose, onJump }: PersonCardProps) {
  const entity = dataSet.entities.find((e) => e.entity_id === node.entityId);
  const mappings = dataSet.episodeChapterMappings;

  const personas: Persona[] = useMemo(() => {
    if (!entity) return [];
    if (node.silhouette) return [];
    const revealed = revealedPersonas(entity, point, dataSet);
    // a surface persona of a mole only shows itself (no hint of the other side)
    if (node.kind === 'persona' && (isCrossFaction(revealed) || !revealed.some((p) => p.persona_id === node.id))) {
      return entity.personas.filter((p) => p.persona_id === node.id);
    }
    const shown = node.kind === 'entity' ? revealed.filter((p) => node.personaIds.includes(p.persona_id)) : revealed;
    const def = shown.find((p) => p.is_default_display);
    return def ? [def, ...shown.filter((p) => p !== def)] : shown;
  }, [entity, node, point, dataSet]);

  const [face, setFace] = useState(0);
  const [turning, setTurning] = useState(false);
  useEffect(() => { setFace(0); }, [node.id]);

  const curIndex = (mode === 'episode' ? point.episodeIndex : point.chapterIndex) ?? Infinity;
  const events = useMemo(() => {
    if (!entity || node.silhouette) return [];
    const only = personas.length === 1 && node.kind === 'persona' && isCrossFaction(revealedPersonas(entity, point, dataSet));
    return dataSet.characterEvents
      .filter((e) => e.entity_id === entity.entity_id)
      .filter((e) => !only || e.persona_id === node.id)
      .filter((e) => isWithinProgress(e, progress, mappings))
      .map((e) => ({ e, i: eventIndexForMode(e, mode, mappings) }))
      // only up to the current point: later events can name identities that are not revealed yet
      .filter((x): x is { e: typeof x.e; i: number } => x.i !== undefined && x.i <= curIndex)
      .sort((a, b) => a.i - b.i);
  }, [entity, node, personas, progress, mappings, mode, point, dataSet, curIndex]);

  if (!entity) return null;
  const p = personas[face % Math.max(1, personas.length)];
  const flipNext = () => {
    if (personas.length < 2) return;
    setTurning(true);
    window.setTimeout(() => { setFace((f) => (f + 1) % personas.length); setTurning(false); }, 220);
  };
  const cur = mode === 'episode' ? point.episodeIndex ?? 0 : point.chapterIndex ?? 0;
  const fa = entity.first_appearance;
  const status = node.dimmed ? (node.status === 'FAKE_DEAD' && !godEye ? '已死亡（表世界）' : node.status === 'LEFT' ? '离开' : '已死亡') : node.status === 'FAKE_DEAD' ? '存活（假死）' : node.status === 'EXPOSED' ? '身份已暴露' : '活跃';
  const unit = mode === 'episode' ? '集' : '话';

  return (
    <aside className="person-card" data-testid="character-detail-modal" role="dialog" aria-label={`${node.label} 档案`}>
      <button className="card-close" onClick={onClose} aria-label="关闭">×</button>
      {node.silhouette ? (
        <div className="card-face card-sil">
          <div className="card-avatar sil">?</div>
          <h3>{node.label}</h3>
          <p className="card-sub">身份尚未揭晓 · 继续往后看吧</p>
        </div>
      ) : p ? (
        <>
          <div className={`card-face faction-${node.stance?.tone === 'GOLD' ? 'GOLD' : p.faction}${turning ? ' is-turning' : ''}`} onClick={flipNext}>
            <div className="card-avatar">
              <img src={p.avatar.startsWith('http') ? p.avatar : `${BASE_URL}${p.avatar}`} alt="" />
            </div>
            <div className="card-id">
              <h3>{p.name.zh || p.name.en}</h3>
              <p className="card-sub">
                {p.name.ja && <span>{p.name.ja}</span>} {p.codename && <b className="codename">{codenameLabel(p)}</b>}
              </p>
              <p className="card-tags">
                {node.stance ? (
                  // merged node: stance from revealed identities only (never spoils the true side)
                  <span className={`tag tag-${node.stance.tone}`} data-testid="card-stance">{node.stance.label}</span>
                ) : (
                  <>
                    <span className={`tag tag-${p.faction}`}>{FACTION_LABEL[p.faction]}</span>
                    {p.sub_faction && <span className="tag">{SUB_LABEL[p.sub_faction] ?? p.sub_faction}</span>}
                  </>
                )}
                <span className="tag tag-status">{status}</span>
              </p>
            </div>
          </div>
          {personas.length > 1 && (
            <div className="card-identities">
              {personas.map((q, i) => (
                <button key={q.persona_id} className={i === face % personas.length ? 'on' : ''} onClick={() => { setTurning(true); window.setTimeout(() => { setFace(i); setTurning(false); }, 220); }}>
                  {q.codename ? codenameLabel(q) : q.name.zh || q.name.en}
                </button>
              ))}
              <button className="flip-btn" onClick={flipNext} title="翻转身份">↻ 翻转</button>
            </div>
          )}
          <dl className="card-facts">
            <div><dt>首次登场</dt><dd>{fa?.anime_episode ? `动画第 ${fa.anime_episode} 集` : '—'} · {fa?.manga_file ? `漫画第 ${fa.manga_file} 话` : '—'}</dd></div>
            <div><dt>动画出场</dt><dd>{entity.base_appearances} 集</dd></div>
          </dl>
          <h4>关键事件</h4>
          <ol className="card-events">
            {events.length === 0 && <li className="muted">进度内暂无记录</li>}
            {events.map(({ e, i }) => (
              <li key={e.id} className={`ev-${e.type}${i > cur ? ' is-future' : ''}`}>
                <button onClick={() => onJump(i)} title="跳到这个时间点">
                  <span className="ev-when">{unit === '集' ? 'EP' : 'CH'} {i}</span>
                  <span className="ev-type">{EVENT_LABEL[e.type]}</span>
                  <span className="ev-desc">{e.description}</span>
                </button>
              </li>
            ))}
          </ol>
        </>
      ) : null}
    </aside>
  );
}
