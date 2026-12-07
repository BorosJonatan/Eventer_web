import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { Link, useLocation } from 'react-router';

import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Panel } from '../../../components/ui/Panel';
import { TextField } from '../../../components/ui/TextField';
import { registerAccount, type RegistrationError } from '../api';

const errorMessages = {
  email_in_use: 'Ehhez az e-mail-címhez már tartozik fiók.',
  invalid_request: 'Ellenőrizd a megadott adatokat, és próbáld újra.',
  network:
    'Megszakadt a kapcsolat. Próbálj újra regisztrálni, vagy jelentkezz be, ha a fiók már létrejött.',
  unexpected:
    'Most nem sikerült befejezni a regisztrációt. Próbáld meg később.',
} satisfies Record<RegistrationError, string>;

export function RegisterPage() {
  const { state } = useLocation();
  const [result, setResult] =
    useState<Awaited<ReturnType<typeof registerAccount>>>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const requestInFlight = useRef(false);
  const confirmationHeading = useRef<HTMLHeadingElement>(null);
  const error = result?.status === 'error' ? result.reason : undefined;

  useEffect(() => {
    if (result?.status === 'created') confirmationHeading.current?.focus();
  }, [result]);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (requestInFlight.current) return;

    const fields = new FormData(event.currentTarget);
    requestInFlight.current = true;
    setIsSubmitting(true);
    setResult(undefined);

    try {
      setResult(
        await registerAccount({
          username: String(fields.get('username') ?? '').trim(),
          email: String(fields.get('email') ?? '').trim(),
          password: String(fields.get('password') ?? ''),
          birthDate: String(fields.get('birthDate') ?? ''),
        }),
      );
    } finally {
      requestInFlight.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <main
      id="tartalom"
      tabIndex={-1}
      className="mx-auto max-w-lg px-5 py-12 sm:py-20"
    >
      <Panel>
        {result?.status === 'created' ? (
          <>
            <h1
              ref={confirmationHeading}
              tabIndex={-1}
              className="text-3xl font-semibold tracking-tight"
            >
              Fiók létrehozva
            </h1>
            <p className="mt-3 text-muted">
              Most már bejelentkezhetsz az e-mail-címeddel és a jelszavaddal.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/bejelentkezes" state={state} className="btn-primary">
                Tovább a bejelentkezéshez
              </Link>
            </div>
          </>
        ) : (
          <>
            <h1 className="text-3xl font-semibold tracking-tight">
              Regisztráció
            </h1>
            <form method="post" onSubmit={handleSubmit} className="mt-6">
              <fieldset disabled={isSubmitting} className="grid min-w-0 gap-4">
                <TextField
                  label="Felhasználónév"
                  name="username"
                  autoComplete="username"
                  pattern=".*\S.*"
                  required
                />
                <TextField
                  label="E-mail-cím"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  aria-invalid={error === 'email_in_use' || undefined}
                  aria-describedby={
                    error === 'email_in_use' ? 'registration-error' : undefined
                  }
                />
                <TextField
                  label="Jelszó"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  required
                />
                <TextField
                  label="Születési dátum"
                  name="birthDate"
                  type="date"
                  autoComplete="bday"
                  required
                />
                <Alert tone="error" id="registration-error">
                  {error && errorMessages[error]}
                </Alert>
                <Button type="submit" className="justify-self-start">
                  Fiók létrehozása
                </Button>
              </fieldset>
              <p
                role="status"
                className={isSubmitting ? 'mt-3 text-sm text-muted' : 'sr-only'}
              >
                {isSubmitting && 'Fiók létrehozása folyamatban…'}
              </p>
            </form>
          </>
        )}
      </Panel>
    </main>
  );
}
