import { defineConfig } from 'vite';

// base relatif: hasil build bisa ditaruh di root domain maupun subfolder.
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 900 } });
