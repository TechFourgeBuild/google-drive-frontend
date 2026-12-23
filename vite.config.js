import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// In dev, the browser talks only to Vite (same origin) and Vite forwards these paths
// to the API gateway. That means no CORS setup and the refresh cookie stays same-site.
const gateway = 'http://localhost:8080'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: Object.fromEntries(['/api', '/files', '/folders', '/search'].map((path) => [path, gateway])),
  },
})