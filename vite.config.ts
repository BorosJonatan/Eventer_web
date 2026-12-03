import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

import { accountsMock } from './mock-api/routes/accounts.ts';
import { publicEventsMock } from './mock-api/routes/public-events.ts';

export default defineConfig(({ mode }) => {
  const { EVENTER_API_TARGET: target } = loadEnv(
    mode,
    process.cwd(),
    'EVENTER_',
  );
  const proxy = target
    ? {
        '/auth': { target, changeOrigin: true },
        '/events': { target, changeOrigin: true },
        '/sessions': { target, changeOrigin: true },
      }
    : undefined;

  return {
    plugins: [
      react(),
      tailwindcss(),
      !target && publicEventsMock(),
      !target && accountsMock(),
    ],
    server: { proxy },
    preview: { proxy },
  };
});
