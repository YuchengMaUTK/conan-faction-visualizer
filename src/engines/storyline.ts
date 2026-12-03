/**
 * Storyline (Plan B): each main-line character is a line that moves between a Justice band
 * and an Organization band over time. Built only from characterEvents and personas; honours
 * the current timeline mode, onlyIn rules and the viewer's spoiler progress.
 *
 * Band rules:
 * - An event with a persona puts the line in that persona's band (DEFECT: the opposite band
 *   of the persona defected from). OTHER personas keep the previous band.
 * - An event without a persona keeps the previous band; for the first event it uses the BLACK
 *   band for cross-faction entities (moles operate inside the org) and the default persona's
 *   band otherwise.
 * - DEATH ends the line. FAKE_DEATH ends it in surface mode and is a marker in god view.
 * - Persona revealedAt within reach adds a "reveal" marker.
 */
import type { CharacterEvent, DataSet, Entity, Persona } from '../types';
import { eventIndexForMode } from './event-engine';
import { codenameLabel, isCrossFaction, mainLineEntityIds, mergedDisplay } from './scene';
import { isWithinProgress, type SpoilerProgress } from './spoiler';

export type Band = 'RED' | 'BLACK';
export type StoryMarkerType = 'JOIN' | 'EXPOSED' | 'DEFECT' | 'DEATH' | 'FAKE_DEATH' | 'LEAVE' | 'REVEAL';

export interface StoryMarker {
  x: number;
  band: Band;
  type: StoryMarkerType;
  label: string;
}

export interface StoryLine {
  entityId: string;
  label: string;
  /** mole: cross-faction identity already revealed at the limit */
  tone: 'red' | 'black' | 'mole';
  /** band changes in time order; the line runs from points[0].x to `end` */
  points: { x: number; band: Band }[];
  end: number;
  ended: boolean;
  markers: StoryMarker[];
}

export interface StorylineOptions {
  mode: 'episode' | 'chapter';
  /** last index visible (current point / progress limit) */
  limit: number;
  godEye: boolean;
  progress?: SpoilerProgress | null;
}

const MARKER_LABEL: Record<Exclude<StoryMarkerType, 'REVEAL'>, string> = {
  JOIN: '登场',
  EXPOSED: '身份暴露',
  DEFECT: '叛逃',
  DEATH: '死亡',
  FAKE_DEATH: '假死',
  LEAVE: '离开',
};

const ORDER: Record<string, number> = { DEFECT: 0, JOIN: 1, EXPOSED: 2, LEAVE: 3, FAKE_DEATH: 4, DEATH: 5, PLOT: 6 };

const opposite = (b: Band): Band => (b === 'RED' ? 'BLACK' : 'RED');
const asBand = (f: string): Band | null => (f === 'RED' || f === 'BLACK' ? f : null);

function defaultBand(entity: Entity): Band | null {
  if (isCrossFaction(entity.personas)) return 'BLACK';
  const def = entity.personas.find((p) => p.is_default_display) ?? entity.personas[0];
  return asBand(def.faction) ?? entity.personas.map((p) => asBand(p.faction)).find(Boolean) ?? null;
}

function name(p: Persona): string {
  return p.name.zh || p.name.en;
}

export function buildStorylines(data: DataSet, opts: StorylineOptions): StoryLine[] {
  const mappings = data.episodeChapterMappings;
  const main = mainLineEntityIds(data);
  const lines: StoryLine[] = [];

  for (const entity of data.entities) {
    if (!main.has(entity.entity_id)) continue;
    const personaById = new Map(entity.personas.map((p) => [p.persona_id, p]));
    const events = data.characterEvents
      .filter((e) => e.entity_id === entity.entity_id && e.type !== 'PLOT')
      .map((e) => ({ e, x: eventIndexForMode(e, opts.mode, mappings) }))
      .filter((v): v is { e: CharacterEvent; x: number } =>
        v.x !== undefined && v.x <= opts.limit && isWithinProgress(v.e, opts.progress, mappings))
      // same issue: DEFECT before JOIN so a defector's line starts in the band they left
      .sort((a, b) => a.x - b.x || ORDER[a.e.type] - ORDER[b.e.type]);
    if (events.length === 0) continue;

    let band: Band | null = null;
    const points: { x: number; band: Band }[] = [];
    const markers: StoryMarker[] = [];
    let ended = false;
    let end = opts.limit;
    let lastPersona: Persona | undefined;

    for (const { e, x } of events) {
      if (ended) break;
      const persona = e.persona_id ? personaById.get(e.persona_id) : undefined;
      if (persona) lastPersona = persona;
      let next: Band | null = band;
      if (persona) {
        const pb = asBand(persona.faction);
        if (e.type === 'DEFECT' && pb) {
          if (band === null) points.push({ x: Math.max(1, x - Math.max(4, opts.limit * 0.015)), band: pb });
          next = opposite(pb);
        } else if (pb) {
          next = pb;
        }
      }
      if (next === null) next = band ?? defaultBand(entity);
      if (next === null) continue;
      if (next !== band) points.push({ x, band: next });
      band = next;
      if (e.type === 'DEATH' || (e.type === 'FAKE_DEATH' && !opts.godEye)) {
        ended = true;
        end = x;
      }
      const type = e.type as Exclude<StoryMarkerType, 'REVEAL'>;
      if (markers.some((m) => m.type === type && m.x === x)) continue;
      const again = type === 'JOIN' && markers.some((m) => m.type === 'JOIN');
      markers.push({ x, band, type, label: again ? '回归' : MARKER_LABEL[type] ?? e.type });
    }
    if (points.length === 0 || band === null) continue;

    // identity reveal markers
    for (const p of entity.personas) {
      if (!p.revealedAt) continue;
      const x = eventIndexForMode(p.revealedAt, opts.mode, mappings);
      if (x === undefined || x > opts.limit || x > end || !isWithinProgress(p.revealedAt, opts.progress, mappings)) continue;
      if (x < points[0].x) continue;
      const bandAt = [...points].reverse().find((pt) => pt.x <= x)?.band ?? points[0].band;
      const same = markers.find((m) => m.type === 'REVEAL' && m.x === x);
      if (same) same.label += ` / ${codenameLabel(p)}`;
      else markers.push({ x, band: bandAt, type: 'REVEAL', label: `揭晓：${codenameLabel(p)}` });
    }
    markers.sort((a, b) => a.x - b.x);

    const revealed = entity.personas.filter(
      (p) => !p.revealedAt || (eventIndexForMode(p.revealedAt, opts.mode, mappings) ?? Infinity) <= opts.limit
    );
    const mole = isCrossFaction(revealed);
    const limitPoint = opts.mode === 'episode' ? { episodeIndex: opts.limit } : { chapterIndex: opts.limit };
    let label: string;
    if (revealed.length > 0) {
      label = mergedDisplay(revealed, limitPoint, data).map(name).join(' / ');
    } else if (entity.personas.length === 1) {
      // the Boss before ep942 / File 1008: anonymous
      label = entity.personas[0].codename ? codenameLabel(entity.personas[0]) : 'BOSS ?';
    } else {
      const seen = (lastPersona && !lastPersona.hiddenUntilRevealed ? lastPersona : undefined) ?? entity.personas.find((p) => !p.hiddenUntilRevealed)!;
      label = name(seen);
    }
    lines.push({
      entityId: entity.entity_id,
      label,
      tone: mole ? 'mole' : band === 'RED' ? 'red' : 'black',
      points,
      end,
      ended,
      markers,
    });
  }
  return lines.sort((a, b) => a.points[0].x - b.points[0].x);
}
