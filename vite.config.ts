
import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(() => {
  return {
    // GitHub Pages project URL
    base: '/Sky-metropolis/',

    server: {
      port: 3000,
      host: '0.0.0.0',
      hmr: false,
      ws: false,
    },

    build: {
      target: 'esnext',
      outDir: 'dist',
      emptyOutDir: true,
    },

    plugins: [
      react(),
      {
        name: 'disable-hmr-websocket',
        apply: 'serve',
        enforce: 'post',

        transform(code, id) {
          if (id.includes('vite/dist/client/client.mjs')) {
            return code.replace(
              'transport.connect(createHMRHandler(handleMessage));',
              '// HMR WebSocket disabled'
            );
          }

          return null;
        },
      },
    ],

    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
  };
});
