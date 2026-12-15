export type WorkgroupPerson = {
  id: string;
  name: string;
  role: 'admin' | 'leader' | 'helper';
};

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
