export interface CPItem {
  id: string;
  a: string;
  b: string;
  label: string;
  status?: string;
  history: { index: number; text: string }[];
}

export interface FilterDrawerProps {
  cps: CPItem[];
  unit: string;
  selectedCP: string | null;
  onSelectCP: (id: string | null) => void;
  open: boolean;
  filters: Record<string, boolean>;
  onFilter: (key: string, value: boolean) => void;
  showSupporting: boolean;
  onShowSupporting: (on: boolean) => void;
  showCoAppearance: boolean;
  onShowCoAppearance: (on: boolean) => void;
  coAvailable: boolean;
  onClose: () => void;
  nodeCount: number;
  edgeCount: number;
}

const FACTIONS: { key: string; label: string; cls: string }[] = [
  { key: 'RED', label: '正义阵营', cls: 'red' },
  { key: 'BLACK', label: '黑衣组织', cls: 'black' },
  { key: 'OTHER', label: '其他', cls: 'other' },
];

const SUBS: { key: string; label: string }[] = [
  { key: 'FBI', label: 'FBI' },
  { key: 'CIA', label: 'CIA' },
  { key: 'PSB', label: '公安' },
  { key: 'TOKYO_MPD', label: '警视厅' },
  { key: 'DETECTIVE', label: '侦探与亲友' },
  { key: 'DETECTIVE_BOYS', label: '少年侦探团' },
  { key: 'BO_CORE', label: '组织核心' },
  { key: 'BO_OUTER', label: '组织成员' },
  { key: 'KAITOU_KID', label: '怪盗基德' },
];

function Switch({ on, onChange, label, hint, disabled, testId }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string; disabled?: boolean; testId?: string }) {
  return (
    <label className={`switch${disabled ? ' is-disabled' : ''}`}>
      <input type="checkbox" checked={on} disabled={disabled} onChange={(e) => onChange(e.target.checked)} data-testid={testId} />
      <span className="knob" aria-hidden />
      <span className="switch-text">
        {label}
        {hint && <small>{hint}</small>}
      </span>
    </label>
  );
}

/** Side drawer with filters: pushes the graph aside on desktop instead of covering it. */
export default function FilterDrawer(p: FilterDrawerProps) {
  return (
    <aside className={`filter-drawer${p.open ? ' is-open' : ''}`} aria-hidden={!p.open} data-testid="faction-filter-sidebar">
      <div className="drawer-head">
        <h2>筛选</h2>
        <button className="card-close" onClick={p.onClose} aria-label="关闭筛选">×</button>
      </div>
      <section className="cp-section" data-testid="cp-panel">
        <h3>CP · 情感线</h3>
        {p.cps.length === 0 && <p className="muted small">当前时间点没有可显示的 CP</p>}
        <ul className="cp-list">
          {p.cps.map((c) => (
            <li key={c.id} className={p.selectedCP === c.id ? 'on' : ''}>
              <button onClick={() => p.onSelectCP(p.selectedCP === c.id ? null : c.id)} data-testid={`cp-item-${c.id}`}>
                <span className="cp-names">{c.a} <i className="heart">♥</i> {c.b}</span>
                <span className="cp-meta">{c.label}{c.status && <b> · {c.status}</b>}</span>
              </button>
              {p.selectedCP === c.id && c.history.length > 0 && (
                <ol className="cp-history">
                  {c.history.map((h, i) => <li key={i}><span>第 {h.index} {p.unit}</span>{h.text}</li>)}
                </ol>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>显示</h3>
        <Switch on={p.showSupporting} onChange={p.onShowSupporting} label="显示配角" hint="默认只显示主线人物" testId="toggle-supporting" />
        <Switch on={p.showCoAppearance} onChange={p.onShowCoAppearance} label="同框关系" hint={p.coAvailable ? '淡线：截至当前时间点同框的集数 / 话数' : '同框数据未加载'} disabled={!p.coAvailable} testId="toggle-co" />
      </section>
      <section>
        <h3>阵营</h3>
        {FACTIONS.map((f) => (
          <label key={f.key} className="check">
            <input type="checkbox" checked={p.filters[f.key] !== false} onChange={(e) => p.onFilter(f.key, e.target.checked)} />
            <i className={`dot dot-${f.cls}`} /> {f.label}
          </label>
        ))}
      </section>
      <section>
        <h3>组织</h3>
        {SUBS.map((f) => (
          <label key={f.key} className="check">
            <input type="checkbox" checked={p.filters[f.key] !== false} onChange={(e) => p.onFilter(f.key, e.target.checked)} />
            {f.label}
          </label>
        ))}
      </section>
      <section className="legend">
        <h3>图例</h3>
        <p><i className="dot dot-red" /> 正义　<i className="dot dot-black" /> 组织　<i className="dot dot-gold" /> 卧底 · 双面</p>
        <p><span className="line line-cross" /> 跨阵营关系　<span className="line line-co" /> 同框</p>
        <p className="muted">{p.nodeCount} 个人物 · {p.edgeCount} 条关系</p>
      </section>
    </aside>
  );
}
