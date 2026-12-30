import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import manageConsultationHandler from './api/manage-consultation.js'
import sendConsultationHandler from './api/send-consultation.js'
import sendContactHandler from './api/send-contact.js'
import sendOrderHandler from './api/send-order.js'

function apiPlugin() {
  return {
    name: 'api-server-routes',
    configureServer(server) {
      server.middlewares.use('/api/send-order', (req, res) => {
        sendOrderHandler(req, res)
      })
      server.middlewares.use('/api/send-contact', (req, res) => {
        sendContactHandler(req, res)
      })
      server.middlewares.use('/api/send-consultation', (req, res) => {
        sendConsultationHandler(req, res)
      })
      server.middlewares.use('/api/manage-consultation', (req, res) => {
        manageConsultationHandler(req, res)
      })
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Vite runs this again in the same process when a .env file changes, and loadEnv prefers what the process already holds.
  // Setting the current values aside first lets a changed password take effect without stopping the server.
  const mailSettings = ['SMTP_USER', 'SMTP_PASS', 'RECIPIENT_EMAIL', 'CONSULTATION_SECRET', 'SITE_URL'].map((key) => [key, process.env[key]])
  for (const [key] of mailSettings) delete process.env[key]
  const env = loadEnv(mode, process.cwd(), '')
  for (const [key, current] of mailSettings) {
    const value = env[key] || current
    if (value) process.env[key] = value
  }
  return {
  plugins: [react(), apiPlugin()],
  server: {
    port: 5173,
    open: false,
    watch: {
      usePolling: true,
      interval: 200,
    },
  },
  }
})
