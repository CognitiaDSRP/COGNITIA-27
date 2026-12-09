import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'

/**
 * Dev-only stand-in for screenshot storage: POST /__proof-upload?name=... saves the payment
 * screenshot under .proof-uploads/ and GET /proof-uploads/<name> serves it, so the backend on the
 * same machine can download it and copy it into Google Drive (see src/services/proofUpload.ts).
 */
function proofUploads(): Plugin {
  const dir = path.resolve(import.meta.dirname, '.proof-uploads')
  const TYPES: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' }
  return {
    name: 'proof-uploads',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__proof-upload', (req, res) => {
        const name = new URL(req.url ?? '', 'http://dev').searchParams.get('name') ?? ''
        if (req.method !== 'POST' || !/^[A-Za-z0-9-]{1,80}\.(png|jpg|webp)$/.test(name)) {
          res.statusCode = 400
          res.end('bad request')
          return
        }
        const chunks: Buffer[] = []
        let size = 0
        req.on('data', (c: Buffer) => {
          size += c.length
          if (size <= 15 * 1024 * 1024) chunks.push(c)
        })
        req.on('end', () => {
          if (size > 15 * 1024 * 1024 || size === 0) {
            res.statusCode = 413
            res.end('too large')
            return
          }
          fs.mkdirSync(dir, { recursive: true })
          fs.writeFileSync(path.join(dir, name), Buffer.concat(chunks))
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ url: `http://${req.headers.host ?? 'localhost:5173'}/proof-uploads/${name}` }))
        })
      })
      server.middlewares.use('/proof-uploads', (req, res, next) => {
        const name = decodeURIComponent((req.url ?? '').replace(/^\//, '').split('?')[0])
        const file = path.join(dir, name)
        if (!/^[A-Za-z0-9-]{1,80}\.(png|jpg|webp)$/.test(name) || !fs.existsSync(file)) return next()
        res.setHeader('Content-Type', TYPES[name.split('.').pop()!])
        fs.createReadStream(file).pipe(res)
      })
    },
  }
}

/** Where the backend runs in development. */
const CATALYST_URL = process.env.CATALYST_URL ?? 'http://localhost:8000'

export default defineConfig({
  plugins: [react(), tailwindcss(), proofUploads()],
  build: {
    // libraries in their own files: they change rarely, so browsers keep them cached across releases
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\/](react|react-dom|scheduler|react-router|react-router-dom|cookie|set-cookie-parser)[\/]/ },
            { name: 'motion', test: /node_modules[\/](framer-motion|motion-dom|motion-utils)[\/]/ },
            { name: 'query', test: /node_modules[\/]@tanstack[\/]/ },
          ],
        },
      },
    },
  },
  server: {
    // the site calls /api/...; forward it to the backend so the browser never needs CORS
    proxy: {
      '/api': { target: CATALYST_URL, changeOrigin: true, rewrite: (p) => p.replace(/^\/api/, '') },
    },
  },
})
