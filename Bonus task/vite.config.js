import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5177,
    proxy: { '/api': 'http://127.0.0.1:3001' }
  },
  preview: {
    port: 4177,
    proxy: { '/api': 'http://127.0.0.1:3001' }
  }
});
