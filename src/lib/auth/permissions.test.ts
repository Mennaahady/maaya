import { describe, expect, it } from 'vitest';
import { AuthorizationError, hasRole, requireRole, type Session } from './server';

describe('server-side authorization', () => {
  it('denies anonymous and ordinary users from moderation access', () => {
    const user: Session = { userId: 'user-1', roles: ['user'] };
    expect(hasRole(null, 'moderator')).toBe(false);
    expect(hasRole(user, 'moderator')).toBe(false);
    expect(hasRole(user, 'admin')).toBe(false);
  });

  it('allows moderator and admin roles at their appropriate levels', () => {
    const moderator: Session = { userId: 'mod-1', roles: ['moderator'] };
    const admin: Session = { userId: 'admin-1', roles: ['admin'] };
    expect(hasRole(moderator, 'moderator')).toBe(true);
    expect(hasRole(moderator, 'admin')).toBe(false);
    expect(hasRole(admin, 'moderator')).toBe(true);
    expect(hasRole(admin, 'admin')).toBe(true);
  });

  it('fails closed while no authentication provider is configured', async () => {
    await expect(requireRole('moderator')).rejects.toBeInstanceOf(AuthorizationError);
  });
});
