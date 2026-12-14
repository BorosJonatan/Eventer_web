import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { Link, Navigate } from 'react-router';

import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Panel } from '../../../components/ui/Panel';
import { useCurrentAccount } from '../../auth/session-query';
import { createEvent, type CreateEventError } from '../api';
import { EventForm } from '../EventForm';
import { invalidateEventLists } from '../event-query';
import { createEventPath } from '../routes';

const errorMessages = {
  authentication_required: 'A mentéshez jelentkezz be újra.',
  invalid_request: 'Ellenőrizd a megadott időpontokat és eseményadatokat.',
  payload_too_large:
    'A kérés mérete legfeljebb 10 MiB lehet. Válassz kisebb képfájlt.',
  network: 'A kapcsolat megszakadt. Nem sikerült visszaigazolni a mentést.',
  unexpected: 'Most nem sikerült menteni az eseményt. Próbáld újra később.',
} satisfies Record<CreateEventError, string>;

export function CreateEventPage() {
  const session = useCurrentAccount();
  if (session.isSuccess && !session.data) {
    return (
      <Navigate
        to="/bejelentkezes"
        state={{ returnTo: createEventPath }}
        replace
      />
    );
  }

  return (
    <main
      id="tartalom"
      tabIndex={-1}
      className="mx-auto max-w-2xl px-5 py-12 sm:py-16"
    >
      <Panel>
        <h1 className="text-3xl font-semibold tracking-tight">
          Esemény létrehozása
        </h1>
        {session.isPending ? (
          <p role="status" className="mt-4 text-muted">
            Munkamenet ellenőrzése…
          </p>
        ) : session.isError && !session.data ? (
          <div className="mt-4 grid justify-items-start gap-3">
            <Alert tone="error">
              Nem sikerült ellenőrizni a bejelentkezést.
            </Alert>
            <Button variant="secondary" onClick={() => void session.refetch()}>
              Újrapróbálás
            </Button>
          </div>
        ) : (
          <CreateEventForm />
        )}
      </Panel>
    </main>
  );
}

function CreateEventForm() {
  const queryClient = useQueryClient();
  const [result, setResult] =
    useState<Awaited<ReturnType<typeof createEvent>>>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const requestInFlight = useRef(false);
  const error = result?.status === 'error' ? result.reason : undefined;

  async function handleSave(fields: FormData) {
    if (requestInFlight.current) return;

    requestInFlight.current = true;
    setIsSubmitting(true);
    setResult(undefined);

    try {
      const saved = await createEvent(fields);
      setResult(saved);
      if (saved.status === 'created') {
        void invalidateEventLists(queryClient);
      }
    } finally {
      requestInFlight.current = false;
      setIsSubmitting(false);
    }
  }

  if (result?.status === 'created') {
    return (
      <Navigate to={`/esemeny/${encodeURIComponent(result.id)}`} replace />
    );
  }

  return (
    <>
      <EventForm
        isSaving={isSubmitting}
        onChange={() => setResult(undefined)}
        onSave={(fields) => void handleSave(fields)}
      />
      <Alert tone="error" className="mt-5">
        {error && errorMessages[error]}
        {error === 'authentication_required' && (
          <Link
            to="/bejelentkezes"
            state={{ returnTo: createEventPath }}
            className="ml-2 underline"
          >
            Bejelentkezés
          </Link>
        )}
      </Alert>
    </>
  );
}
