/**
 * Shareable view state in the URL query string.
 *
 *   ?v=story           view: graph (default) | story
 *   &m=god             mode: surface (default) | god
 *   &t=e491 / t=c595   time point: anime episode / manga chapter
 *   &sel=e_akai        selected person (entity or persona id)
 *   &sup=1             show supporting characters
 *   &co=1              show co-appearance lines
 *   &off=OTHER,PSB     faction / sub-faction filters switched off
 *   &flip=e_akai,...   masked moles already flipped (surface mode)
 *
 * Spoiler progress is NOT in the URL (it is the viewer's own, kept in localStorage);
 * a shared time point is clamped to the receiver's progress.
 */
import type { TimePoint } from '../types';

export interface UrlViewState {
  view: 'graph' | 'story';
  godEye: boolean;
  time?: TimePoint;
  selected?: string;
  showSupporting: boolean;
  showCoAppearance: boolean;
  filtersOff: string[];
  flipped: string[];
}

export const DEFAULT_URL_STATE: UrlViewState = {
  view: 'graph',
  godEye: false,
  showSupporting: false,
  showCoAppearance: false,
  filtersOff: [],
  flipped: [],
};

const ID_RE = /^[a-z][a-z0-9_]*$/i;
const list = (v: string | null) =>
  (v ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && ID_RE.test(s));

export function parseUrlState(search: string): UrlViewState {
  const q = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const state: UrlViewState = { ...DEFAULT_URL_STATE, filtersOff: [], flipped: [] };
  if (q.get('v') === 'story') state.view = 'story';
  if (q.get('m') === 'god') state.godEye = true;
  const t = q.get('t');
  const tm = t?.match(/^([ec])(\d{1,5})$/);
  if (tm) {
    const n = Number(tm[2]);
    if (n > 0) state.time = tm[1] === 'e' ? { episodeIndex: n } : { chapterIndex: n };
  }
  const sel = q.get('sel');
  if (sel && ID_RE.test(sel)) state.selected = sel;
  state.showSupporting = q.get('sup') === '1';
  state.showCoAppearance = q.get('co') === '1';
  state.filtersOff = list(q.get('off'));
  state.flipped = list(q.get('flip'));
  return state;
}

/** Serialise; default values are omitted so the plain URL stays clean. */
export function serializeUrlState(s: UrlViewState): string {
  const q = new URLSearchParams();
  if (s.view !== 'graph') q.set('v', s.view);
  if (s.godEye) q.set('m', 'god');
  if (s.time?.episodeIndex !== undefined) q.set('t', `e${s.time.episodeIndex}`);
  else if (s.time?.chapterIndex !== undefined) q.set('t', `c${s.time.chapterIndex}`);
  if (s.selected) q.set('sel', s.selected);
  if (s.showSupporting) q.set('sup', '1');
  if (s.showCoAppearance) q.set('co', '1');
  if (s.filtersOff.length) q.set('off', [...s.filtersOff].sort().join(','));
  if (s.flipped.length && !s.godEye) q.set('flip', [...s.flipped].sort().join(','));
  const str = q.toString().replace(/%2C/g, ',');
  return str ? `?${str}` : '';
}
