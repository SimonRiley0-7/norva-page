import path from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function localApiPlugin(): Plugin {
  return {
    name: 'local-vercel-api',
    configureServer(server) {
      const env = loadEnv('development', process.cwd(), '')
      for (const [k, v] of Object.entries(env)) {
        if (process.env[k] === undefined) process.env[k] = v
      }

      server.middlewares.use(async (req, res, next) => {
        const urlPath = req.url?.split('?')[0]
        if (
          urlPath !== '/api/waitlist' &&
          urlPath !== '/api/contact' &&
          urlPath !== '/api/admin' &&
          urlPath !== '/api/reddit-auth' &&
          urlPath !== '/api/reddit-discover' &&
          urlPath !== '/api/instagram-leads' &&
          urlPath !== '/api/razorpay'
        ) {
          return next()
        }

        const chunks: Buffer[] = []
        req.on('data', (c: Buffer) => chunks.push(c))
        req.on('end', async () => {
          try {
            const raw = Buffer.concat(chunks).toString('utf8')
            const reqWithBody = req as IncomingMessage & { body?: unknown }
            reqWithBody.body = raw ? JSON.parse(raw) : {}

            const resWithHelpers = res as ServerResponse & {
              status: (code: number) => typeof resWithHelpers
              json: (payload: unknown) => void
            }
            resWithHelpers.status = (code: number) => {
              res.statusCode = code
              return resWithHelpers
            }
            resWithHelpers.json = (payload: unknown) => {
              if (!res.getHeader('Content-Type')) {
                res.setHeader('Content-Type', 'application/json')
              }
              res.end(JSON.stringify(payload))
            }

            const modPath =
              urlPath === '/api/waitlist'
                ? '/api/waitlist.ts'
                : urlPath === '/api/contact'
                  ? '/api/contact.ts'
                  : urlPath === '/api/reddit-auth'
                    ? '/api/reddit-auth.ts'
                    : urlPath === '/api/reddit-discover'
                      ? '/api/reddit-discover.ts'
                      : urlPath === '/api/instagram-leads'
                        ? '/api/instagram-leads.ts'
                        : urlPath === '/api/razorpay'
                          ? '/api/razorpay.ts'
                          : '/api/admin.ts'
            const mod = await server.ssrLoadModule(modPath)
            await mod.default(reqWithBody, resWithHelpers)
          } catch (err) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: String(err) }))
          }
        })
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const rawPubUrl = (
    env.VITE_SUPABASE_URL ||
    env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ''
  ).trim()
  let pubUrl = ''
  if (rawPubUrl) {
    try {
      pubUrl = new URL(rawPubUrl).origin
    } catch {
      pubUrl = rawPubUrl
    }
  }
  const pubKey = (
    env.VITE_SUPABASE_ANON_KEY ||
    env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    ''
  ).trim()

  return {
    plugins: [react(), tailwindcss(), localApiPlugin()],
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(pubUrl),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(pubKey),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
  }
})
