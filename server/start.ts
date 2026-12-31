import { onlineServer, serverDefaults } from './hub'

function limit(name: string, fallback: number, min: number, max: number) {
  const value = process.env[name] ? Number(process.env[name]) : fallback
  if (!Number.isInteger(value) || value < min || value > max) throw new Error('Invalid ' + name)
  return value
}

const host = process.env.FEATHER_HOST || '127.0.0.1'
const port = limit('FEATHER_PORT', 3014, 1, 65535)
const origins = process.env.FEATHER_ORIGINS?.split(',').map((value) => value.trim()) ?? serverDefaults.origins
if (!origins.length || origins.some((value) => {
  const u = new URL(value)
  return !['http:', 'https:'].includes(u.protocol) || u.origin !== value
})) throw new Error('Invalid FEATHER_ORIGINS')

const online = onlineServer({
  origins,
  graceMs: limit('FEATHER_GRACE_MS', serverDefaults.graceMs, 5000, 180000),
  idleMs: limit('FEATHER_IDLE_MS', serverDefaults.idleMs, 60000, 7200000),
  maxClients: limit('FEATHER_MAX_CLIENTS', serverDefaults.maxClients, 2, 1024),
  maxPerIp: limit('FEATHER_MAX_PER_IP', serverDefaults.maxPerIp, 2, 1024)
})
online.server.listen(port, host, () => console.info('Feather Cricket online listening on %s:%d', host, port))
let closing = false
async function stop() {
  if (closing) return
  closing = true
  const metrics = online.metrics()
  await online.close()
  console.info('Feather Cricket online stopped', metrics)
}
process.on('SIGINT', () => void stop())
process.on('SIGTERM', () => void stop())
