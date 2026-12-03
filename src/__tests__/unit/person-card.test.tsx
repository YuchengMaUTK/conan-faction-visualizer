import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import rawData from '../../../public/conan-data.json';
import type { DataSet, TimePoint } from '../../types';
import PersonCard from '../../components/PersonCard';
import { computeSnapshot } from '../../engines/event-engine';
import { buildScene, snapshotStates } from '../../engines/scene';
import { filterLinksBySpoiler } from '../../engines/spoiler';

const data = rawData as unknown as DataSet;

function furuyaCard(point: TimePoint) {
  const sc = buildScene(data, snapshotStates(computeSnapshot(data, point)), filterLinksBySpoiler(data.links, point, null, data.episodeChapterMappings), point, {
    showSupporting: false, factionFilters: {},
  });
  const node = sc.nodes.find((n) => n.id === 'e_furuya')!;
  return render(<PersonCard node={node} dataSet={data} point={point} mode="chapter" progress={null} onClose={() => {}} onJump={() => {}} />);
}

describe('person card faction label', () => {
  it('Furuya at File 850: 双面 · 立场未明, no 正义阵营 and no 降谷零', () => {
    const { container, unmount } = furuyaCard({ chapterIndex: 850 });
    expect(screen.getByTestId('card-stance').textContent).toBe('双面 · 立场未明');
    expect(container.textContent).not.toContain('正义阵营');
    expect(container.textContent).not.toContain('降谷零');
    unmount();
  });
  it('Furuya at File 900: 正义阵营 · 公安', () => {
    const { unmount } = furuyaCard({ chapterIndex: 900 });
    expect(screen.getByTestId('card-stance').textContent).toBe('正义阵营 · 公安');
    unmount();
  });
});

describe('person card fake death', () => {
  it('shows a 假死 badge after a FAKE_DEATH event, and the status stays alive', () => {
    const point = { episodeIndex: 20 };
    const fake: DataSet = {
      ...data,
      characterEvents: [
        ...data.characterEvents.filter((e) => e.entity_id !== 'e_gin'),
        { id: 'fx1', entity_id: 'e_gin', type: 'JOIN', episodeIndex: 1, description: '' },
        { id: 'fx2', entity_id: 'e_gin', type: 'FAKE_DEATH', episodeIndex: 10, description: '假死测试' },
      ],
    };
    const sc = buildScene(fake, snapshotStates(computeSnapshot(fake, point)), [], point, { showSupporting: false, factionFilters: {} });
    const node = sc.nodes.find((n) => n.entityId === 'e_gin')!;
    expect(node.fakeDead).toBe(true);
    const { container, unmount } = render(<PersonCard node={node} dataSet={fake} point={point} mode="episode" progress={null} onClose={() => {}} onJump={() => {}} />);
    expect(screen.getByTestId('card-fake-badge').textContent).toBe('假死');
    expect(container.textContent).toContain('活跃');
    expect(container.textContent).not.toContain('已死亡');
    unmount();
  });
});

describe('person card text is Chinese', () => {
  it('Hondou Eisuke card: no English template text, event times as 第 N 集', () => {
    const point = { episodeIndex: 500 };
    const sc = buildScene(data, snapshotStates(computeSnapshot(data, point)), [], point, { showSupporting: true, factionFilters: {} });
    const node = sc.nodes.find((n) => n.entityId === 'e_eisuke_hondou' || n.label === '本堂瑛祐');
    expect(node).toBeDefined();
    const { container, unmount } = render(<PersonCard node={node!} dataSet={data} point={point} mode="episode" progress={null} onClose={() => {}} onJump={() => {}} />);
    expect(container.textContent).not.toMatch(/first appearance|EP \d|CH \d/);
    expect(container.querySelector('.ev-when')?.textContent).toMatch(/^第 \d+ 集$/);
    unmount();
  });
});
