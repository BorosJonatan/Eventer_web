import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router';

import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Panel } from '../../../components/ui/Panel';
import { TextField } from '../../../components/ui/TextField';
import {
  createEventPath,
  isEventPagePath,
  personalLists,
} from '../../events/routes';
import { signIn, signOut, type LoginError } from '../api';
import { sessionQuery, useCurrentAccount } from '../session-query';

const loginErrors = {
  invalid_credentials: 'Hibás e-mail-cím vagy jelszó.',
  invalid_request: 'Ellenőrizd a megadott adatokat, és próbáld újra.',
  network: 'Megszakadt a kapcsolat. Próbáld újra a bejelentkezést.',
  unexpected: 'Most nem sikerült bejelentkezni. Próbáld újra később.',
} satisfies Record<LoginError, string>;

export function LoginPage() {
  const { state } = useLocation();
  const queryClient = useQueryClient();
  const { data: account, isPending } = useCurrentAccount();
  const [feedback, setFeedback] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const requestInFlight = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const accountId = account?.id;

  useEffect(() => {
    if (!isPending) heading.current?.focus();
  }, [accountId, isPending]);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (requestInFlight.current) return;

    const fields = new FormData(event.currentTarget);
    requestInFlight.current = true;
    setIsSubmitting(true);
    setFeedback('');

    try {
      const result = await signIn({
        email: String(fields.get('email') ?? '').trim(),
        password: String(fields.get('password') ?? ''),
      });
      if (result.status === 'error') {
        setFeedback(loginErrors[result.reason]);
        return;
      }

      await queryClient.cancelQueries({ queryKey: sessionQuery.queryKey });
      if (!(await queryClient.fetchQuery(sessionQuery))) {
        setFeedback(
          'A szerver nem ismerte fel az új munkamenetet. Próbáld újra.',
        );
      }
    } catch {
      setFeedback('Nem sikerült ellenőrizni az új munkamenetet. Próbáld újra.');
    } finally {
      requestInFlight.current = false;
      setIsSubmitting(false);
    }
  }

  async function handleSignOut() {
    if (requestInFlight.current) return;

    requestInFlight.current = true;
    setIsSubmitting(true);
    setFeedback('');

    try {
      await signOut();
      await queryClient.cancelQueries({ queryKey: sessionQuery.queryKey });
      queryClient.setQueryData(sessionQuery.queryKey, null);
    } catch {
      setFeedback('A kijelentkezést nem sikerült megerősíteni. Próbáld újra.');
    } finally {
      requestInFlight.current = false;
      setIsSubmitting(false);
    }
  }

  const returnTo = state?.returnTo;
  if (
    account &&
    typeof returnTo === 'string' &&
    (returnTo === createEventPath ||
      Object.values(personalLists).some((list) => list.path === returnTo) ||
      isEventPagePath(returnTo))
  ) {
    return <Navigate to={returnTo} state={state?.eventListState} replace />;
  }

  return (
    <main
      id="tartalom"
      tabIndex={-1}
      className="mx-auto max-w-lg px-5 py-12 sm:py-20"
    >
      <Panel>
        <h1
          ref={heading}
          tabIndex={-1}
          className="text-3xl font-semibold tracking-tight"
        >
          {account ? 'Bejelentkezve' : 'Bejelentkezés'}
        </h1>
        {isPending ? (
          <p role="status" className="mt-3 text-muted">
            Munkamenet ellenőrzése…
          </p>
        ) : account ? (
          <>
            <p className="mt-3 wrap-anywhere font-semibold">
              {account.username}
            </p>
            <p className="wrap-anywhere text-muted">{account.email}</p>
            <Alert tone="error" className="mt-3">
              {feedback}
            </Alert>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/" className="btn-primary">
                Események böngészése
              </Link>
              <Button
                variant="secondary"
                onClick={handleSignOut}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Kijelentkezés folyamatban…' : 'Kijelentkezés'}
              </Button>
            </div>
          </>
        ) : (
          <form method="post" onSubmit={handleSubmit} className="mt-6">
            <fieldset disabled={isSubmitting} className="grid min-w-0 gap-4">
              <TextField
                label="E-mail-cím"
                name="email"
                type="email"
                autoComplete="username"
                required
              />
              <TextField
                label="Jelszó"
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
              <Alert tone="error">{feedback}</Alert>
              <Button type="submit" className="justify-self-start">
                Bejelentkezés
              </Button>
              <Link
                to="/regisztracio"
                state={state}
                className="btn-secondary justify-self-start"
              >
                Regisztráció
              </Link>
            </fieldset>
            <p
              role="status"
              className={isSubmitting ? 'mt-3 text-sm text-muted' : 'sr-only'}
            >
              {isSubmitting && 'Bejelentkezés folyamatban…'}
            </p>
          </form>
        )}
      </Panel>
    </main>
  );
}
