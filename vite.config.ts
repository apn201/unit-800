import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const port = env.PORT || '8790';
  return {
    plugins: [react()],
    server: { proxy: { '/auth': `http://localhost:${port}`, '/api': `http://localhost:${port}` } },
  };
});
