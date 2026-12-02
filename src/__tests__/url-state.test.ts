import { describe, it, expect } from 'vitest';
import { DEFAULT_URL_STATE, parseUrlState, serializeUrlState, type UrlViewState } from '../engines/url-state';

describe('URL view state', () => {
  it('defaults produce a clean URL and parse back to defaults', () => {
    expect(serializeUrlState(DEFAULT_URL_STATE)).toBe('');
    expect(parseUrlState('')).toEqual(DEFAULT_URL_STATE);
  });

  it('round-trips every field', () => {
    const s: UrlViewState = {
      view: 'story', time: { chapterIndex: 595 }, selected: 'e_akai',
      showSupporting: true, showCoAppearance: true, filtersOff: ['PSB', 'OTHER'],
    };
    const qs = serializeUrlState(s);
    expect(qs).toBe('?v=story&t=c595&sel=e_akai&sup=1&co=1&off=OTHER,PSB');
    const back = parseUrlState(qs);
    expect(back).toEqual({ ...s, filtersOff: ['OTHER', 'PSB'] });
  });

  it('writes episode time; old surface/god params (m=, flip=) from earlier links are ignored', () => {
    const qs = serializeUrlState({ ...DEFAULT_URL_STATE, time: { episodeIndex: 491 } });
    expect(qs).toBe('?t=e491');
    expect(parseUrlState('?m=god&flip=e_akai&t=e491')).toEqual({ ...DEFAULT_URL_STATE, filtersOff: [], time: { episodeIndex: 491 } });
  });

  it('ignores malformed values', () => {
    const s = parseUrlState('?v=nope&m=x&t=e-4&sel=<script>&off=RED,%3Cb%3E&flip=,,e_a');
    expect(s.view).toBe('graph');
    expect(s.time).toBeUndefined();
    expect(s.selected).toBeUndefined();
    expect(s.filtersOff).toEqual(['RED']);
    expect(parseUrlState('?t=e0').time).toBeUndefined();
    expect(parseUrlState('t=c12').time).toEqual({ chapterIndex: 12 });
  });
});
