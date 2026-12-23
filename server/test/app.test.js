import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createApp } from '../src/app.js'
import { SensorDetector, parseReading } from '../src/detector.js'
import { memoryStore, mongoStore } from '../src/store.js'

const REST = '0.1,0.2,9.8,0,0,0,22.4'
const SHOCK = '3.6,16.8,13.5,1,2,3,22.4'

test('une mesure mal formée est refusée', () => {
  assert.equal(parseReading('1,2,3'), null)
  assert.equal(parseReading('1,2,3,4,5,6,x'), null)
  assert.equal(parseReading('1,2,3,,5,6,7'), null)
  assert.equal(parseReading(REST).az, 9.8)
})

test('un choc déclenche une seule alerte pendant 30 secondes', () => {
  const detector = new SensorDetector()
  const shock = parseReading(SHOCK)
  assert.equal(detector.add('a', parseReading(REST), 0), null)
  assert.equal(detector.add('a', shock, 200).length, 2)
  assert.equal(detector.add('a', shock, 400), null)
  assert.ok(detector.add('b', shock, 400), 'une autre personne reste surveillée')
  assert.ok(detector.add('a', shock, 30_200))
})

// Les mêmes tests passent en mémoire et, si TEST_MONGO_URL est défini, sur MongoDB.
const stores = { mémoire: async () => memoryStore() }
if (process.env.TEST_MONGO_URL)
  stores.MongoDB = () => mongoStore(process.env.TEST_MONGO_URL, `fall_test_${process.pid}`)

for (const [name, open] of Object.entries(stores)) {
  let store, server, url
  const send = (path, method, body) => fetch(url + path, {
    method, headers: { 'Content-Type': typeof body === 'string' ? 'text/plain' : 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
  before(async () => {
    store = await open()
    server = createApp({ store }).listen(0)
    await new Promise((done) => server.once('listening', done))
    url = `http://127.0.0.1:${server.address().port}`
  })
  after(async () => {
    server.closeAllConnections()
    server.close()
    await store.drop?.()
    await store.close()
  })

  test(`${name} : du capteur jusqu'à l'alerte et à l'historique`, async () => {
    const person = await (await send('/people', 'POST', { name: '=Lina', surname: 'Test', age: 80 })).json()
    const stream = (await fetch(`${url}/falls/stream`)).body.getReader()

    assert.deepEqual(await (await send(`/data?person=${person.id}`, 'POST', REST)).json(), { fall: false })
    assert.equal((await send(`/data?person=${person.id}`, 'POST', SHOCK)).status, 201)
    assert.match(new TextDecoder().decode((await stream.read()).value), /chute par capteur/)
    await stream.cancel()

    const falls = await (await fetch(`${url}/falls`)).json()
    const fall = await (await fetch(`${url}/falls/${falls[0].id}`)).json()
    assert.equal(fall.person.surname, 'Test')
    assert.equal(fall.readings.length, 2)
    assert.match(await (await fetch(`${url}/falls.csv`)).text(), /"'=Lina Test"/)
  })

  test(`${name} : gestion des personnes`, async () => {
    assert.equal((await send('/people', 'POST', { name: 'Sans âge', surname: 'X' })).status, 400)
    const person = await (await send('/people', 'POST', { name: 'Ali', surname: 'Test', age: 70 })).json()
    const changed = await send(`/people/${person.id}`, 'PUT', { name: 'Ali', surname: 'Test', age: 71 })
    assert.equal((await changed.json()).age, 71)
    assert.equal((await send(`/people/${person.id}`, 'DELETE')).status, 204)
    assert.equal((await send(`/people/${person.id}`, 'DELETE')).status, 404)
    assert.equal((await fetch(`${url}/falls/inconnu`)).status, 404)
  })
}
