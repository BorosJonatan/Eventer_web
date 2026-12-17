export const invitationRoleLabels = {
  helper: 'Segítő',
  leader: 'Vezető',
} as const;

export type InvitationRole = keyof typeof invitationRoleLabels;
export type InvitationDecision = 'accepted' | 'declined';

export type EventTeamMember = {
  id: string;
  name: string;
  role: 'admin' | InvitationRole;
};

export type PendingInvitation = {
  id: string;
  email: string;
  role: InvitationRole;
};

export type ReceivedInvitation = {
  id: string;
  role: InvitationRole;
  event: { id: string; name: string; startsAt: string };
};

export function isInvitationRole(value: unknown): value is InvitationRole {
  return value === 'helper' || value === 'leader';
}
