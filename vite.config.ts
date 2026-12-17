import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

import { seedDemoEventTeam } from './mock-api/data/demo-event-team.ts';
import { accountsMock } from './mock-api/routes/accounts.ts';
import { publicEventsMock } from './mock-api/routes/public-events.ts';

async function createMockPlugins() {
  const accounts = accountsMock((accountId) => {
    events.createStarterEvent(accountId, starterTeam);
  });
  const { demoTeam, starterTeam } = await seedDemoEventTeam(
    accounts.registerAccount,
  );
  const events = publicEventsMock(accounts.getSessionAccount, undefined, {
    getAccountName: accounts.getAccountName,
    getAccountById: accounts.getAccountById,
    getAccountByEmail: accounts.getAccountByEmail,
    demoTeam,
  });
  return [events.plugin, accounts.plugin];
}

export default defineConfig(async ({ mode }) => {
  const { EVENTER_API_TARGET: target } = loadEnv(
    mode,
    process.cwd(),
    'EVENTER_',
  );
  const mockPlugins = target ? [] : await createMockPlugins();
  const proxy = target
    ? {
        '/auth': { target, changeOrigin: true },
        '/events': { target, changeOrigin: true },
        '/sessions': { target, changeOrigin: true },
        '/users': { target, changeOrigin: true },
      }
    : undefined;

  return {
    plugins: [react(), tailwindcss(), ...mockPlugins],
    server: { proxy },
    preview: { proxy },
  };
});
