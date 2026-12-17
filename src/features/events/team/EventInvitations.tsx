import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useRef, useState, type SubmitEvent } from 'react';

import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Panel } from '../../../components/ui/Panel';
import { SelectField } from '../../../components/ui/SelectField';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { TextField } from '../../../components/ui/TextField';
import { sessionQuery } from '../../auth/session-query';
import { SessionExpiredError } from '../api';
import { eventInvitationsQuery, revokeInvitation, sendInvitation } from './api';
import {
  invitationRoleLabels,
  isInvitationRole,
  type InvitationRole,
} from './types';

type InvitationChange =
  | { kind: 'send'; email: string; role: InvitationRole }
  | { kind: 'revoke'; invitationId: string };

export function EventInvitations({
  eventId,
  accountId,
}: {
  eventId: string;
  accountId: string;
}) {
  const client = useQueryClient();
  const formId = useId();
  const formToggle = useRef<HTMLButtonElement>(null);
  const [formOpen, setFormOpen] = useState(false);
  const query = eventInvitationsQuery(eventId, accountId);
  const invitations = useQuery(query);
  const change = useMutation({
    mutationFn: (action: InvitationChange) => {
      if (action.kind === 'send')
        return sendInvitation(eventId, action.email, action.role);
      return revokeInvitation(eventId, action.invitationId);
    },
    onSuccess: (_result, action) => {
      if (action.kind === 'send') {
        setFormOpen(false);
        formToggle.current?.focus();
      }
    },
    onError: (error) => {
      if (error instanceof SessionExpiredError) {
        void client.invalidateQueries({ queryKey: sessionQuery.queryKey });
      }
    },
    onSettled: () => client.invalidateQueries({ queryKey: query.queryKey }),
  });

  function submitInvitation(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (change.isPending) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '').trim();
    const role = form.get('role');
    if (email && isInvitationRole(role))
      change.mutate({ kind: 'send', email, role });
  }

  return (
    <section className="mt-6" aria-label="Meghívók">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Függő meghívók</h2>
        <Button
          ref={formToggle}
          aria-disabled={change.isPending}
          aria-expanded={formOpen}
          aria-controls={formOpen ? formId : undefined}
          onClick={() => {
            if (change.isPending) return;
            change.reset();
            setFormOpen(!formOpen);
          }}
        >
          {formOpen ? 'Űrlap bezárása' : 'Új ember meghívása'}
        </Button>
      </div>
      {change.isSuccess && (
        <Alert tone="success" className="mb-4">
          {change.variables.kind === 'send'
            ? 'Elküldtük a meghívót.'
            : 'Visszavontad a meghívót.'}
        </Alert>
      )}
      {change.isError && (
        <Alert tone="error" className="mb-4">
          {change.error.message}
        </Alert>
      )}
      <div
        className={
          formOpen
            ? 'grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]'
            : ''
        }
      >
        {formOpen && (
          <Panel>
            <form id={formId} onSubmit={submitInvitation}>
              <fieldset
                disabled={change.isPending}
                className="grid min-w-0 gap-4"
              >
                <TextField
                  name="email"
                  label="E-mail-cím"
                  type="email"
                  required
                />
                <SelectField
                  name="role"
                  label="Szerep"
                  defaultValue=""
                  required
                >
                  <option value="" disabled>
                    Válassz szerepet
                  </option>
                  {Object.entries(invitationRoleLabels).map(([role, label]) => (
                    <option key={role} value={role}>
                      {label}
                    </option>
                  ))}
                </SelectField>
                <Button type="submit" className="justify-self-start">
                  Meghívó küldése
                </Button>
              </fieldset>
            </form>
          </Panel>
        )}
        <Panel>
          {invitations.isPending && <p role="status">Meghívók betöltése…</p>}
          {invitations.isError && (
            <>
              <Alert tone="error">{invitations.error.message}</Alert>
              <Button
                className="mt-3"
                variant="secondary"
                disabled={invitations.isFetching}
                onClick={() => void invitations.refetch()}
              >
                Újrapróbálkozás
              </Button>
            </>
          )}
          {invitations.isSuccess && invitations.data.length === 0 && (
            <p className="text-muted">Nincs függő meghívó.</p>
          )}
          <ul className="divide-y divide-line">
            {invitations.data?.map(({ id, email, role }) => (
              <li
                key={id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="font-medium wrap-anywhere">{email}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
                    {invitationRoleLabels[role]}{' '}
                    <StatusBadge tone="warning">Függőben</StatusBadge>
                  </p>
                </div>
                <Button
                  variant="secondary"
                  disabled={change.isPending}
                  aria-label={`Meghívó visszavonása: ${email}`}
                  onClick={() =>
                    change.mutate({ kind: 'revoke', invitationId: id })
                  }
                >
                  Visszavonás
                </Button>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </section>
  );
}
