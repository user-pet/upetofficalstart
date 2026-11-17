import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('/@firebase/') || id.includes('/firebase/')) return 'firebase';
          // Its own chunk: the home page sparkles load it lazily, and "/@tsparticles/react/" would otherwise match the React rule below.
          if (id.includes('/@tsparticles/')) return 'particles';
          // Only React's own packages; "@scope/react" packages (icons, particles) stay with their users.
          if (id.includes('/node_modules/react/') || id.includes('/node_modules/react-dom/') || id.includes('/react-router') || id.includes('/@radix-ui/') || id.includes('/@floating-ui/')) return 'react';
          if (id.includes('/framer-motion/') || id.includes('/motion-dom/') || id.includes('/motion-utils/')) return 'motion';
          if (id.includes('/lucide-react/')) return 'icons';
          if (id.includes('/zod/') || id.includes('/re2js/')) return 'validation';
          return undefined;
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src/redesign', import.meta.url)),
    },
  },
  server: {
    host: true,
    port: 8080,
    watch: {
      ignored: ['**/public/profile-background.mp4'],
    },
  },
});
