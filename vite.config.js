import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Pas 'zzp-boekhouding' aan naar jouw GitHub repo naam
  base: '/zzp-boekhouding/',
})
