/**
 * Applies manual fixes and section candidates to a dataset (pure, in-memory).
 * Shared by extract.ts (validation base) and merge.ts (diff + apply).
 */
import * as fs from 'fs';
import * as path from 'path';
import type { Candidate } from './candidate-lib.ts';

export interface Change {
  section: number | 'manual';
  candidateId: string;
  kind: string;
  action: 'add' | 'patch' | 'skip' | 'op';
  confidence: string;
  confidence_reason?: string;
  note?: string;
  summary: string;
  detail?: any;
}

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

export function loadManualFixes(root: string): any {
  return JSON.parse(fs.readFileSync(path.join(root, 'data-candidates/manual-fixes.json'), 'utf-8'));
}

export function loadCandidateFiles(root: string): { section: number; items: Candidate[] }[] {
  const dir = path.join(root, 'data-candidates');
  return fs.readdirSync(dir)
    .filter(f => /^section-\d+\.json$/.test(f))
    .map(f => ({ section: Number(f.match(/\d+/)![0]), items: JSON.parse(fs.readFileSync(path.join(dir, f), 'utf-8')) }))
    .sort((a, b) => a.section - b.section);
}

export function applyManualFixes(input: any, fixes: any): { data: any; changes: Change[] } {
  const data = clone(input);
  const changes: Change[] = [];
  for (const op of fixes.ops) {
    const base = { section: 'manual' as const, candidateId: op.id, kind: op.op, action: 'op' as const, confidence: op.confidence, confidence_reason: op.confidence_reason };
    switch (op.op) {
      case 'mergeEntity': {
        const from = data.entities.find((e: any) => e.entity_id === op.from);
        const into = data.entities.find((e: any) => e.entity_id === op.into);
        if (!from || !into) { changes.push({ ...base, action: 'skip', summary: `mergeEntity: ${op.from} or ${op.into} not found (already applied?)` }); break; }
        const moved: string[] = [];
        for (const p of from.personas) {
          const patch = op.personaPatch?.[p.persona_id] ?? {};
          const np: any = { ...p, ...patch };
          for (const [k, v] of Object.entries(np)) if (v === null) delete np[k];
          into.personas.push(np);
          moved.push(p.persona_id);
        }
        const defaultPersona = from.personas.find((p: any) => p.is_default_display) ?? from.personas[0];
        let repointed = 0;
        for (const ev of data.characterEvents) {
          if (ev.entity_id === op.from) { ev.entity_id = op.into; ev.persona_id ??= defaultPersona.persona_id; repointed++; }
        }
        for (const e of data.entities) for (const r of e.relatives ?? []) if (r.entity_id === op.from) r.entity_id = op.into;
        into.base_appearances = Math.max(into.base_appearances, from.base_appearances);
        data.entities = data.entities.filter((e: any) => e.entity_id !== op.from);
        changes.push({ ...base, summary: `合并 ${op.from} → ${op.into}：移入 persona ${moved.join(', ')}；改挂事件 ${repointed} 条`, detail: { personas: into.personas.filter((p: any) => moved.includes(p.persona_id)) } });
        break;
      }
      case 'addEvent': {
        if (data.characterEvents.some((e: any) => e.id === op.event.id)) { changes.push({ ...base, action: 'skip', summary: `事件 ${op.event.id} 已存在` }); break; }
        data.characterEvents.push(clone(op.event));
        changes.push({ ...base, action: 'add', kind: 'characterEvent', summary: `${op.event.entity_id} ${op.event.type} ep${op.event.episodeIndex}/ch${op.event.chapterIndex}：${op.event.description}` });
        break;
      }
      case 'personaNameZh': {
        const done: string[] = [];
        for (const e of data.entities) for (const p of e.personas) {
          const zh = op.names[p.persona_id];
          if (zh && !p.name.zh) {
            p.name.zh = zh; done.push(`${p.persona_id}=${zh}`);
            if (op.alsoTrueName && !e.true_name.zh && p.is_default_display) e.true_name.zh = zh;
          }
        }
        changes.push({ ...base, action: 'patch', summary: `补中文名 ${done.length} 个：${done.join('，')}` });
        break;
      }
      case 'sortStoryArcs': {
        const before = data.storyArcs.map((a: any) => a.id).join(',');
        data.storyArcs.sort((a: any, b: any) => a.startEpisodeIndex - b.startEpisodeIndex || a.startChapterIndex - b.startChapterIndex);
        const after = data.storyArcs.map((a: any) => a.id).join(',');
        changes.push({ ...base, action: 'patch', summary: before === after ? 'storyArcs 已有序' : `storyArcs 重新排序：${after}` });
        break;
      }
      case 'removeMapping': {
        const before = data.episodeChapterMappings.length;
        data.episodeChapterMappings = data.episodeChapterMappings.filter((x: any) => !(x.episodeIndex === op.episodeIndex && x.chapterIndex === op.chapterIndex));
        const removed = before - data.episodeChapterMappings.length;
        changes.push({ ...base, action: removed ? 'patch' : 'skip', summary: removed ? `删除映射 ep${op.episodeIndex}↔ch${op.chapterIndex}` : `映射 ep${op.episodeIndex}↔ch${op.chapterIndex} 不存在（已删除？）` });
        break;
      }
      case 'metadataTotals': {
        const before = `${data.metadata.totalEpisodes}/${data.metadata.totalChapters}`;
        data.metadata.totalEpisodes = Math.max(data.metadata.totalEpisodes, op.totalEpisodes);
        data.metadata.totalChapters = Math.max(data.metadata.totalChapters, op.totalChapters);
        changes.push({ ...base, action: 'patch', summary: `totalEpisodes/totalChapters ${before} → ${data.metadata.totalEpisodes}/${data.metadata.totalChapters}` });
        break;
      }
      default:
        throw new Error(`unknown manual op ${op.op}`);
    }
  }
  return { data, changes };
}

const pairKey = (l: any) => [l.source_persona_id, l.target_persona_id].sort().join('|') + '|' + l.type;
const evKey = (e: any) => [e.entity_id, e.type, e.episodeIndex, e.chapterIndex, e.persona_id ?? ''].join('|');

/** Interpolate a YYYY-MM date for a chapter from existing mappings (estimate). */
export function estimateDate(chapter: number, mappings: any[]): string {
  const pts = mappings.map(m => ({ c: m.chapterIndex, t: toMonths(m.publicationDate) })).sort((a, b) => a.c - b.c);
  let lo = pts[0], hi = pts[pts.length - 1];
  for (const p of pts) { if (p.c <= chapter) lo = p; if (p.c >= chapter) { hi = p; break; } }
  const t = hi.c === lo.c ? lo.t : lo.t + ((chapter - lo.c) / (hi.c - lo.c)) * (hi.t - lo.t);
  const m = Math.round(t);
  const y = Math.floor((m - 1) / 12);
  return `${y}-${String(m - y * 12).padStart(2, '0')}`;
}
function toMonths(d: string) { const [y, m] = d.split('-').map(Number); return y * 12 + m; }

export function applyCandidates(input: any, files: { section: number; items: Candidate[] }[], report: any): { data: any; changes: Change[] } {
  const data = clone(input);
  const changes: Change[] = [];
  const evKeys = new Set(data.characterEvents.map(evKey));
  const linkKeys = new Set(data.links.map(pairKey));
  for (const { section, items } of files) {
    for (const c of items) {
      const base = { section, candidateId: c.id, kind: c.kind, confidence: c.confidence, confidence_reason: c.confidence_reason, note: c.note };
      const d = c.data;
      switch (c.kind) {
        case 'characterEvent': {
          const ev = { ...d, ...(c.persona_id ? { persona_id: c.persona_id } : {}) };
          // keep schema key order: id, entity_id, persona_id, type, ...
          const ordered: any = { id: ev.id, entity_id: ev.entity_id, ...(ev.persona_id ? { persona_id: ev.persona_id } : {}), type: ev.type, episodeIndex: ev.episodeIndex, chapterIndex: ev.chapterIndex, ...(ev.onlyIn ? { onlyIn: ev.onlyIn } : {}), ...(ev.revealedAt ? { revealedAt: ev.revealedAt } : {}), description: ev.description };
          for (const k of Object.keys(ordered)) if (ordered[k] === undefined) delete ordered[k];
          const where = `${ordered.episodeIndex !== undefined ? `ep${ordered.episodeIndex}` : '（无集数）'}/${ordered.chapterIndex !== undefined ? `ch${ordered.chapterIndex}` : '（无话数）'}${ordered.onlyIn ? `，仅${ordered.onlyIn === 'manga' ? '漫画' : '动画'}模式` : ''}`;
          const summary = `${ordered.type} ${ordered.entity_id}${ordered.persona_id ? `（${ordered.persona_id}）` : ''} ${where}：${ordered.description}`;
          const sameId = data.characterEvents.findIndex((x: any) => x.id === ordered.id);
          if (sameId >= 0) {
            // re-merge of an already merged candidate: replace it so candidate edits take effect
            const changed = JSON.stringify(data.characterEvents[sameId]) !== JSON.stringify(ordered);
            data.characterEvents[sameId] = ordered; evKeys.add(evKey(ordered));
            changes.push({ ...base, action: changed ? 'patch' : 'skip', summary: changed ? `更新已合并事件 ${summary}` : `已合并，无变化：${ordered.id}` });
            break;
          }
          if (evKeys.has(evKey(ordered))) { changes.push({ ...base, action: 'skip', summary: `重复事件，跳过：${ordered.entity_id} ${ordered.type}` }); break; }
          data.characterEvents.push(ordered); evKeys.add(evKey(ordered));
          changes.push({ ...base, action: 'add', summary });
          break;
        }
        case 'link': {
          if (linkKeys.has(pairKey(d))) { changes.push({ ...base, action: 'skip', summary: `重复关系，跳过：${d.source_persona_id} – ${d.target_persona_id} (${d.type})` }); break; }
          data.links.push(clone(d)); linkKeys.add(pairKey(d));
          changes.push({ ...base, action: 'add', summary: `${d.source_persona_id} → ${d.target_persona_id} [${d.type}] ${d.label.zh}：${c.description}` });
          break;
        }
        case 'relationshipEvent':
          data.relationshipEvents.push(clone(d));
          changes.push({ ...base, action: 'add', summary: `${d.relationshipId} → ${d.newStatus}：${d.description}` });
          break;
        case 'correction': {
          const coll = d.collection === 'entities' ? data.entities : data.characterEvents;
          const key = d.collection === 'entities' ? 'entity_id' : 'id';
          const target = coll.find((x: any) => x[key] === d.id);
          if (!target) { changes.push({ ...base, action: 'skip', summary: `纠错目标 ${d.id} 不存在` }); break; }
          const before: any = {};
          for (const k of Object.keys(d.patch)) before[k] = target[k];
          if (d.collection === 'characterEvents' && d.patch.persona_id && !('persona_id' in target)) {
            // insert persona_id right after entity_id for readability
            const rebuilt: any = {};
            for (const [k, v] of Object.entries(target)) { rebuilt[k] = v; if (k === 'entity_id') rebuilt.persona_id = d.patch.persona_id; }
            Object.keys(target).forEach(k => delete target[k]);
            Object.assign(target, rebuilt, d.patch);
          } else Object.assign(target, d.patch);
          changes.push({ ...base, action: 'patch', summary: `${d.collection}/${d.id}: ${JSON.stringify(before)} → ${JSON.stringify(d.patch)}：${c.description}` });
          break;
        }
        case 'eventTypeProposal':
          changes.push({ ...base, action: 'skip', summary: `新事件类型提案（不合并）：${d.type} — ${d.meaning}` });
          break;
      }
    }
  }
  // episode/chapter mappings: start chapter + start episode of each processed section
  const existing = new Set(data.episodeChapterMappings.map((m: any) => `${m.episodeIndex}|${m.chapterIndex}`));
  const original = clone(data.episodeChapterMappings);
  for (const s of report.sections) {
    if (!files.some(f => f.section === s.index)) continue;
    const k = `${s.episodes.start}|${s.chapters.start}`;
    if (existing.has(k)) continue;
    const m = { episodeIndex: s.episodes.start, chapterIndex: s.chapters.start, publicationDate: estimateDate(s.chapters.start, original) };
    data.episodeChapterMappings.push(m); existing.add(k);
    changes.push({ section: s.index, candidateId: `map-s${s.index}`, kind: 'episodeChapterMapping', action: 'add', confidence: 'medium', confidence_reason: 'publicationDate 是根据已有映射按话数线性插值估算的。', summary: `ep${m.episodeIndex} ↔ ch${m.chapterIndex}（${m.publicationDate}，估算）` });
  }
  data.episodeChapterMappings.sort((a: any, b: any) => a.chapterIndex - b.chapterIndex || a.episodeIndex - b.episodeIndex);
  return { data, changes };
}
