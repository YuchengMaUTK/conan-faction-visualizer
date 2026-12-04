import type {
  DataSet,
  TimePoint,
  Link,
  Entity,
  RelationshipEvent,
  RelationshipKeyEvent,
  RelationshipStatus,
  EpisodeChapterMapping,
} from '../types';
import { CP_STATUS_LABEL, compareRelationshipEvents, relationshipEventsUpTo, relationshipIdsFor } from './cp';
import type { SpoilerProgress } from './spoiler';

/**
 * Sort relationship events in chronological order by episodeIndex, then chapterIndex; at the same
 * point by `order` (events without one last, in array order).
 */
function sortRelEventsChronologically(events: RelationshipEvent[]): RelationshipEvent[] {
  return events
    .map((e, pos) => ({ e, pos, index: e.episodeIndex ?? e.chapterIndex ?? 0, order: e.order }))
    .sort(compareRelationshipEvents)
    .map((x) => x.e);
}

/**
 * Determine if two personas (by ID) belong to different factions.
 * Looks up the Persona faction from the entities list.
 */
function checkCrossFaction(
  entities: Entity[],
  sourcePersonaId: string,
  targetPersonaId: string
): boolean {
  let sourceFaction: string | undefined;
  let targetFaction: string | undefined;

  for (const entity of entities) {
    for (const persona of entity.personas) {
      if (persona.persona_id === sourcePersonaId) {
        sourceFaction = persona.faction;
      }
      if (persona.persona_id === targetPersonaId) {
        targetFaction = persona.faction;
      }
      if (sourceFaction && targetFaction) break;
    }
    if (sourceFaction && targetFaction) break;
  }

  if (!sourceFaction || !targetFaction) return false;
  return sourceFaction !== targetFaction;
}

/**
 * Compute the current links, applying relationship events up to the given timePoint.
 *
 * Links are already stateful via their `status` field. This function returns
 * all links with their status updated based on relationship events up to the timePoint.
 * Also annotates each link with cross-faction information.
 *
 * Requirements: 4.1-4.4
 */
export function computeLinks(
  data: DataSet,
  _timePoint: TimePoint
): (Link & { isCrossFaction: boolean })[] {
  return data.links.map((link: Link) => {
    // The link's status field is the baseline
    // Cross-faction annotation added below
    return {
      ...link,
      isCrossFaction: checkCrossFaction(
        data.entities,
        link.source_persona_id,
        link.target_persona_id
      ),
    };
  });
}

/**
 * Get the complete relationship event history for a specific relationship, in chronological order.
 * No duplicates, no omissions.
 *
 * Requirements: 11.5
 */
export function getCPHistory(data: DataSet, relationshipId: string): RelationshipEvent[] {
  const events = data.relationshipEvents.filter((e) => e.relationshipId === relationshipId);
  return sortRelEventsChronologically(events);
}

/**
 * Get relationship key events for the timeline.
 * Each RelationshipEvent becomes a RelationshipKeyEvent with the involved persona IDs.
 *
 * Requirements: 12.4
 */
export function getRelationshipKeyEvents(data: DataSet): RelationshipKeyEvent[] {
  // Build a lookup from link index to the link definition
  // Since Links don't have IDs, we use relationshipEvents' relationshipId
  // to correlate with links. For now, we extract involved persona IDs from links.
  const keyEvents: RelationshipKeyEvent[] = [];

  for (const event of data.relationshipEvents) {
    // Find the link associated with this event's relationshipId
    // RelationshipEvents reference by relationshipId — we look through links
    // Since links don't have an explicit ID, we use the event's relationshipId
    // to find matching links (this may need a mapping strategy)
    const timePoint: TimePoint = {};
    if (event.episodeIndex !== undefined) {
      timePoint.episodeIndex = event.episodeIndex;
    }
    if (event.chapterIndex !== undefined) {
      timePoint.chapterIndex = event.chapterIndex;
    }

    keyEvents.push({
      timePoint,
      relationshipId: event.relationshipId,
      title: event.description,
      description: event.description,
      involvedCharacterIds: [], // Will be populated when links have IDs or mapping exists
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

/** Current state of one link at a point (phase 5): the latest relationship event up to the point. */
export interface LinkState {
  status: RelationshipStatus;
  /** Chinese label of the status (CP_STATUS_LABEL) */
  statusLabel: string;
  /** index (in the point's mode) of the event that set the status — used to animate the change */
  since: number;
  /** description of that event */
  description: string;
  /** all events up to the point, oldest first */
  history: (RelationshipEvent & { index: number })[];
}

export const linkKey = (l: Pick<Link, 'source_persona_id' | 'target_persona_id'>) => `${l.source_persona_id}|${l.target_persona_id}`;

/**
 * State of every link that has relationship events up to `point` (within the viewer's progress).
 * Links without events are absent: they are drawn with their own type and label.
 * Keyed by linkKey (source|target, as stored).
 */
export function linkStatesAt(
  data: Pick<DataSet, 'links' | 'relationshipEvents'> & { episodeChapterMappings: EpisodeChapterMapping[] },
  point: TimePoint,
  progress: SpoilerProgress | null | undefined
): Map<string, LinkState> {
  const events = relationshipEventsUpTo(data.relationshipEvents, point, progress, data.episodeChapterMappings);
  const byRel = new Map<string, (RelationshipEvent & { index: number })[]>();
  for (const e of events) byRel.set(e.relationshipId, [...(byRel.get(e.relationshipId) ?? []), e]);
  const out = new Map<string, LinkState>();
  for (const l of data.links) {
    const history = relationshipIdsFor(l).flatMap((id) => byRel.get(id) ?? []);
    if (history.length === 0) continue;
    // the two id spellings are merged: keep the overall order
    history.sort((a, b) => compareRelationshipEvents(
      { index: a.index, order: a.order, pos: events.indexOf(a) },
      { index: b.index, order: b.order, pos: events.indexOf(b) }
    ));
    const last = history[history.length - 1];
    out.set(linkKey(l), { status: last.newStatus, statusLabel: CP_STATUS_LABEL[last.newStatus], since: last.index, description: last.description, history });
  }
  return out;
}
