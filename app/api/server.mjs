// One browser and one Unreal window on this computer.
import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const targets = new Map([['overview', null], ['A', 'gate'], ['B', 'garden']])
export function createSession(log = () => {}) {
  const peers = { web: null, engine: null }
  let revision, view, arrived, point, online = false
  function select(next) {
    revision = randomUUID()
    view = next
    arrived = false
    point = null
    log('select', revision, next)
  }
  select('overview')
  return (peer, data, now = Date.now()) => {
    if (!['engine', 'web'].includes(peer) || !/^[a-zA-Z0-9-]{1,64}$/.test(data?.id ?? '') ||
        typeof data.id !== 'string') throw Error('invalid peer')
    for (const role of ['web', 'engine']) {
      if (peers[role] && now - peers[role].at > 1800) peers[role] = null
    }
    const changed = peers[peer]?.id !== data.id
    if (changed && peers[peer]) throw Error('this role is already connected')
    peers[peer] = { id: data.id, at: now }
    const paired = !!(peers.web && peers.engine)
    if (online !== paired || (changed && paired)) {
      online = paired
      log(online ? 'paired' : 'offline')
      select('overview')
    }
    if (online && data.revision === revision) {
      if (peer === 'web' && arrived && targets.has(data.select)) select(data.select)
      if (peer === 'engine' && !arrived && data.arrived === view) {
        arrived = true
        log('arrived', revision, view)
      } else if (peer === 'engine' && arrived && data.point && targets.get(view) === data.point) {
        point = data.point
        log('point', revision, point)
      }
    }
    return { online, revision, view, arrived, point }
  }
}

export function createRelay(log) {
  const update = createSession(log)
  return createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    const finish = (code, body, type = 'text/plain') => {
      res.writeHead(code, { 'Content-Type': type + '; charset=utf-8' })
      res.end(body)
    }
    const host = '127.0.0.1:' + req.socket.localPort
    if (req.headers.host !== host || (req.headers.origin && req.headers.origin !== 'http://' + host))
      return finish(403, 'Local clients only')
    if (req.method === 'GET' && req.url === '/') {
      try { return finish(200, await readFile(new URL('../web/index.html', import.meta.url)), 'text/html') }
      catch { return finish(404, 'Web client not installed') }
    }
    if (req.method !== 'POST' || !['/web', '/engine'].includes(req.url)) return finish(404, 'Not found')
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') return finish(415, 'JSON required')
    try {
      let raw = ''
      for await (const chunk of req) {
        if (raw.length + chunk.length > 1024) return finish(413, 'Request too large')
        raw += chunk
      }
      return finish(200, JSON.stringify(update(req.url.slice(1), JSON.parse(raw))), 'application/json')
    } catch (err) { finish(400, err.message === 'this role is already connected' ? err.message : 'Invalid request') }
  })
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const log = (...args) => console.log(new Date().toISOString(), ...args)
  createRelay(log).listen(18761, '127.0.0.1', () => log('http://127.0.0.1:18761/'))
}
