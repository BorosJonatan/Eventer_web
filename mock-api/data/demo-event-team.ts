import { randomBytes } from 'node:crypto';

import type { accountsMock } from '../routes/accounts.ts';

const demoPeople = [
  { username: 'Varga Júlia', email: 'julia.varga@eventer.test' },
  { username: 'Kiss Nóra', email: 'nora.kiss@eventer.test' },
  { username: 'Tóth Márk', email: 'mark.toth@eventer.test' },
  { username: 'Farkas Emese', email: 'emese.farkas@eventer.test' },
];

export async function seedDemoEventTeam(
  registerAccount: ReturnType<typeof accountsMock>['registerAccount'],
) {
  const [leader, ...helpers] = await Promise.all(
    demoPeople.map(async (person) => {
      const account = await registerAccount({
        ...person,
        birthDate: '2000-01-01',
        password: randomBytes(24).toString('base64url'),
      });
      if (!account) throw new Error('Could not register a demo team account');
      return account;
    }),
  );
  return {
    leaderIds: new Set([leader.id]),
    helpers: helpers.map(({ id, username }) => ({ id, name: username })),
  };
}
