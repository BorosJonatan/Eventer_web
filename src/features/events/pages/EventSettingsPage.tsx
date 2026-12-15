import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import {
  NavLink,
  Navigate,
  useLocation,
  useNavigate,
  useOutletContext,
} from 'react-router';

import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Panel } from '../../../components/ui/Panel';
import { sessionQuery } from '../../auth/session-query';
import {
  deleteEvent,
  EventSettingsError,
  SessionExpiredError,
  updateEvent,
} from '../api';
import { eventPermissions } from '../event-permissions';
import { eventDetailQuery, invalidateEventLists } from '../event-query';
import { EventForm } from '../EventForm';
import type { EventLayoutContext } from '../EventLayout';
import {
  eventOverviewPath,
  eventSections,
  eventSettingsPath,
  personalLists,
  workgroupsSection,
} from '../routes';
import type { EventDetail } from '../types';
import { Workgroups } from '../workgroups/Workgroups';

type SettingsAction = { kind: 'save'; fields: FormData } | { kind: 'delete' };

export function EventSettingsPage({
  showWorkgroups = false,
}: {
  showWorkgroups?: boolean;
}) {
  const { event, accountId, access } = useOutletContext<EventLayoutContext>();
  const { state } = useLocation();
  if (!access.hasPermission(eventSections.settings.requiredPermission)) {
    return <Navigate to={eventOverviewPath(event.id)} state={state} replace />;
  }
  const canManageWorkgroups = access.hasPermission(
    workgroupsSection.requiredPermission,
  );
  if (showWorkgroups && !canManageWorkgroups) {
    return <Navigate to={eventSettingsPath(event.id)} state={state} replace />;
  }

  return (
    <EventSettings
      key={JSON.stringify([event.id, accountId])}
      event={event}
      accountId={accountId}
      canEdit={access.hasPermission(eventPermissions.editSettings)}
      canDelete={access.hasPermission(eventPermissions.deleteEvent)}
      canManageWorkgroups={canManageWorkgroups}
      showWorkgroups={showWorkgroups}
    />
  );
}

function EventSettings({
  event,
  accountId,
  canEdit,
  canDelete,
  canManageWorkgroups,
  showWorkgroups,
}: {
  event: EventDetail;
  accountId: string;
  canEdit: boolean;
  canDelete: boolean;
  canManageWorkgroups: boolean;
  showWorkgroups: boolean;
}) {
  const client = useQueryClient();
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const deleteTitle = useId();
  const dialogTitle = useId();
  const dialogDescription = useId();
  const requestInFlight = useRef(false);
  const [formVersion, setFormVersion] = useState(0);
  const { state } = useLocation();
  const settingsPath = eventSettingsPath(event.id);
  const title = showWorkgroups
    ? workgroupsSection.label
    : eventSections.settings.label;

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${event.name} – ${title} – Eventer`;
    return () => {
      document.title = previousTitle;
    };
  }, [event.name, title]);

  const mutation = useMutation({
    mutationFn: async (action: SettingsAction) =>
      action.kind === 'save'
        ? updateEvent(event, action.fields)
        : deleteEvent(event.id),
    onSuccess: async (saved) => {
      const eventQueries = { queryKey: ['public-event', event.id] };
      await client.cancelQueries(eventQueries);
      void invalidateEventLists(client);

      if (saved) {
        const { queryKey } = eventDetailQuery(event.id, accountId);
        client.setQueryData(queryKey, saved);
        setFormVersion((version) => version + 1);
        void client.invalidateQueries({
          ...eventQueries,
          predicate: ({ queryKey: key }) => key[2] !== accountId,
        });
      } else {
        client.setQueriesData(eventQueries, null);
        void navigate(personalLists.admin.path, { replace: true });
      }
    },
    onError: (error) => {
      if (error instanceof SessionExpiredError) {
        void client.invalidateQueries({ queryKey: sessionQuery.queryKey });
      }
      if (
        error instanceof EventSettingsError &&
        (error.status === 403 || error.status === 404)
      ) {
        void client.invalidateQueries({ queryKey: ['public-event', event.id] });
      }
    },
    onSettled: () => {
      requestInFlight.current = false;
    },
  });
  const isSaving = mutation.isPending && mutation.variables.kind === 'save';
  const isDeleting = mutation.isPending && mutation.variables.kind === 'delete';

  function run(action: SettingsAction) {
    const allowed = action.kind === 'save' ? canEdit : canDelete;
    if (!allowed || !event.isMock || requestInFlight.current) return;
    requestInFlight.current = true;
    mutation.mutate(action);
  }

  return (
    <article className="@container px-5 py-7 sm:px-8 sm:py-10">
      <h1 className="text-3xl font-semibold tracking-tight wrap-anywhere sm:text-5xl">
        {eventSections.settings.label}
      </h1>
      <div className="mt-5 border-b border-line pb-4">
        <nav
          className="event-menu w-fit"
          aria-label="Eseménybeállítások almenüje"
        >
          <NavLink
            to={settingsPath}
            className="event-menu-link"
            end
            state={state}
          >
            Eseményadatok
          </NavLink>
          {canManageWorkgroups && (
            <NavLink
              to={`${settingsPath}/${workgroupsSection.path}`}
              className="event-menu-link"
              end
              state={state}
            >
              {workgroupsSection.label}
            </NavLink>
          )}
        </nav>
      </div>
      {showWorkgroups ? (
        <Workgroups event={event} accountId={accountId} disabled={isDeleting} />
      ) : (
        <div
          className={`mt-6 grid items-start gap-5 ${canDelete ? '@min-[54rem]:grid-cols-[minmax(0,1fr)_15rem] @min-[68rem]:grid-cols-[minmax(0,1fr)_18rem]' : ''}`}
        >
          <Panel className="@container min-w-0">
            {!event.isMock && (canEdit || canDelete) && (
              <p className="mb-4 text-muted">
                Az esemény módosításai jelenleg a helyi mock API-val végezhetők
                el.
              </p>
            )}
            <EventForm
              key={formVersion}
              event={event}
              disabled={!canEdit || !event.isMock || isDeleting}
              isSaving={isSaving}
              onSave={(fields) => run({ kind: 'save', fields })}
            />
            {mutation.isSuccess && mutation.variables.kind === 'save' && (
              <Alert tone="success" className="mt-4">
                Az esemény módosításait mentettük.
              </Alert>
            )}
            {mutation.isError && mutation.variables.kind === 'save' && (
              <SettingsError error={mutation.error} />
            )}
          </Panel>
          {canDelete && (
            <section
              aria-labelledby={deleteTitle}
              className="rounded-panel border border-error-ink/15 bg-error-soft/50 p-5 sm:p-6"
            >
              <h2 id={deleteTitle} className="text-lg font-semibold">
                Esemény törlése
              </h2>
              <p className="mt-2 text-sm text-muted">
                Az esemény, a jelentkezések és a munkacsoportok végleg
                törlődnek.
              </p>
              <Button
                className="mt-4 text-error-ink"
                variant="secondary"
                aria-label={isDeleting ? undefined : 'Esemény törlése'}
                aria-haspopup="dialog"
                disabled={!event.isMock || mutation.isPending}
                onClick={() => dialog.current?.showModal()}
              >
                {isDeleting ? 'Törlés folyamatban…' : 'Törlés'}
              </Button>
              <dialog
                ref={dialog}
                aria-labelledby={dialogTitle}
                aria-describedby={dialogDescription}
                className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-panel border border-line bg-canvas p-6 text-ink shadow-xl backdrop:bg-ink/50"
              >
                <h2 id={dialogTitle} className="text-xl font-semibold">
                  Biztosan törlöd az eseményt?
                </h2>
                <div
                  id={dialogDescription}
                  className="mt-2 wrap-anywhere text-muted"
                >
                  <p className="font-semibold text-ink">{event.name}</p>
                  <p className="mt-2">
                    A törlés végleges, és az eseményhez tartozó jelentkezések és
                    munkacsoportok is törlődnek.
                  </p>
                </div>
                <div className="mt-6 flex flex-wrap justify-end gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => dialog.current?.close()}
                  >
                    Mégse
                  </Button>
                  <Button
                    variant="secondary"
                    className="bg-error-soft text-error-ink"
                    onClick={() => {
                      dialog.current?.close();
                      run({ kind: 'delete' });
                    }}
                  >
                    Igen, törlöm
                  </Button>
                </div>
              </dialog>
              {mutation.isError && mutation.variables.kind === 'delete' && (
                <SettingsError error={mutation.error} />
              )}
            </section>
          )}
        </div>
      )}
    </article>
  );
}

function SettingsError({ error }: { error: Error }) {
  let message = 'Most nem sikerült visszaigazolni a műveletet.';
  if (
    error instanceof EventSettingsError ||
    error instanceof SessionExpiredError
  ) {
    message = error.message;
  } else if (error instanceof TypeError) {
    message = 'A kapcsolat megszakadt. Ellenőrizd az esemény állapotát.';
  }
  return (
    <Alert tone="error" className="mt-4">
      {message}
    </Alert>
  );
}
