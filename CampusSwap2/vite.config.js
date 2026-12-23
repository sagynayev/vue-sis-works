import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { campusApi } from './server/api.js'

export default defineConfig({
  plugins: [vue(), campusApi()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/[\\/]node_modules[\\/](?:@vue[\\/]|vue[\\/]|vue-router[\\/]|pinia[\\/])/.test(id)) {
            return 'vue-vendor'
          }
        },
      },
    },
  },
})
