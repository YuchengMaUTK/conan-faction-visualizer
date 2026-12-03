import { describe, it, expect } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import rawData from '../../../public/conan-data.json';
import type { DataSet, TimePoint } from '../../types';
import PersonCard from '../../components/PersonCard';
import EventsPanel, { type FeedItem } from '../../components/EventsPanel';
import { computeSnapshot } from '../../engines/event-engine';
import { buildScene, snapshotStates } from '../../engines/scene';
import { filterLinksBySpoiler } from '../../engines/spoiler';

const data = rawData as unknown as DataSet;
const sceneAt = (point: TimePoint) =>
  buildScene(data, snapshotStates(computeSnapshot(data, point)), filterLinksBySpoiler(data.links, point, null, data.episodeChapterMappings), point, { factionFilters: {} });

describe('person card relations', () => {
  it('lists Furuya\'s police-academy classmates after File 1021, grouped, and picks a person on click', () => {
    const point = { chapterIndex: 1100 };
    const sc = sceneAt(point);
    const node = sc.nodes.find((n) => n.id === 'e_furuya')!;
    let picked = '';
    const { unmount } = render(<PersonCard node={node} dataSet={data} point={point} mode="chapter" progress={null} onClose={() => {}} onJump={() => {}} scene={sc} onPick={(id) => { picked = id; }} />);
    const rel = screen.getByTestId('card-relations');
    expect(rel.textContent).toContain('朋友 · 同期');
    expect(rel.textContent).toContain('松田阵平');
    fireEvent.click(screen.getByText('松田阵平'));
    expect(picked).toBe('e_jinpei_matsuda');
    unmount();
  });

  it('before File 1021 the classmates are not listed (spoiler guard on relations)', () => {
    const point = { chapterIndex: 1000 };
    const sc = sceneAt(point);
    const node = sc.nodes.find((n) => n.id === 'e_furuya')!;
    const { container, unmount } = render(<PersonCard node={node} dataSet={data} point={point} mode="chapter" progress={null} onClose={() => {}} onJump={() => {}} scene={sc} />);
    expect(container.textContent).not.toContain('警校同期');
    unmount();
  });

  it('movie-only characters carry a 剧场版 tag', () => {
    const point = { episodeIndex: 1 };
    const sc = sceneAt(point);
    const node = sc.nodes.find((n) => n.entityId === 'e_irish')!;
    const { unmount } = render(<PersonCard node={node} dataSet={data} point={point} mode="episode" progress={null} onClose={() => {}} onJump={() => {}} scene={sc} />);
    expect(screen.getByTestId('card-canon').textContent).toBe('剧场版');
    unmount();
  });
});

describe('大事记 panel', () => {
  const items: FeedItem[] = [
    { id: 'a', index: 10, title: '甲登场', kind: 'join', entityId: 'e_a' },
    { id: 'b', index: 20, title: '乙揭晓', kind: 'reveal', entityId: 'e_b', personaId: 'p_b2' },
    { id: 'c', index: 30, title: '甲死亡', kind: 'death', entityId: 'e_a' },
  ];
  const arcs = [{ id: 'arc1', name: '第一篇', description: '', startEpisodeIndex: 1, startChapterIndex: 1 }, { id: 'arc2', name: '第二篇', description: '', startEpisodeIndex: 25, startChapterIndex: 25 }];

  it('groups by arc, marks the current item and greys later ones; clicking jumps', () => {
    let jumped = -1;
    const { container, unmount } = render(<EventsPanel open items={items} arcs={arcs} mode="episode" current={22} focus={null} onClearFocus={() => {}} onJump={(i) => { jumped = i; }} onClose={() => {}} />);
    expect([...container.querySelectorAll('.feed-arc')].map((h) => h.textContent)).toEqual(['— 第一篇 —', '— 第二篇 —']);
    expect(container.querySelector('.is-now')?.textContent).toContain('乙揭晓');
    expect(container.querySelector('.is-future')?.textContent).toContain('甲死亡');
    fireEvent.click(screen.getByText('甲死亡'));
    expect(jumped).toBe(30);
    fireEvent.click(screen.getByRole('button', { name: '死亡' }));
    expect(container.querySelectorAll('.feed-ev')).toHaveLength(1);
    unmount();
  });

  it('only-this-person filter respects which identity the node shows', () => {
    const { container, unmount } = render(<EventsPanel open items={items} arcs={arcs} mode="episode" current={40} focus={{ entityId: 'e_b', personaIds: ['p_b1'], label: '乙' }} onClearFocus={() => {}} onJump={() => {}} onClose={() => {}} />);
    // the reveal names p_b2, which this node does not show yet → hidden
    expect(container.querySelectorAll('.feed-ev')).toHaveLength(0);
    unmount();
  });
});

describe('person card facts (round 2)', () => {
  const card = (entityId: string, point: TimePoint) => {
    const sc = sceneAt(point);
    const node = sc.nodes.find((n) => n.id === entityId || n.entityId === entityId)!;
    return render(<PersonCard node={node} dataSet={data} point={point} mode="episode" progress={null} onClose={() => {}} onJump={() => {}} scene={sc} />);
  };

  it('Toshiro Odagiri: 剧场版第 4 部, 主要登场于剧场版, no placeholder and no "第 1 集" first appearance', () => {
    const { container, unmount } = card('e_toshiro_odagiri', { episodeIndex: 1000 });
    expect(screen.getByTestId('card-first-appearance').textContent).toBe('剧场版第 4 部');
    expect(screen.getByTestId('card-appearances').textContent).toBe('主要登场于剧场版');
    expect(container.textContent).not.toMatch(/—|0 集|第 1 集/);
    unmount();
  });

  it('the Miyano parents are labelled 组织研究员, never 黑衣组织', () => {
    const { container, unmount } = card('e_atsushi_miyano', { episodeIndex: 1200 });
    expect(container.querySelector('.card-tags')?.textContent).toContain('组织研究员');
    expect(container.querySelector('.card-tags')?.textContent).not.toContain('黑衣组织');
    unmount();
  });
});
