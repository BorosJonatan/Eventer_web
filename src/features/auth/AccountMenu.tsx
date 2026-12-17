import { useQuery } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router';

import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { InvitationInbox } from '../events/team/InvitationInbox';
import { receivedInvitationsQuery } from '../events/team/api';
import type { Account } from './api';
import { useSignOut } from './session-query';

export function AccountMenu({
  account,
}: {
  account: Account & { isMock: boolean };
}) {
  const menuId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const logout = useSignOut();
  const inbox = useQuery({
    ...receivedInvitationsQuery(account.id),
    enabled: account.isMock,
  });
  const count = inbox.data?.length ?? 0;

  useEffect(() => {
    if (!isOpen) return;
    function handleOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target))
        setIsOpen(false);
    }
    document.addEventListener('pointerdown', handleOutsideClick);
    return () =>
      document.removeEventListener('pointerdown', handleOutsideClick);
  }, [isOpen]);

  function showInvitations() {
    dialog.current?.showModal();
    setIsOpen(false);
    void inbox.refetch();
  }

  async function handleSignOut() {
    try {
      await logout.mutateAsync();
      void navigate('/bejelentkezes', { replace: true });
    } catch {
      // The mutation error is shown in the menu so the user can retry.
    }
  }

  return (
    <div
      ref={root}
      className="relative min-w-0 max-w-full"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setIsOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && isOpen) {
          setIsOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <Button
        ref={trigger}
        variant="secondary"
        className="max-w-full text-sm wrap-anywhere"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="min-w-0">{account.username}</span>
        {count > 0 && <InvitationCount count={count} />}
        <span
          aria-hidden="true"
          className="size-2 shrink-0 -translate-y-0.5 rotate-45 border-r border-b"
        />
      </Button>
      {isOpen && (
        <div
          id={menuId}
          className="absolute end-0 top-full z-30 mt-2 w-52 rounded-control border border-line bg-white p-1.5 text-sm shadow-lg"
        >
          {account.isMock && (
            <button
              type="button"
              aria-haspopup="dialog"
              className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 text-left hover:bg-brand-soft/60"
              onClick={showInvitations}
            >
              Meghívóid
              {count > 0 && <InvitationCount count={count} />}
            </button>
          )}
          <button
            type="button"
            className="min-h-11 w-full rounded-lg px-3 text-left hover:bg-brand-soft/60 disabled:opacity-60"
            disabled={logout.isPending}
            onClick={() => void handleSignOut()}
          >
            {logout.isPending ? 'Kijelentkezés folyamatban…' : 'Kijelentkezés'}
          </button>
          {logout.isError && (
            <Alert tone="error">
              A kijelentkezés nem sikerült. Próbáld újra.
            </Alert>
          )}
        </div>
      )}
      {account.isMock && (
        <InvitationInbox
          dialog={dialog}
          inbox={inbox}
          accountId={account.id}
          onClose={() => trigger.current?.focus({ preventScroll: true })}
        />
      )}
    </div>
  );
}

function InvitationCount({ count }: { count: number }) {
  return (
    <span className="min-w-6 shrink-0 rounded-full bg-brand px-1.5 py-0.5 text-center text-xs text-white">
      {count}
      <span className="sr-only"> függő meghívó</span>
    </span>
  );
}
