import { describe, expect, it } from 'vitest';
import { cluster } from './cluster';

const place = (id: string, lat: number, lng: number) => ({ id, kind: 'pharmacy' as const, lat, lng, source: 'directory' as const });
const near = [place('a', 30.0444, 31.2357), place('b', 30.04445, 31.23575), place('c', 30.0445, 31.2358)];
const far = place('d', 30.09, 31.30);

describe('places that would sit on top of each other', () => {
  it('become one counted group, at the middle of them, while the map is zoomed out', () => {
    const groups = cluster([...near, far], 13);
    expect(groups.map(group => group.places.length).sort()).toEqual([1, 3]);
    const three = groups.find(group => group.places.length === 3)!;
    expect(three.point.lat).toBeCloseTo(30.04445, 4);
    expect(three.point.lng).toBeCloseTo(31.23575, 4);
  });

  it('come apart close up, where each can be told from the next', () => {
    expect(cluster(near, 18)).toHaveLength(3);
  });

  it('never leaves two groups drawn on top of each other', () => {
    // A tight row of places that straddles more than one square of the screen.
    const row = Array.from({ length: 60 }, (_, i) => place('r' + i, 30.0444 + (i % 6) * 0.0011, 31.2357 + i * 0.0004));
    const groups = cluster(row, 13);
    const px = 256 * 2 ** 13 / 360;
    for (const [i, a] of groups.entries()) for (const b of groups.slice(i + 1)) {
      const apart = Math.hypot((a.point.lng - b.point.lng) * px, (a.point.lat - b.point.lat) * px / Math.cos(30.0444 * Math.PI / 180));
      expect(apart).toBeGreaterThan(40);
    }
  });

  it('loses and repeats nothing', () => {
    const ids = cluster([...near, far], 11).flatMap(group => group.places.map(item => item.id)).sort();
    expect(ids).toEqual(['a', 'b', 'c', 'd']);
    expect(cluster([], 13)).toEqual([]);
  });
});
