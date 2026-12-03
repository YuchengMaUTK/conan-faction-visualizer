/**
 * CP (romantic) relationships for the CP panel: which pairs are visible at a point, and the
 * relationship state reached by then (confessions, dating...). RelationshipEvents reference a
 * pair through relationshipId "rel-<a>-<b>" (persona ids without the "p_" prefix, either order).
 */
import type { DataSet, EpisodeChapterMapping, Link, RelationshipEvent, RelationshipStatus, TimePoint } from '../types';
import { eventIndexForMode } from './event-engine';
import { isWithinProgress, pointIndex, type SpoilerProgress } from './spoiler';

export const CP_STATUS_LABEL: Record<RelationshipStatus, string> = {
  UNCONFESSED: '未表白',
  CONFESSED: '已表白',
  DATING: '交往中',
  CONFIRMED: '确定关系',
  SEPARATED: '已分离',
};

export interface CPEntry {
  id: string;
  link: Link;
  /** relationship state at the point (latest event, else the link's own status) */
  status?: string;
  /** events up to the point, oldest first */
  history: (RelationshipEvent & { index: number })[];
}

export function relationshipIdsFor(link: Link): string[] {
  const a = link.source_persona_id.replace(/^p_/, '');
  const b = link.target_persona_id.replace(/^p_/, '');
  return [`rel-${a}-${b}`, `rel-${b}-${a}`];
}

export function relationshipEventsUpTo(
  events: RelationshipEvent[],
  point: TimePoint,
  progress: SpoilerProgress | null | undefined,
  mappings: EpisodeChapterMapping[]
): (RelationshipEvent & { index: number })[] {
  const p = pointIndex(point, mappings);
  if (!p) return [];
  return events
    .map((e) => ({ ...e, index: eventIndexForMode(e, p.mode, mappings) ?? Infinity }))
    .filter((e) => e.index <= p.value && isWithinProgress(e, progress, mappings))
    .sort((a, b) => a.index - b.index);
}

/**
 * CP entries at `point`. `links` must already be spoiler-filtered; `drawn` says whether a persona is
 * currently on screen (a CP is listed only when both people are, so hidden identities stay hidden).
 */
export function cpEntries(
  data: DataSet,
  links: Link[],
  point: TimePoint,
  progress: SpoilerProgress | null | undefined,
  drawn: (personaId: string) => boolean
): CPEntry[] {
  const events = relationshipEventsUpTo(data.relationshipEvents, point, progress, data.episodeChapterMappings);
  return links
    .filter((l) => l.type === 'romantic' && drawn(l.source_persona_id) && drawn(l.target_persona_id))
    .map((link) => {
      const ids = relationshipIdsFor(link);
      const history = events.filter((e) => ids.includes(e.relationshipId));
      const last = history[history.length - 1];
      return {
        id: `${link.source_persona_id}--${link.target_persona_id}`,
        link,
        status: last ? CP_STATUS_LABEL[last.newStatus] : link.status ? CP_STATUS_LABEL[link.status as RelationshipStatus] ?? link.status : undefined,
        history,
      };
    });
}
