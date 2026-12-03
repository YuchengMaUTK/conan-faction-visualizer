/**
 * Shareable view state in the URL query string.
 *
 *   ?t=e491 / t=c595   time point: anime episode / manga chapter
 *   &sel=e_akai        selected person (entity or persona id)
 *   &g=g_akai_family   highlighted group (quick-access chip)
 *   &feed=1            大事记 (events) panel open
 *   &co=1              show co-appearance lines
 *   &off=BLACK,PSB     faction / sub-faction filters switched off
 *
 * Removed params from earlier versions are ignored: m= / flip= (surface/god switch),
 * v=story (the storyline page, replaced by the 大事记 panel), sup= (everyone is always drawn).
 *
 * Spoiler progress is NOT in the URL (it is the viewer's own, kept in localStorage);
 * a shared time point is clamped to the receiver's progress.
 */
import type { TimePoint } from '../types';

export interface UrlViewState {
  time?: TimePoint;
  selected?: string;
  group?: string;
  feedOpen: boolean;
  showCoAppearance: boolean;
  filtersOff: string[];
}

export const DEFAULT_URL_STATE: UrlViewState = {
  feedOpen: false,
  showCoAppearance: false,
  filtersOff: [],
};

const ID_RE = /^[a-z][a-z0-9_]*$/i;
const list = (v: string | null) =>
  (v ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && ID_RE.test(s));

export function parseUrlState(search: string): UrlViewState {
  const q = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const state: UrlViewState = { ...DEFAULT_URL_STATE, filtersOff: [] };
  const t = q.get('t');
  const tm = t?.match(/^([ec])(\d{1,5})$/);
  if (tm) {
    const n = Number(tm[2]);
    if (n > 0) state.time = tm[1] === 'e' ? { episodeIndex: n } : { chapterIndex: n };
  }
  const sel = q.get('sel');
  if (sel && ID_RE.test(sel)) state.selected = sel;
  const g = q.get('g');
  if (g && ID_RE.test(g)) state.group = g;
  state.feedOpen = q.get('feed') === '1';
  state.showCoAppearance = q.get('co') === '1';
  state.filtersOff = list(q.get('off'));
  return state;
}

/** Serialise; default values are omitted so the plain URL stays clean. */
export function serializeUrlState(s: UrlViewState): string {
  const q = new URLSearchParams();
  if (s.time?.episodeIndex !== undefined) q.set('t', `e${s.time.episodeIndex}`);
  else if (s.time?.chapterIndex !== undefined) q.set('t', `c${s.time.chapterIndex}`);
  if (s.selected) q.set('sel', s.selected);
  if (s.group) q.set('g', s.group);
  if (s.feedOpen) q.set('feed', '1');
  if (s.showCoAppearance) q.set('co', '1');
  if (s.filtersOff.length) q.set('off', [...s.filtersOff].sort().join(','));
  const str = q.toString().replace(/%2C/g, ',');
  return str ? `?${str}` : '';
}
