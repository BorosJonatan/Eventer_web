import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState, type SubmitEvent } from 'react';
import { Link, Navigate } from 'react-router';

import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Panel } from '../../../components/ui/Panel';
import { TextareaField } from '../../../components/ui/TextareaField';
import { TextField } from '../../../components/ui/TextField';
import { useCurrentAccount } from '../../auth/session-query';
import { createEvent, type CreateEventError } from '../api';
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
          <EventForm />
        )}
      </Panel>
    </main>
  );
}

function EventForm() {
  const queryClient = useQueryClient();
  const [startsAt, setStartsAt] = useState('');
  const [imageSource, setImageSource] = useState<'file' | 'url'>('file');
  const [result, setResult] =
    useState<Awaited<ReturnType<typeof createEvent>>>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const requestInFlight = useRef(false);
  const error = result?.status === 'error' ? result.reason : undefined;

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (requestInFlight.current) return;

    const fields = new FormData(event.currentTarget);
    requestInFlight.current = true;
    setIsSubmitting(true);
    setResult(undefined);

    try {
      const saved = await createEvent(fields);
      setResult(saved);
      if (saved.status === 'created') {
        void queryClient.invalidateQueries({ queryKey: ['public-events'] });
        void queryClient.invalidateQueries({ queryKey: ['personal-events'] });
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
    <form
      className="mt-6 grid gap-5"
      method="post"
      encType="multipart/form-data"
      onChange={() => setResult(undefined)}
      onSubmit={handleSubmit}
    >
      <fieldset disabled={isSubmitting} className="grid min-w-0 gap-5">
        <TextField name="name" label="Esemény neve" required pattern=".*\S.*" />
        <p className="text-sm text-muted">
          Az időpontokat az eszközöd időzónájában add meg (
          {Intl.DateTimeFormat().resolvedOptions().timeZone}).
        </p>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            name="startsAt"
            label="Kezdés"
            type="datetime-local"
            required
            value={startsAt}
            onChange={(event) => setStartsAt(event.currentTarget.value)}
          />
          <TextField
            name="endsAt"
            label="Befejezés (opcionális)"
            type="datetime-local"
            min={startsAt || undefined}
          />
        </div>
        <TextareaField
          name="description"
          label="Leírás"
          required
          onChange={(event) => {
            const field = event.currentTarget;
            field.setCustomValidity(
              field.value && !field.value.trim() ? 'Adj meg leírást.' : '',
            );
          }}
        />
        <TextField name="location" label="Helyszín" required pattern=".*\S.*" />
        <TextField
          name="capacity"
          label="Létszámkorlát (opcionális)"
          type="number"
          min="1"
          step="1"
        />
        <fieldset className="grid min-w-0 gap-3">
          <legend className="mb-2 text-sm font-semibold">Esemény képe</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="imageSource"
                value="file"
                checked={imageSource === 'file'}
                onChange={() => setImageSource('file')}
              />{' '}
              Fájlfeltöltés
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="imageSource"
                value="url"
                checked={imageSource === 'url'}
                onChange={() => setImageSource('url')}
              />{' '}
              Hivatkozás
            </label>
          </div>
          {imageSource === 'file' ? (
            <TextField
              key="file"
              name="imageFile"
              label="Képfájl"
              type="file"
              accept="image/*"
              required
              onChange={(event) => {
                const field = event.currentTarget;
                const file = field.files?.[0];
                field.setCustomValidity(
                  file && !file.type.startsWith('image/')
                    ? 'Válassz képfájlt.'
                    : '',
                );
              }}
            />
          ) : (
            <TextField
              key="url"
              name="imageUrl"
              label="Kép webcíme"
              type="url"
              pattern="https?://.+"
              required
              placeholder="https://…"
              title="Adj meg egy http:// vagy https:// kezdetű webcímet."
            />
          )}
        </fieldset>
        <Button type="submit" className="justify-self-start">
          {isSubmitting ? 'Mentés folyamatban…' : 'Létrehozás'}
        </Button>
      </fieldset>
      <Alert tone="error">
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
    </form>
  );
}
