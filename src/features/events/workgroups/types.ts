import type { EventTeamMember } from '../team/types.ts';

export type WorkgroupPerson = EventTeamMember;

export type Workgroup = {
  id: string;
  name: string;
  kind: 'admin' | 'leader' | 'custom';
  memberIds: string[];
  permissionIds: string[];
};

export type EventWorkgroups = {
  groups: Workgroup[];
  people: WorkgroupPerson[];
};

export type NewWorkgroup = Pick<
  Workgroup,
  'name' | 'memberIds' | 'permissionIds'
>;
