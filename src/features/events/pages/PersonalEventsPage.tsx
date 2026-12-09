import { Navigate } from 'react-router';

import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { useCurrentAccount } from '../../auth/session-query';
import { EventResults } from '../EventResults';
import { personalLists } from '../routes';
import type { EventRole } from '../types';

export function PersonalEventsPage({ role }: { role: EventRole }) {
  const session = useCurrentAccount();
  const list = personalLists[role];
  if (session.isSuccess && !session.data) {
    return (
      <Navigate to="/bejelentkezes" state={{ returnTo: list.path }} replace />
    );
  }
  return (
    <main
      id="tartalom"
      tabIndex={-1}
      className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12"
    >
      <h1 className="mb-6 text-3xl font-semibold tracking-tight sm:text-5xl">
        {list.title}
      </h1>
      {session.data ? (
        <EventResults
          query=""
          personal={{ role, accountId: session.data.id }}
        />
      ) : session.isError ? (
        <>
          <Alert tone="error">Nem sikerült ellenőrizni a bejelentkezést.</Alert>
          <Button variant="secondary" onClick={() => void session.refetch()}>
            Újrapróbálkozás
          </Button>
        </>
      ) : (
        <p role="status">Munkamenet ellenőrzése…</p>
      )}
    </main>
  );
}
