import { useEffect, useRef, useState, type FormEvent } from 'react';

import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Panel } from '../../../components/ui/Panel';
import { TextField } from '../../../components/ui/TextField';
import type { WorkgroupChange } from './api';
import { workgroupPermissionCategories } from './permissions';
import type { Workgroup, WorkgroupPerson } from './types';

function toggleSelection(selection: string[], id: string, selected: boolean) {
  return selected
    ? [...selection, id]
    : selection.filter((item) => item !== id);
}

export function WorkgroupForm({
  group,
  people,
  isSaving,
  disabled,
  error,
  onCancel,
  onSave,
}: {
  group?: Workgroup;
  people: WorkgroupPerson[];
  isSaving: boolean;
  disabled: boolean;
  error?: string;
  onCancel: () => void;
  onSave: (change: WorkgroupChange) => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [name, setName] = useState('');
  const [memberIds, setMemberIds] = useState(group?.memberIds ?? []);
  const [permissionIds, setPermissionIds] = useState<string[]>([]);

  useEffect(() => {
    heading.current?.focus();
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving || disabled) return;
    if (group) {
      onSave({ kind: 'members', groupId: group.id, memberIds });
    } else if (name.trim()) {
      onSave({
        kind: 'create',
        values: { name: name.trim(), memberIds, permissionIds },
      });
    }
  }

  return (
    <Panel
      className={`@container mt-4${group ? ' workgroup-edit-panel ring-1 ring-[#c7956d]/60' : ''}`}
    >
      <h3 ref={heading} tabIndex={-1} className="mb-4 text-xl font-semibold">
        {group ? `Tagok szerkesztése – ${group.name}` : 'Új munkacsoport'}
      </h3>
      <form onSubmit={submit}>
        <fieldset
          disabled={disabled || isSaving}
          className={`grid min-w-0 items-start gap-5 ${group ? '' : '@min-[42rem]:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]'}`}
        >
          {!group && (
            <div className="@min-[42rem]:col-span-2">
              <TextField
                label="Munkacsoport neve"
                value={name}
                onChange={(event) => setName(event.currentTarget.value)}
                required
              />
            </div>
          )}
          <fieldset className="min-w-0">
            <legend className="mb-2 font-semibold">Tagok</legend>
            {people.length === 0 && (
              <p className="text-sm text-muted">
                Az esemény szervezői névsora üres.
              </p>
            )}
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-2">
              {people.map((person) => (
                <label
                  key={person.id}
                  className="flex items-start gap-2 rounded-control border border-line p-3"
                >
                  <input
                    type="checkbox"
                    className="mt-1 accent-brand"
                    checked={memberIds.includes(person.id)}
                    onChange={(event) =>
                      setMemberIds(
                        toggleSelection(
                          memberIds,
                          person.id,
                          event.currentTarget.checked,
                        ),
                      )
                    }
                  />
                  <span className="min-w-0 wrap-anywhere">{person.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {!group && (
            <fieldset className="min-w-0">
              <legend className="mb-2 font-semibold">Mintajogok</legend>
              <p className="mb-3 text-sm text-muted">
                A kiválasztott jogok a csoport létrehozása után csak
                megtekinthetők.
              </p>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] gap-3">
                {workgroupPermissionCategories.map((category) => (
                  <fieldset
                    key={category.id}
                    className="rounded-control border border-line p-3"
                  >
                    <legend className="px-1 text-sm font-semibold">
                      {category.label}
                    </legend>
                    <div className="grid gap-2">
                      {category.permissions.map((permission) => (
                        <label
                          key={permission.id}
                          className="flex items-start gap-2"
                        >
                          <input
                            type="checkbox"
                            className="mt-1 accent-brand"
                            checked={permissionIds.includes(permission.id)}
                            onChange={(event) =>
                              setPermissionIds(
                                toggleSelection(
                                  permissionIds,
                                  permission.id,
                                  event.currentTarget.checked,
                                ),
                              )
                            }
                          />
                          {permission.label}
                        </label>
                      ))}
                    </div>
                    <Button
                      variant="secondary"
                      className="mt-3 text-sm"
                      disabled={category.permissions.every(({ id }) =>
                        permissionIds.includes(id),
                      )}
                      onClick={() =>
                        setPermissionIds([
                          ...new Set([
                            ...permissionIds,
                            ...category.permissions.map(({ id }) => id),
                          ]),
                        ])
                      }
                    >
                      Összes kijelölése
                    </Button>
                  </fieldset>
                ))}
              </div>
            </fieldset>
          )}
          <div
            className={`flex flex-wrap gap-2 ${group ? '' : '@min-[42rem]:col-span-2'}`}
          >
            <Button type="submit" disabled={!group && !name.trim()}>
              {isSaving
                ? 'Mentés…'
                : group
                  ? 'Tagok mentése'
                  : 'Munkacsoport létrehozása'}
            </Button>
            <Button variant="secondary" onClick={onCancel}>
              Mégse
            </Button>
          </div>
        </fieldset>
        {error && (
          <Alert tone="error" className="mt-3">
            {error}
          </Alert>
        )}
      </form>
    </Panel>
  );
}
