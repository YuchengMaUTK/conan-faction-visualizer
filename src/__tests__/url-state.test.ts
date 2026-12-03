import { describe, it, expect } from 'vitest';
import { DEFAULT_URL_STATE, parseUrlState, serializeUrlState, type UrlViewState } from '../engines/url-state';

describe('URL view state', () => {
  it('defaults produce a clean URL and parse back to defaults', () => {
    expect(serializeUrlState(DEFAULT_URL_STATE)).toBe('');
    expect(parseUrlState('')).toEqual(DEFAULT_URL_STATE);
  });

  it('round-trips every field', () => {
    const s: UrlViewState = {
      time: { chapterIndex: 595 }, selected: 'e_akai', group: 'g_akai_family', feedOpen: true,
      showCoAppearance: true, filtersOff: ['PSB', 'OTHER'],
    };
    const qs = serializeUrlState(s);
    expect(qs).toBe('?t=c595&sel=e_akai&g=g_akai_family&feed=1&co=1&off=OTHER,PSB');
    const back = parseUrlState(qs);
    expect(back).toEqual({ ...s, filtersOff: ['OTHER', 'PSB'] });
  });

  it('writes episode time; removed params from earlier links (m=, flip=, v=story, sup=) are ignored', () => {
    const qs = serializeUrlState({ ...DEFAULT_URL_STATE, time: { episodeIndex: 491 } });
    expect(qs).toBe('?t=e491');
    expect(parseUrlState('?m=god&flip=e_akai&v=story&sup=1&t=e491')).toEqual({ ...DEFAULT_URL_STATE, filtersOff: [], time: { episodeIndex: 491 } });
  });

  it('ignores malformed values', () => {
    const s = parseUrlState('?m=x&t=e-4&sel=<script>&g=<b>&off=RED,%3Cb%3E&flip=,,e_a');
    expect(s.time).toBeUndefined();
    expect(s.selected).toBeUndefined();
    expect(s.group).toBeUndefined();
    expect(s.filtersOff).toEqual(['RED']);
    expect(parseUrlState('?t=e0').time).toBeUndefined();
    expect(parseUrlState('t=c12').time).toEqual({ chapterIndex: 12 });
  });
});
