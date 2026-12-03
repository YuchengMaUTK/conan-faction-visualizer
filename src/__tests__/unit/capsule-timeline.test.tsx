import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import CapsuleTimeline, { type CapsuleTimelineProps } from '../../components/CapsuleTimeline';

const props = (o: Partial<CapsuleTimelineProps> = {}): CapsuleTimelineProps => ({
  mode: 'episode', current: 491, total: 1000, limit: 1000,
  events: [
    { index: 100, title: 'a', kind: 'event' },
    { index: 497, title: 'b', kind: 'reveal' },
  ],
  arcs: [{ id: 'arc1', name: '赤与黑的碰撞', startEpisodeIndex: 425, startChapterIndex: 500 } as CapsuleTimelineProps['arcs'][number]],
  playing: false, speed: 1, progressLabel: '防剧透：未设置',
  onChange: () => {}, onModeChange: () => {}, onPlayToggle: () => {}, onSpeedChange: () => {}, onOpenSpoiler: () => {},
  ...o,
});

describe('capsule timeline', () => {
  it('the handle is the APTX pill; the bubble above it shows episode and arc', () => {
    const { container, unmount } = render(<CapsuleTimeline {...props()} />);
    const pill = screen.getByTestId('timeline-pill');
    expect(pill.querySelectorAll('path').length).toBeGreaterThanOrEqual(2); // red half + white half
    expect(screen.getByTestId('timeline-now').textContent).toBe('第 491 集 · 赤与黑的碰撞');
    // key events are ticks, identity reveals are gold dots
    expect(container.querySelectorAll('.tl-tick')).toHaveLength(1);
    expect(container.querySelectorAll('.tl-dot')).toHaveLength(1);
    expect(container.querySelector('.tl-track')!.className).not.toContain('is-playing');
    unmount();
  });

  it('the pill wobbles only while playing', () => {
    const { container, unmount } = render(<CapsuleTimeline {...props({ playing: true })} />);
    expect(container.querySelector('.tl-track')!.className).toContain('is-playing');
    unmount();
  });

  it('grabbing the pill does not jump the time point', () => {
    const onChange = vi.fn();
    const { unmount } = render(<CapsuleTimeline {...props({ onChange })} />);
    fireEvent.pointerDown(screen.getByTestId('timeline-pill'), { clientX: 0 });
    expect(onChange).not.toHaveBeenCalled();
    unmount();
  });

  it('chapter mode uses 话', () => {
    const { unmount } = render(<CapsuleTimeline {...props({ mode: 'chapter', current: 600 })} />);
    expect(screen.getByTestId('timeline-now').textContent).toBe('第 600 话 · 赤与黑的碰撞');
    unmount();
  });
});
