import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Panel } from '../../../components/ui/Panel';
import { sessionQuery } from '../../auth/session-query';
import { SessionExpiredError } from '../api';
import type { EventDetail } from '../types';
import {
  eventWorkgroupsQuery,
  saveWorkgroup,
  WorkgroupRequestError,
  type WorkgroupChange,
} from './api';
import { workgroupPermissions } from './permissions';
import type { Workgroup, WorkgroupPerson } from './types';
import { WorkgroupForm } from './WorkgroupForm';

type Editor = { kind: 'create' } | { kind: 'members'; groupId: string };

function errorMessage(error: Error, fallback: string) {
  return error instanceof WorkgroupRequestError ||
    error instanceof SessionExpiredError
    ? error.message
    : fallback;
}

export function Workgroups({
  event,
  accountId,
  disabled,
}: {
  event: EventDetail;
  accountId: string;
  disabled: boolean;
}) {
  const client = useQueryClient();
  const options = eventWorkgroupsQuery(event.id, accountId);
  const query = useQuery({ ...options, enabled: event.isMock });
  const [editor, setEditor] = useState<Editor | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const requestInFlight = useRef(false);

  function closeEditor() {
    setEditor(null);
    opener.current?.focus();
  }

  const mutation = useMutation({
    mutationFn: (change: WorkgroupChange) => saveWorkgroup(event.id, change),
    onSuccess: async (saved) => {
      await client.cancelQueries({ queryKey: options.queryKey });
      client.setQueryData(
        options.queryKey,
        (current) =>
          current && {
            ...current,
            groups: current.groups.some(({ id }) => id === saved.id)
              ? current.groups.map((group) =>
                  group.id === saved.id ? saved : group,
                )
              : [...current.groups, saved],
          },
      );
      void client.invalidateQueries({
        queryKey: ['event-workgroups', event.id],
      });
    },
    onError: (error) => {
      if (error instanceof SessionExpiredError) {
        void client.invalidateQueries({ queryKey: sessionQuery.queryKey });
      }
      if (
        error instanceof WorkgroupRequestError &&
        (error.status === 403 || error.status === 404)
      ) {
        void client.invalidateQueries({ queryKey: ['public-event', event.id] });
      }
    },
    onSettled: () => {
      requestInFlight.current = false;
    },
  });

  useEffect(() => {
    if (query.error instanceof SessionExpiredError) {
      void client.invalidateQueries({ queryKey: sessionQuery.queryKey });
    }
  }, [client, query.error]);

  function openEditor(nextEditor: Editor, button: HTMLButtonElement) {
    opener.current = button;
    mutation.reset();
    setEditor(nextEditor);
  }

  function submit(change: WorkgroupChange) {
    if (disabled || requestInFlight.current) return;
    requestInFlight.current = true;
    mutation.mutate(change, { onSuccess: closeEditor });
  }

  const data = query.data;
  const groups = data?.groups.filter(({ kind }) => kind === 'custom') ?? [];
  const editedGroup =
    editor?.kind === 'members'
      ? groups.find(({ id }) => id === editor.groupId)
      : undefined;
  const visibleGroups = editedGroup ? [editedGroup] : groups;
  const formError =
    mutation.error &&
    errorMessage(mutation.error, 'Nem sikerült menteni a munkacsoportot.');
  const formProps = {
    isSaving: mutation.isPending,
    disabled,
    error: formError ?? undefined,
    onCancel: closeEditor,
    onSave: submit,
  };

  return (
    <section className="mt-6" aria-labelledby="workgroups-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="workgroups-title" className="text-2xl font-semibold">
          Munkacsoportok
        </h2>
        {data && !query.isError && (
          <Button
            className="aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
            disabled={disabled}
            aria-disabled={editor !== null}
            onClick={(click) => {
              if (!editor) openEditor({ kind: 'create' }, click.currentTarget);
            }}
          >
            Új munkacsoport
          </Button>
        )}
      </div>
      {!event.isMock ? (
        <p className="mt-3 text-muted">
          A munkacsoportok jelenleg a helyi mock API-val kezelhetők.
        </p>
      ) : query.isError ? (
        <div className="mt-3">
          <Alert tone="error">
            {errorMessage(
              query.error,
              'Nem sikerült betölteni a munkacsoportokat.',
            )}
          </Alert>
          <Button
            variant="secondary"
            className="mt-3"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            Újrapróbálkozás
          </Button>
        </div>
      ) : !data ? (
        <p role="status" className="mt-3 text-muted">
          Munkacsoportok betöltése…
        </p>
      ) : (
        <>
          {(editor?.kind === 'create' || editedGroup) && (
            <WorkgroupForm
              group={editedGroup}
              people={data.people}
              {...formProps}
            />
          )}
          {!editor && mutation.isSuccess && (
            <Alert tone="success" className="mt-3">
              {mutation.variables.kind === 'create'
                ? 'A munkacsoport létrejött.'
                : 'A munkacsoport tagjait mentettük.'}
            </Alert>
          )}
          {groups.length === 0 && !editor && (
            <div className="mt-4">
              <EmptyState title="Még nincs munkacsoport." />
            </div>
          )}
          {visibleGroups.length > 0 && (
            <ul className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,23rem),1fr))] gap-3">
              {visibleGroups.map((group) => (
                <li key={group.id}>
                  <WorkgroupCard
                    group={group}
                    people={data.people}
                    onEdit={(button) => {
                      if (!editor)
                        openEditor(
                          { kind: 'members', groupId: group.id },
                          button,
                        );
                    }}
                    editing={editor !== null}
                    disabled={disabled}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

function WorkgroupCard({
  group,
  people,
  editing,
  disabled,
  onEdit,
}: {
  group: Workgroup;
  people: WorkgroupPerson[];
  editing: boolean;
  disabled: boolean;
  onEdit: (button: HTMLButtonElement) => void;
}) {
  const members = people.filter(({ id }) => group.memberIds.includes(id));
  const permissionNames = group.permissionIds.map(
    (id) =>
      workgroupPermissions.find((permission) => permission.id === id)?.label ??
      id,
  );
  return (
    <Panel className="@container flex h-full flex-col">
      <h3 className="text-xl font-semibold wrap-anywhere">{group.name}</h3>
      <dl className="mt-3 mb-4 grid gap-3 text-sm @min-[24rem]:grid-cols-2">
        <div>
          <dt className="font-semibold">Tagok</dt>
          <dd className="text-muted wrap-anywhere">
            {members.map(({ name }) => name).join(', ') || 'Nincsenek tagok.'}
          </dd>
        </div>
        <div>
          <dt className="font-semibold">Jogok</dt>
          <dd className="text-muted wrap-anywhere">
            {permissionNames.join(', ') || 'Nincs hozzárendelt mintajog.'}
          </dd>
        </div>
      </dl>
      <Button
        className="mt-auto self-start aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
        variant="secondary"
        disabled={disabled}
        aria-disabled={editing}
        aria-label={`Tagok szerkesztése – ${group.name}`}
        onClick={(event) => onEdit(event.currentTarget)}
      >
        Tagok szerkesztése
      </Button>
    </Panel>
  );
}
