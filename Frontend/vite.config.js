import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: process.env.GITHUB_ACTIONS ? '/1.NorxyBot/' : '/',
  server: {
    // Quick Tunnels use a different subdomain each time they are created.
    allowedHosts: ['.trycloudflare.com'],
  },
});
