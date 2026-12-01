import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// relative base: works on any GitHub Pages path
export default defineConfig({ base: './', plugins: [react()], server: { fs: { allow: ['..'] } } })
