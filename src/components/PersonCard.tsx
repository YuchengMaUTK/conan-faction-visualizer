import { useEffect, useMemo, useState } from 'react';
import type { CharacterEventType, DataSet, Persona, TimePoint } from '../types';
import type { Scene, SceneNode } from '../engines/scene';
import { CANON_LABEL, RELATION_BUCKETS, appearancesText, factionTag, firstAppearanceText } from '../engines/labels';
import { codenameLabel, FACTION_LABEL, revealedPersonas, SUB_LABEL } from '../engines/scene';
import { eventIndexForMode, isFakeDeathRevealed } from '../engines/event-engine';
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
  onClose: () => void;
  onJump: (index: number) => void;
  /** select another person (from the relations list) */
  onPick?: (nodeId: string) => void;
  /** current scene: the relations listed are exactly the (spoiler-filtered) edges drawn */
  scene?: Scene;
}

export default function PersonCard({ node, dataSet, point, mode, progress, onClose, onJump, onPick, scene }: PersonCardProps) {
  const entity = dataSet.entities.find((e) => e.entity_id === node.entityId);
  const mappings = dataSet.episodeChapterMappings;

  const personas: Persona[] = useMemo(() => {
    if (!entity) return [];
    if (node.silhouette) return [];
    // a persona node is an identity not revealed yet: it only shows itself (no hint of the other side)
    if (node.kind === 'persona') return entity.personas.filter((p) => p.persona_id === node.id);
    const revealed = revealedPersonas(entity, point, dataSet);
    const shown = revealed.filter((p) => node.personaIds.includes(p.persona_id));
    const def = shown.find((p) => p.is_default_display);
    return def ? [def, ...shown.filter((p) => p !== def)] : shown;
  }, [entity, node, point, dataSet]);

  const [face, setFace] = useState(0);
  const [turning, setTurning] = useState(false);
  useEffect(() => { setFace(0); }, [node.id]);

  const curIndex = (mode === 'episode' ? point.episodeIndex : point.chapterIndex) ?? Infinity;
  const events = useMemo(() => {
    if (!entity || node.silhouette) return [];
    return dataSet.characterEvents
      .filter((e) => e.entity_id === entity.entity_id)
      // events naming one identity show only on the node that identity is drawn as (Okiya's JOIN stays off Akai's card before File 824)
      .filter((e) => (node.kind === 'persona' ? e.persona_id === node.id : !e.persona_id || node.personaIds.includes(e.persona_id)))
      .filter((e) => isWithinProgress(e, progress, mappings))
      .map((e) => ({ e, i: eventIndexForMode(e, mode, mappings) }))
      // only up to the current point: later events can name identities that are not revealed yet
      .filter((x): x is { e: typeof x.e; i: number } => x.i !== undefined && x.i <= curIndex)
      .sort((a, b) => a.i - b.i);
  }, [entity, node, progress, mappings, mode, curIndex, dataSet]);

  // family / friends / … : the drawn edges of this node, grouped
  const relations = useMemo(() => {
    if (!scene || node.silhouette) return [];
    const byId = new Map(scene.nodes.map((n) => [n.id, n]));
    const rows = scene.edges
      .filter((e) => e.source === node.id || e.target === node.id)
      .map((e) => ({ e, other: byId.get(e.source === node.id ? e.target : e.source)! }))
      .filter((r) => r.other);
    return RELATION_BUCKETS.map((b) => ({ ...b, rows: rows.filter((r) => b.types.includes(r.e.type)) })).filter((b) => b.rows.length);
  }, [scene, node]);

  if (!entity) return null;
  const p = personas[face % Math.max(1, personas.length)];
  const flipNext = () => {
    if (personas.length < 2) return;
    setTurning(true);
    window.setTimeout(() => { setFace((f) => (f + 1) % personas.length); setTurning(false); }, 220);
  };
  const cur = mode === 'episode' ? point.episodeIndex ?? 0 : point.chapterIndex ?? 0;
  // an identity drawn on its own (not revealed yet) shows no entity facts: they belong to the other identity
  const ownFacts = node.kind === 'entity';
  const faText = ownFacts ? firstAppearanceText(entity.first_appearance) : null;
  // appearances up to the current point: the same count that sizes the avatar (appearance-size.ts)
  const appText = !ownFacts ? null : entity.canon ? appearancesText(entity) : `${node.appearancesEstimated ? '约 ' : ''}${Math.round(node.appearances)} ${mode === 'episode' ? '集' : '话'}`;
  const status = node.dimmed ? (node.status === 'LEFT' ? '离开' : '已死亡') : node.status === 'EXPOSED' ? '身份已暴露' : '活跃';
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
                  p.sub_faction === 'BO_RESEARCHER' ? (
                    // researchers: "组织研究员", never "黑衣组织"
                    <span className={`tag tag-${p.faction}`} data-testid="card-faction">{factionTag(p.faction, p.sub_faction)}</span>
                  ) : (
                    <>
                      <span className={`tag tag-${p.faction}`} data-testid="card-faction">{FACTION_LABEL[p.faction]}</span>
                      {p.sub_faction && <span className="tag">{SUB_LABEL[p.sub_faction] ?? p.sub_faction}</span>}
                    </>
                  )
                )}
                <span className="tag tag-status">{status}</span>
                {entity.canon && <span className="tag tag-canon" data-testid="card-canon" title="非正篇人物：默认显示，不受防剧透进度限制">{CANON_LABEL[entity.canon] ?? entity.canon}</span>}
                {node.fakeDead && <span className="tag tag-fake" data-testid="card-fake-badge" title="假死：对外宣称已死亡，其实还活着">假死</span>}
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
          {(faText || appText) && (
            <dl className="card-facts">
              {faText && <div><dt>首次登场</dt><dd data-testid="card-first-appearance">{faText}</dd></div>}
              {appText && <div><dt>{entity.canon ? '动画出场' : mode === 'episode' ? '动画出场' : '漫画出场'}</dt><dd data-testid="card-appearances" title={node.appearancesEstimated ? '没有逐集出场列表：按首次登场到最新一集线性估算' : '到当前时间点为止'}>{appText}</dd></div>}
            </dl>
          )}
          {relations.length > 0 && (
            <div className="card-relations" data-testid="card-relations">
              <h4>人物关系</h4>
              {relations.map((b) => (
                <div key={b.key} className="rel-bucket">
                  <h5>{b.label}</h5>
                  <ul>
                    {b.rows.map(({ e, other }) => (
                      <li key={e.id}>
                        <button onClick={() => onPick?.(other.id)} title={`查看 ${other.label}`} data-testid={`card-rel-${other.id}`}>
                          <b>{other.label}</b>
                          <span>{e.label}</span>
                          {/* current state at this point: the latest relationship change, else "一方已故" when one end is dead */}
                          {(e.statusLabel || e.dead) && (
                            <i className={`rel-status rel-st-${e.status ?? 'DEAD'}`} data-testid="card-rel-status">
                              {e.statusLabel ?? '一方已故'}
                            </i>
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
          <h4>关键事件</h4>
          <ol className="card-events">
            {events.length === 0 && <li className="muted">进度内暂无记录</li>}
            {events.map(({ e, i }) => (
              <li key={e.id} className={`ev-${e.type === 'FAKE_DEATH' && !isFakeDeathRevealed(e, point, mappings) ? 'DEATH' : e.type}${i > cur ? ' is-future' : ''}`}>
                <button onClick={() => onJump(i)} title="跳到这个时间点">
                  <span className="ev-when">第 {i} {unit}</span>
                  <span className="ev-type">{e.type === 'FAKE_DEATH' ? (isFakeDeathRevealed(e, point, mappings) ? '假死（已揭晓）' : '死亡') : EVENT_LABEL[e.type]}</span>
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
