import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

import { seedDemoEventTeam } from './mock-api/data/demo-event-team.ts';
import { accountsMock } from './mock-api/routes/accounts.ts';
import { publicEventsMock } from './mock-api/routes/public-events.ts';

export default defineConfig(async ({ mode }) => {
  const { EVENTER_API_TARGET: target } = loadEnv(
    mode,
    process.cwd(),
    'EVENTER_',
  );
  const accounts = target ? undefined : accountsMock();
  const demoTeam =
    accounts && (await seedDemoEventTeam(accounts.registerAccount));
  const proxy = target
    ? {
        '/auth': { target, changeOrigin: true },
        '/events': { target, changeOrigin: true },
        '/sessions': { target, changeOrigin: true },
        '/users': { target, changeOrigin: true },
      }
    : undefined;

  return {
    plugins: [
      react(),
      tailwindcss(),
      accounts &&
        publicEventsMock(accounts.getSessionAccount, undefined, {
          getAccountName: accounts.getAccountName,
          demoTeam,
        }),
      accounts?.plugin,
    ],
    server: { proxy },
    preview: { proxy },
  };
});
