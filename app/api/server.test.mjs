import test from 'node:test'
import assert from 'node:assert/strict'
import { createSession, createRelay } from './server.mjs'

test('T1–T6 • pair, wait, both points, stale ACK, clear, reset and reconnect', () => {
  const update = createSession(console.log)
  let now = 0
  const web = data => update('web', { id: 'screen', ...data }, now)
  const ue = data => update('engine', { id: 'ue', ...data }, now)
  assert.equal(web().online, false)
  let { revision } = ue()
  assert.equal(ue({ revision, arrived: 'overview' }).arrived, true)
  for (const [select, point] of [['A', 'gate'], ['B', 'garden'], ['overview'], ['overview'], ['A', 'gate']]) {
    const prev = revision
    const res = web({ revision, select })
    assert.equal(res.view, select)
    assert.equal(res.arrived, false)
    assert.equal(res.point, null)
    revision = res.revision
    assert.notEqual(revision, prev)
    assert.equal(ue({ revision: prev, arrived: select }).arrived, false)
    assert.equal(ue({ revision, point }).point, null)
    assert.equal(ue({ revision, arrived: select }).arrived, true)
    assert.equal(ue({ revision, point: point === 'gate' ? 'garden' : 'gate' }).point, null)
    if (point) {
      ue({ revision, point })
      ue({ revision, point })
      assert.equal(web().point, point)
    }
  }
  now = 1900
  assert.equal(web({ revision, select: 'B' }).online, false)
  const reconnect = ue({ revision, point: 'gate' })
  assert.equal(reconnect.online, true)
  assert.equal(reconnect.view, 'overview')
  assert.equal(reconnect.point, null)
  assert.equal(reconnect.arrived, false)
  assert.notEqual(reconnect.revision, revision)
  assert.throws(() => update('web', { id:'second' }, now))
})

test('loopback HTTP • isolate clients and reject foreign origins or malformed input', async t => {
  const server = createRelay()
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port
  const post = (path, body, extra) => fetch(url + path, {
    method:'POST', headers:{ 'Content-Type':'application/json', ...extra }, body
  })
  assert.equal((await post('/web','{}',{Origin:'https://example.com'})).status,403)
  assert.equal((await post('/web','{}')).status,400)
  assert.equal((await post('/engine','!'.repeat(1100))).status,413)
  assert.equal((await post('/web','{"id":"a"}')).status,200)
  assert.equal((await (await post('/engine','{"id":"b"}')).json()).online,true)
})
