import { createApp } from './app.js'

const port = Number(process.env.PORT || 3000)
const host = process.env.HOST || '127.0.0.1'
const { app, close } = createApp()
const server = app.listen(port, host, () => console.log(`Vlog IT is running at http://${host}:${port}`))

function stop() {
  server.close(() => {
    close()
    process.exit(0)
  })
}

process.on('SIGINT', stop)
process.on('SIGTERM', stop)
