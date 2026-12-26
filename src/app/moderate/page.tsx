'use client';

import { ModerationPanel } from '@/components/moderation-panel';
import { getBackend } from '@/infrastructure/backend';

/** Reached by address only. The database, not this page, decides who may use it: only accounts in the moderators table can read or change anything here. */
export default function ModeratePage() {
  return (
    <main className="page-shell moderation-page">
      <h1>Moderation</h1>
      <ModerationPanel backend={getBackend()} />
    </main>
  );
}
