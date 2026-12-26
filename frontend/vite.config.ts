import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const base = process.env.GITHUB_PAGES === 'true' ? '/startup-intelligence-lab/' : '/';

export default defineConfig({
  base,
  plugins: [react()],
  server: { port: 5173 },
});
