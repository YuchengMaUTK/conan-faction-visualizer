import { useState } from 'react';
import type { SpoilerProgress } from '../engines/spoiler';

export interface SpoilerDialogProps {
  progress: SpoilerProgress | null;
  totalEpisodes: number;
  totalChapters: number;
  onSave: (p: SpoilerProgress | null) => void;
  onClose: () => void;
}

function toNum(v: string, max: number): number | undefined {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n > 0 ? Math.min(n, max) : undefined;
}

export default function SpoilerDialog({ progress, totalEpisodes, totalChapters, onSave, onClose }: SpoilerDialogProps) {
  const [ep, setEp] = useState(progress?.episode?.toString() ?? '');
  const [ch, setCh] = useState(progress?.chapter?.toString() ?? '');
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const p: SpoilerProgress = {};
    const a = toNum(ep, totalEpisodes);
    const b = toNum(ch, totalChapters);
    if (a) p.episode = a;
    if (b) p.chapter = b;
    onSave(a || b ? p : null);
  };
  return (
    <div className="dialog-backdrop" onClick={onClose}>
      <form className="spoiler-dialog" onClick={(e) => e.stopPropagation()} onSubmit={submit} data-testid="spoiler-dialog">
        <h2>防剧透</h2>
        <p>告诉我你看到哪里了。之后的事件、身份揭晓和关系都会藏起来。只保存在这台设备上。</p>
        <label>
          <span>动画看到第</span>
          <input inputMode="numeric" value={ep} onChange={(e) => setEp(e.target.value)} placeholder={`1–${totalEpisodes}`} aria-label="动画集数" data-testid="spoiler-episode" />
          <span>集</span>
        </label>
        <label>
          <span>漫画看到第</span>
          <input inputMode="numeric" value={ch} onChange={(e) => setCh(e.target.value)} placeholder={`1–${totalChapters}`} aria-label="漫画话数" data-testid="spoiler-chapter" />
          <span>话</span>
        </label>
        <p className="muted">只填一项也可以。两项都填时，以知道得更多的那一项为准。</p>
        <div className="dialog-actions">
          <button type="button" className="ghost" onClick={() => onSave(null)}>全部看完 · 不设限</button>
          <button type="submit" className="primary" data-testid="spoiler-save">保存</button>
        </div>
      </form>
    </div>
  );
}
