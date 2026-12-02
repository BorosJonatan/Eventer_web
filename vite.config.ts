import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

import { publicEventsMock } from './mock-api/routes/public-events.ts';

export default defineConfig(({ mode }) => {
  const { EVENTER_API_TARGET: target } = loadEnv(
    mode,
    process.cwd(),
    'EVENTER_',
  );
  const proxy = target
    ? {
        '/api': { target, changeOrigin: true },
      }
    : undefined;

  return {
    plugins: [react(), tailwindcss(), !target && publicEventsMock()],
    server: { proxy },
    preview: { proxy },
  };
});
