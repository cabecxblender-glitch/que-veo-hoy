import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import handler from './api/recomienda.js'

// Hace funcionar /api en local sin necesidad de Vercel
const apiLocal = {
  name: 'api-local',
  configureServer(server) {
    server.middlewares.use('/api/recomienda', (req, res) => {
      req.query = Object.fromEntries(new URL(req.url, 'http://localhost').searchParams)
      res.status = (codigo) => ((res.statusCode = codigo), res)
      res.json = (datos) => {
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify(datos))
      }
      handler(req, res)
    })
  },
}

export default defineConfig(({ mode }) => {
  process.env.TMDB_TOKEN = loadEnv(mode, process.cwd(), '').TMDB_TOKEN
  return { plugins: [react(), apiLocal] }
})