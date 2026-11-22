import { redirect } from 'next/navigation';
import { AuthorizationError, requireRole } from '@/lib/auth/server';

export default async function AdminPage() {
  try {
    await requireRole('moderator');
  } catch (error) {
    if (error instanceof AuthorizationError) redirect('/');
    throw error;
  }

  return (
    <main className="page-shell">
      <h1>Community care</h1>
      <p>Moderator access is ready to connect once authentication is configured.</p>
    </main>
  );
}
