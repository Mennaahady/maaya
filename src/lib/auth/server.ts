import 'server-only';
import { hasRole, type Role, type Session } from './permissions';

export { hasRole } from './permissions';
export type { Role, Session } from './permissions';

export class AuthorizationError extends Error {
  constructor() {
    super('You do not have permission to view this page.');
    this.name = 'AuthorizationError';
  }
}

async function getCurrentSession(): Promise<Session | null> {
  // Authentication is intentionally not configured in the foundation phase.
  return null;
}

export async function requireRole(requiredRole: Role): Promise<Session> {
  const session = await getCurrentSession();
  if (!session || !hasRole(session, requiredRole)) throw new AuthorizationError();
  return session;
}

