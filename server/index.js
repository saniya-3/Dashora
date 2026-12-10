import { createServer } from 'node:http'
import { createApp } from './app.js'
import { createStore } from './store.js'

const port = Number(process.env.API_PORT || 3001)
const adminKey = process.env.DASHORA_ADMIN_KEY || (
  process.env.NODE_ENV === 'production'
    ? ''
    : 'local-demo-admin-key-change-before-deploy'
)

if (!adminKey) {
  console.error('DASHORA_ADMIN_KEY must be configured before starting in production.')
  process.exit(1)
}
if (!process.env.DASHORA_ADMIN_KEY) {
  console.warn('Using the local demo admin key. Set DASHORA_ADMIN_KEY in .env before deployment.')
}

const app = createApp({ store: createStore(), adminKey })
const server = createServer(app)

server.listen(port, '127.0.0.1', () => {
  console.log(`Dashora API ready at http://127.0.0.1:${port}`)
})
