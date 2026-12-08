import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { libraryApi } from './server/library.js'

export default defineConfig({ plugins: [vue(), libraryApi()] })
