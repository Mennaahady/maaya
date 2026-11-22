export type Role = 'user' | 'moderator' | 'admin';

export type Session = {
  userId: string;
  roles: Role[];
};

const ROLE_LEVEL: Record<Role, number> = {
  user: 1,
  moderator: 2,
  admin: 3,
};

export function hasRole(session: Session | null, requiredRole: Role): boolean {
  if (!session) return false;
  return session.roles.some((role) => ROLE_LEVEL[role] >= ROLE_LEVEL[requiredRole]);
}
