import { randomBytes } from 'node:crypto';

import type { accountsMock } from '../routes/accounts.ts';

const demoLeaders = [
  { username: 'Varga Júlia', email: 'julia.varga@eventer.test' },
  { username: 'Szabó Dániel', email: 'daniel.szabo@eventer.test' },
];

const demoHelpers = [
  { username: 'Kiss Nóra', email: 'nora.kiss@eventer.test' },
  { username: 'Tóth Márk', email: 'mark.toth@eventer.test' },
  { username: 'Farkas Emese', email: 'emese.farkas@eventer.test' },
  { username: 'Nagy Lili', email: 'lili.nagy@eventer.test' },
];

export async function seedDemoEventTeam(
  registerAccount: ReturnType<typeof accountsMock>['registerAccount'],
) {
  async function registerDemoPerson(person: {
    username: string;
    email: string;
  }) {
    const account = await registerAccount({
      ...person,
      birthDate: '2000-01-01',
      password: randomBytes(24).toString('base64url'),
    });
    if (!account) throw new Error('Could not register a demo team account');
    return { id: account.id, name: account.username };
  }

  const [leaders, helpers] = await Promise.all([
    Promise.all(demoLeaders.map(registerDemoPerson)),
    Promise.all(demoHelpers.map(registerDemoPerson)),
  ]);

  return {
    demoTeam: {
      leaderIds: new Set([leaders[0].id]),
      helpers: helpers.slice(0, 3),
    },
    starterTeam: { leaderIds: new Set(leaders.map(({ id }) => id)), helpers },
  };
}
