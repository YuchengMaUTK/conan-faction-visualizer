import { describe, it, expect } from 'vitest';
import { DEFAULT_URL_STATE, parseUrlState, serializeUrlState, type UrlViewState } from '../engines/url-state';

describe('URL view state', () => {
  it('defaults produce a clean URL and parse back to defaults', () => {
    expect(serializeUrlState(DEFAULT_URL_STATE)).toBe('');
    expect(parseUrlState('')).toEqual(DEFAULT_URL_STATE);
  });

  it('round-trips every field', () => {
    const s: UrlViewState = {
      view: 'story', godEye: false, time: { chapterIndex: 595 }, selected: 'e_akai',
      showSupporting: true, showCoAppearance: true, filtersOff: ['PSB', 'OTHER'], flipped: ['e_kir', 'e_akai'],
    };
    const qs = serializeUrlState(s);
    expect(qs).toBe('?v=story&t=c595&sel=e_akai&sup=1&co=1&off=OTHER,PSB&flip=e_akai,e_kir');
    const back = parseUrlState(qs);
    expect(back).toEqual({ ...s, filtersOff: ['OTHER', 'PSB'], flipped: ['e_akai', 'e_kir'] });
  });

  it('writes god mode and episode time; flips are implied by god mode', () => {
    const qs = serializeUrlState({ ...DEFAULT_URL_STATE, godEye: true, time: { episodeIndex: 491 }, flipped: ['e_akai'] });
    expect(qs).toBe('?m=god&t=e491');
    expect(parseUrlState(qs)).toMatchObject({ godEye: true, time: { episodeIndex: 491 } });
  });

  it('ignores malformed values', () => {
    const s = parseUrlState('?v=nope&m=x&t=e-4&sel=<script>&off=RED,%3Cb%3E&flip=,,e_a');
    expect(s.view).toBe('graph');
    expect(s.godEye).toBe(false);
    expect(s.time).toBeUndefined();
    expect(s.selected).toBeUndefined();
    expect(s.filtersOff).toEqual(['RED']);
    expect(s.flipped).toEqual(['e_a']);
    expect(parseUrlState('?t=e0').time).toBeUndefined();
    expect(parseUrlState('t=c12').time).toEqual({ chapterIndex: 12 });
  });
});
