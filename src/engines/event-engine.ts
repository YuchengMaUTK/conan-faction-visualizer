import type {
  DataSet,
  TimePoint,
  FactionSnapshot,
  CharacterState,
  CharacterEvent,
  CharacterEventType,
  KeyEvent,
  EpisodeChapterMapping,
  Entity,
} from '../types';
import { convertTimePoint } from './timeline-utils';

/**
 * The event's index in the given timeline mode.
 * Uses the event's own episodeIndex / chapterIndex when it has one for that mode
 * (anime and manga orders differ, e.g. ep128 ↔ ch13-16, ep118 ↔ ch185-188), and only
 * falls back to the nearest episode-chapter mapping when that number is missing.
 * Events marked onlyIn ('manga' | 'anime') return undefined in the other mode.
 * Not animated yet: in episode mode, an event with only a chapterIndex beyond the last
 * episode-chapter mapping is not shown at all (no extrapolation past the mappings).
 */
export function eventIndexForMode(
  event: Pick<CharacterEvent, 'episodeIndex' | 'chapterIndex' | 'onlyIn'>,
  mode: 'episode' | 'chapter',
  mappings: EpisodeChapterMapping[]
): number | undefined {
  // Events that only hold in one adaptation never appear in the other mode (no mapping fallback)
  if (event.onlyIn === 'manga' && mode === 'episode') return undefined;
  if (event.onlyIn === 'anime' && mode === 'chapter') return undefined;
  const own = mode === 'episode' ? event.episodeIndex : event.chapterIndex;
  if (own !== undefined) return own;
  if (mappings.length === 0) return undefined;
  if (mode === 'episode' && event.episodeIndex === undefined && event.chapterIndex !== undefined) {
    const lastMapped = Math.max(...mappings.map((m) => m.chapterIndex));
    if (event.chapterIndex > lastMapped) return undefined;
  }
  const other: TimePoint =
    mode === 'episode'
      ? event.chapterIndex !== undefined ? { chapterIndex: event.chapterIndex } : {}
      : event.episodeIndex !== undefined ? { episodeIndex: event.episodeIndex } : {};
  if (other.episodeIndex === undefined && other.chapterIndex === undefined) return undefined;
  const converted = convertTimePoint(other, mode, mappings);
  return mode === 'episode' ? converted.episodeIndex : converted.chapterIndex;
}

/** Which mode a TimePoint is expressed in (episode wins when both are set). */
function modeOf(timePoint: TimePoint): { mode: 'episode' | 'chapter'; value: number } | null {
  if (timePoint.episodeIndex !== undefined) return { mode: 'episode', value: timePoint.episodeIndex };
  if (timePoint.chapterIndex !== undefined) return { mode: 'chapter', value: timePoint.chapterIndex };
  return null;
}

/**
 * Returns true if the event occurs at or before the given timePoint,
 * compared in the timePoint's own mode (episode or chapter).
 */
function isEventBeforeOrAt(event: CharacterEvent, timePoint: TimePoint, mappings: EpisodeChapterMapping[]): boolean {
  const m = modeOf(timePoint);
  if (!m) return false;
  const idx = eventIndexForMode(event, m.mode, mappings);
  return idx !== undefined && idx <= m.value;
}

/**
 * Check if an event occurs exactly at the given timePoint.
 */
function isEventAtExact(event: CharacterEvent, timePoint: TimePoint, mappings: EpisodeChapterMapping[]): boolean {
  const m = modeOf(timePoint);
  if (!m) return false;
  return eventIndexForMode(event, m.mode, mappings) === m.value;
}

/**
 * Sort events in chronological order by episodeIndex, then chapterIndex.
 */
function sortEventsChronologically(
  events: CharacterEvent[],
  mode: 'episode' | 'chapter' = 'episode',
  mappings: EpisodeChapterMapping[] = []
): CharacterEvent[] {
  const time = (e: CharacterEvent) =>
    eventIndexForMode(e, mode, mappings) ?? e.episodeIndex ?? e.chapterIndex ?? 0;
  return [...events].sort((a, b) => time(a) - time(b));
}

/** Event types whose persona_id limits them to that persona (the others always apply to the whole entity). */
export const PERSONA_SCOPED = new Set<CharacterEventType>(['JOIN', 'DEATH', 'FAKE_DEATH']);

/** Is a reveal point reached at `timePoint` (compared in the point's mode; no point = always). */
function isRevealedPoint(reveal: CharacterEvent['revealedAt'], timePoint: TimePoint, mappings: EpisodeChapterMapping[]): boolean {
  if (!reveal || (reveal.episodeIndex === undefined && reveal.chapterIndex === undefined)) return true;
  const m = modeOf(timePoint);
  if (!m) return false;
  const i = eventIndexForMode(reveal, m.mode, mappings);
  return i !== undefined && i <= m.value;
}

/** Has the viewer learnt at `timePoint` that this FAKE_DEATH was fake? */
export function isFakeDeathRevealed(event: CharacterEvent, timePoint: TimePoint, mappings: EpisodeChapterMapping[]): boolean {
  return event.type === 'FAKE_DEATH' && isRevealedPoint(event.revealedAt, timePoint, mappings);
}

/**
 * Derive the character status from an event type.
 * Returns null for PLOT events, which annotate the timeline without changing status.
 */
export function statusFromEventType(eventType: CharacterEventType): CharacterState['status'] | null {
  switch (eventType) {
    case 'PLOT':
      return null;
    case 'FAKE_DEATH':
      return 'FAKE_DEAD';
    case 'JOIN':
    case 'DEFECT':
      return 'ACTIVE';
    case 'LEAVE':
      return 'LEFT';
    case 'DEATH':
      return 'DEAD';
    case 'EXPOSED':
      return 'EXPOSED';
  }
}

/**
 * Compute importance ranks within a faction list.
 * Higher base_appearances = lower rank number (rank 1 = most important).
 */
function assignImportanceRanks(states: CharacterState[]): void {
  const sorted = [...states].sort(
    (a, b) => b.base_appearances - a.base_appearances
  );
  let currentRank = 1;
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i].base_appearances < sorted[i - 1].base_appearances) {
      currentRank = i + 1;
    }
    // Find the original entry by persona_id (unique per CharacterState)
    const target = states.find(s => s.persona_id === sorted[i].persona_id);
    if (target) {
      target.importanceRank = currentRank;
    }
  }
}

/**
 * Shown at every point, not gated by the main-series timeline: movie-only / Magic Kaito-only
 * characters (entity.canon), and characters whose first appearance has no main-series number at all
 * (e.g. Toshiro Odagiri: first appearance Movie 4, the wiki lists no main-series appearance).
 */
export function isAlwaysShown(entity: Pick<Entity, 'canon' | 'first_appearance'>): boolean {
  if (entity.canon) return true;
  const fa = entity.first_appearance;
  return !!fa && !!fa.medium && fa.manga_file === undefined && fa.anime_episode === undefined;
}

/**
 * Compute a FactionSnapshot at the given timePoint.
 *
 * For each Entity:
 * 1. Gather all CharacterEvents for this entity (via entity_id)
 * 2. Filter to events at or before the timePoint, sort chronologically
 * 3. Compute cumulative status from events
 * 4. For each Persona of the Entity, create a CharacterState sharing the same status
 * 5. Assign each CharacterState to redFaction/blackFaction based on Persona's faction
 * 6. Compute importanceRank within each faction
 *
 * Requirements: 6.1-6.4
 */
export function computeSnapshot(data: DataSet, timePoint: TimePoint): FactionSnapshot {
  const redFaction: CharacterState[] = [];
  const blackFaction: CharacterState[] = [];
  const mappings = data.episodeChapterMappings ?? [];
  const mode = modeOf(timePoint)?.mode ?? 'episode';

  for (const entity of data.entities) {
    // Get all events for this entity that are at or before the timePoint
    const relevantEvents = sortEventsChronologically(
      data.characterEvents.filter(
        (e) => e.entity_id === entity.entity_id && isEventBeforeOrAt(e, timePoint, mappings)
      ),
      mode,
      mappings
    );

    // Status per persona (agreed with the reviewer, phase 4):
    // - events without persona_id, and EXPOSED / DEFECT / LEAVE / PLOT with one, apply to the whole entity;
    // - JOIN / DEATH / FAKE_DEATH with a persona_id only change that persona (Akai's fake death is on
    //   p_akai_fbi: Okiya keeps going as his own red node);
    // - a persona that has its own JOIN only exists from that JOIN on (Okiya ep509, Bourbon File 622);
    // - FAKE_DEATH is DEAD until its revealedAt (when the viewer learns it was fake), FAKE_DEAD after.
    const idx = (e: CharacterEvent) => eventIndexForMode(e, mode, mappings) ?? 0;
    const personaScoped = (e: CharacterEvent) => !!e.persona_id && PERSONA_SCOPED.has(e.type);
    const statusOf = (e: CharacterEvent): CharacterState['status'] | null => {
      const s = statusFromEventType(e.type);
      if (s === 'FAKE_DEAD' && !isRevealedPoint(e.revealedAt, timePoint, mappings)) return 'DEAD';
      return s;
    };
    // the entity's first appearance (its earliest JOIN, whichever identity it names) also brings in the
    // identities that have no JOIN of their own (Kaito under Kid's JOIN, Hiromitsu under Scotch's)
    // (an entity-wide JOIN wins: Bourbon's codename JOIN in File 622 must not bring in Amuro before 793)
    const allJoins = sortEventsChronologically(data.characterEvents.filter((e) => e.entity_id === entity.entity_id && e.type === 'JOIN'), mode, mappings);
    const firstJoin = allJoins.find((e) => !e.persona_id) ?? allJoins[0];
    const personaStatus = (personaId: string): { status: CharacterState['status'] | null; at?: number } => {
      const ownJoins = relevantEvents.filter((e) => e.persona_id === personaId && e.type === 'JOIN');
      const hasOwnJoin = data.characterEvents.some((e) => e.persona_id === personaId && e.type === 'JOIN');
      if (hasOwnJoin && ownJoins.length === 0) return { status: null };
      const from = ownJoins.length ? Math.min(...ownJoins.map(idx)) : -Infinity;
      let status: CharacterState['status'] | null = null;
      let at: number | undefined;
      for (const e of relevantEvents) {
        if (personaScoped(e) && e.persona_id !== personaId && !(e === firstJoin && !hasOwnJoin)) continue;
        if (idx(e) < from) continue;
        const s = statusOf(e);
        if (s !== null) { status = s; at = idx(e); }
      }
      return { status, at };
    };

    // Movie-only / Magic Kaito-only characters (entity.canon, or no main-series first appearance at all)
    // are always shown, not gated by the main-series point; their JOIN carries no episode/chapter,
    // so take the entity status.
    const fallback: CharacterState['status'] | null = isAlwaysShown(entity) ? (entity.status === 'dead' ? 'DEAD' : 'ACTIVE') : null;

    // Check if there's an event at exactly the current timePoint
    const currentEvents = relevantEvents.filter((e) => isEventAtExact(e, timePoint, mappings));
    const hasCurrentEvent = currentEvents.length > 0;
    const currentEvent = hasCurrentEvent ? currentEvents[currentEvents.length - 1] : undefined;

    for (const persona of entity.personas) {
      const ps = personaStatus(persona.persona_id);
      const status = ps.status ?? fallback;
      // No status-bearing event yet (none at all, or only PLOT) — this identity hasn't appeared yet
      if (status === null) continue;
      const characterState: CharacterState = {
        entity_id: entity.entity_id,
        persona_id: persona.persona_id,
        name: persona.name,
        codename: persona.codename ?? undefined,
        avatar: persona.avatar,
        status,
        ...(ps.at !== undefined ? { statusAt: ps.at } : {}),
        faction: persona.faction,
        sub_faction: persona.sub_faction,
        base_appearances: entity.base_appearances,
        importanceRank: 0, // will be assigned later
        hasCurrentEvent,
        currentEvent,
      };

      // Assign to the correct faction list based on Persona's faction
      if (persona.faction === 'BLACK') blackFaction.push(characterState);
      else redFaction.push(characterState);
    }
  }

  // Assign importance ranks within each faction
  assignImportanceRanks(redFaction);
  assignImportanceRanks(blackFaction);

  return { redFaction, blackFaction };
}

/**
 * Get the complete event history for a specific entity, in chronological order.
 * Uses entity_id instead of characterId.
 *
 * Requirements: 3.5
 */
export function getCharacterHistory(data: DataSet, entityId: string): CharacterEvent[] {
  const events = data.characterEvents.filter((e) => e.entity_id === entityId);
  return sortEventsChronologically(events);
}

/**
 * Get key events for the timeline.
 * Groups character events by their time point and generates KeyEvent entries.
 * Uses entity_id for grouping involved characters.
 *
 * Requirements: 7.1
 */
export function getKeyEvents(data: DataSet): KeyEvent[] {
  // Group character events by their time point (episodeIndex or chapterIndex)
  const timePointMap = new Map<string, CharacterEvent[]>();

  for (const event of data.characterEvents) {
    const key = `ep:${event.episodeIndex ?? 'none'}_ch:${event.chapterIndex ?? 'none'}_only:${event.onlyIn ?? 'all'}`;
    const existing = timePointMap.get(key) ?? [];
    existing.push(event);
    timePointMap.set(key, existing);
  }

  const keyEvents: KeyEvent[] = [];

  for (const [, events] of timePointMap) {
    // Use entity_id for involved character IDs
    const involvedCharacterIds = [...new Set(events.map((e) => e.entity_id))];

    const title =
      events.length > 1
        ? `${events.length} 个角色事件`
        : events[0].description;

    const description = events.map((e) => e.description).join('；');

    const timePoint: TimePoint = {};
    if (events[0].episodeIndex !== undefined) {
      timePoint.episodeIndex = events[0].episodeIndex;
    }
    if (events[0].chapterIndex !== undefined) {
      timePoint.chapterIndex = events[0].chapterIndex;
    }

    keyEvents.push({
      timePoint,
      title,
      description,
      involvedCharacterIds,
      type: 'character',
      ...(events[0].onlyIn ? { onlyIn: events[0].onlyIn } : {}),
    });
  }

  // Sort by time
  keyEvents.sort((a, b) => {
    const aTime = a.timePoint.episodeIndex ?? a.timePoint.chapterIndex ?? 0;
    const bTime = b.timePoint.episodeIndex ?? b.timePoint.chapterIndex ?? 0;
    return aTime - bTime;
  });

  return keyEvents;
}
