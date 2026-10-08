import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// /ai goes to the connector, so the app talks to one origin and there is
// nothing to configure. If the connector is not running the calls 503 and the
// panel says so rather than the page half-working.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5178, open: true,
    proxy: {
      '/ai': { target: 'http://localhost:5179', changeOrigin: true },
      '/api': { target: 'http://localhost:5179', changeOrigin: true },
    },
  },
});
