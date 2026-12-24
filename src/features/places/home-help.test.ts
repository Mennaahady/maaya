import { describe, expect, it } from 'vitest';
import { ADDABLE_GROUPS, DIRECTORY_ONLY_KINDS, groupOf, PLACE_GROUPS, PLACE_KINDS } from './types';

describe('home help kinds', () => {
  it('lists a home help group, and puts painters and locksmiths under home repair', () => {
    expect(PLACE_GROUPS.find(group => group.id === 'home')?.kinds).toEqual(['cleaning', 'domestic', 'pest', 'mover', 'laundry']);
    expect(PLACE_GROUPS.map(group => group.id).indexOf('home')).toBe(PLACE_GROUPS.map(group => group.id).indexOf('repair') + 1);
    expect(groupOf('mover')).toBe('home');
    expect(groupOf('painter')).toBe('repair');
    expect(groupOf('locksmith')).toBe('repair');
  });

  it('offers people only the kinds the shared-places table accepts when they add a place', () => {
    expect([...DIRECTORY_ONLY_KINDS].sort()).toEqual(['cleaning', 'domestic', 'laundry', 'locksmith', 'mover', 'painter', 'pest']);
    expect(ADDABLE_GROUPS.flatMap(group => group.kinds)).toEqual(PLACE_KINDS.filter(kind => !DIRECTORY_ONLY_KINDS.includes(kind)));
    expect(ADDABLE_GROUPS.map(group => group.id)).not.toContain('home');
  });
});
