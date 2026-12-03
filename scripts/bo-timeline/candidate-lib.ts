/**
 * Candidate item format + validation shared by extract.ts and merge.ts.
 *
 * A candidate file data-candidates/section-<index>.json is a JSON array of:
 *   { id, kind, data, persona_id?, description, confidence, confidence_reason?, source }
 */
/** PLOT and FAKE_DEATH were proposed in phase 1 and approved by the reviewer (schema + event-engine updated). */
export const EXISTING_EVENT_TYPES = ['JOIN', 'LEAVE', 'DEATH', 'EXPOSED', 'DEFECT', 'PLOT', 'FAKE_DEATH'] as const;
/** Types an LLM may still propose; they are never merged. */
export const PROPOSED_EVENT_TYPES = [] as const;
export const LINK_TYPES = ['romantic', 'family', 'master_apprentice', 'colleague', 'rivalry', 'friendship', 'superior_subordinate'];
export const REL_STATUSES = ['UNCONFESSED', 'CONFESSED', 'DATING', 'CONFIRMED', 'SEPARATED'];
export const KINDS = ['characterEvent', 'link', 'relationshipEvent', 'eventTypeProposal', 'correction'] as const;
export type Kind = (typeof KINDS)[number];
export type Confidence = 'high' | 'medium' | 'low';

export interface Source { page: string; section: number; revid: number; also?: { page: string; revid: number }[] }
export interface Candidate {
  id: string;
  kind: Kind;
  data: any;
  persona_id?: string;
  description: string;
  confidence: Confidence;
  confidence_reason?: string;
  /** Free-text reviewer-facing note shown in DIFF.md */
  note?: string;
  source: Source;
}

export interface SectionCtx {
  source: Source;
  chapters: { start: number; end: number };
  episodes: { start: number; end: number };
  /** phase 4: chapters not animated yet may omit episodeIndex (hidden in anime mode past the last mapping) */
  allowNoEpisode?: boolean;
}

const hasCJK = (s: unknown) => typeof s === 'string' && /[一-鿿]/.test(s);

/** Validate raw LLM items against the dataset; returns errors (empty = ok). */
export function validateItems(items: any[], ctx: SectionCtx, data: any): string[] {
  const errors: string[] = [];
  const entityIds = new Set(data.entities.map((e: any) => e.entity_id));
  const personaOwner = new Map<string, string>();
  for (const e of data.entities) for (const p of e.personas) personaOwner.set(p.persona_id, e.entity_id);
  const eventIds = new Set(data.characterEvents.map((e: any) => e.id));
  if (!Array.isArray(items)) return ['output is not a JSON array'];
  items.forEach((it, i) => {
    const at = `#${i} (${it?.kind})`;
    if (!KINDS.includes(it?.kind)) { errors.push(`${at}: unknown kind`); return; }
    if (!['high', 'medium', 'low'].includes(it.confidence)) errors.push(`${at}: confidence must be high/medium/low`);
    if (it.confidence !== 'high' && !it.confidence_reason) errors.push(`${at}: confidence_reason required when not high`);
    if (!hasCJK(it.description)) errors.push(`${at}: description must be Chinese`);
    if (it.extra_sources !== undefined && (!Array.isArray(it.extra_sources) || it.extra_sources.some((x: any) => !x.page || !Number.isInteger(x.revid))))
      errors.push(`${at}: extra_sources must be [{page, revid}]`);
    const d = it.data ?? {};
    const inRange = () => {
      if (d.episodeIndex !== undefined && (d.episodeIndex < ctx.episodes.start || d.episodeIndex > ctx.episodes.end))
        errors.push(`${at}: episodeIndex ${d.episodeIndex} outside ${ctx.episodes.start}-${ctx.episodes.end}`);
      if (d.chapterIndex !== undefined && (d.chapterIndex < ctx.chapters.start || d.chapterIndex > ctx.chapters.end))
        errors.push(`${at}: chapterIndex ${d.chapterIndex} outside ${ctx.chapters.start}-${ctx.chapters.end}`);
      if (d.onlyIn !== undefined && !['manga', 'anime'].includes(d.onlyIn)) errors.push(`${at}: onlyIn must be manga or anime`);
      const needEp = d.onlyIn !== 'manga' && !(ctx.allowNoEpisode && d.episodeIndex === undefined), needCh = d.onlyIn !== 'anime';
      if ((needEp && !Number.isInteger(d.episodeIndex)) || (needCh && !Number.isInteger(d.chapterIndex)))
        errors.push(`${at}: episodeIndex and chapterIndex must be integers (one may be omitted only with onlyIn)`);
      if (d.onlyIn === 'manga' && d.episodeIndex !== undefined) errors.push(`${at}: onlyIn=manga events must not have episodeIndex`);
      if (d.onlyIn === 'anime' && d.chapterIndex !== undefined) errors.push(`${at}: onlyIn=anime events must not have chapterIndex`);
    };
    switch (it.kind as Kind) {
      case 'characterEvent':
        if (!entityIds.has(d.entity_id)) errors.push(`${at}: unknown entity_id ${d.entity_id}`);
        if (!(EXISTING_EVENT_TYPES as readonly string[]).includes(d.type)) errors.push(`${at}: unknown event type ${d.type}`);
        if (it.persona_id && personaOwner.get(it.persona_id) !== d.entity_id) errors.push(`${at}: persona ${it.persona_id} does not belong to ${d.entity_id}`);
        if (!hasCJK(d.description)) errors.push(`${at}: data.description must be Chinese`);
        inRange();
        break;
      case 'link':
        for (const k of ['source_persona_id', 'target_persona_id'])
          if (!personaOwner.has(d[k])) errors.push(`${at}: unknown ${k} ${d[k]}`);
        if (d.source_persona_id === d.target_persona_id) errors.push(`${at}: self link`);
        if (!LINK_TYPES.includes(d.type)) errors.push(`${at}: unknown link type ${d.type}`);
        if (!d.label?.en || !d.label?.zh) errors.push(`${at}: label needs en and zh`);
        break;
      case 'relationshipEvent':
        if (!REL_STATUSES.includes(d.newStatus)) errors.push(`${at}: newStatus must be one of ${REL_STATUSES}`);
        if (!d.relationshipId) errors.push(`${at}: relationshipId required`);
        inRange();
        break;
      case 'eventTypeProposal':
        if (!d.type || !d.meaning) errors.push(`${at}: proposal needs type and meaning`);
        break;
      case 'correction':
        if (!['characterEvents', 'entities'].includes(d.collection)) errors.push(`${at}: bad collection`);
        if (d.collection === 'characterEvents' && !eventIds.has(d.id)) errors.push(`${at}: unknown event ${d.id}`);
        if (d.collection === 'entities' && !entityIds.has(d.id)) errors.push(`${at}: unknown entity ${d.id}`);
        if (!d.patch || typeof d.patch !== 'object') errors.push(`${at}: patch required`);
        break;
    }
  });
  return errors;
}

/** Assign deterministic ids + source to validated items. */
export function stampItems(items: any[], ctx: SectionCtx): Candidate[] {
  const n = { characterEvent: 0, link: 0, relationshipEvent: 0, eventTypeProposal: 0, correction: 0 } as Record<Kind, number>;
  const prefix = { characterEvent: 'evt', link: 'lnk', relationshipEvent: 'revt', eventTypeProposal: 'prop', correction: 'fix' } as Record<Kind, string>;
  return items.map(it => {
    const k = it.kind as Kind;
    n[k]++;
    const id = `${prefix[k]}-bo-s${ctx.source.section}-${String(n[k]).padStart(2, '0')}`;
    const source: Source = it.extra_sources?.length ? { ...ctx.source, also: it.extra_sources } : ctx.source;
    const out: Candidate = { id, kind: k, data: { ...it.data }, description: it.description, confidence: it.confidence, source };
    if (it.persona_id) out.persona_id = it.persona_id;
    if (it.confidence_reason) out.confidence_reason = it.confidence_reason;
    if (it.note) out.note = it.note;
    if (k === 'characterEvent' || k === 'relationshipEvent') out.data = { id, ...out.data };
    return out;
  });
}

/** Extract the first top-level JSON array from LLM stdout (tolerates ```json fences). */
export function extractJsonArray(text: string): any[] {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : text;
  const start = body.indexOf('[');
  const end = body.lastIndexOf(']');
  if (start < 0 || end < start) throw new Error('no JSON array found in LLM output');
  return JSON.parse(body.slice(start, end + 1));
}
