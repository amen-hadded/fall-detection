import express from 'express'
import { SensorDetector, parseReading } from './detector.js'

const FIELDS = ['name', 'surname', 'email', 'phone', 'address', 'emergencyContact', 'emergencyPhone', 'healthStatus']

function readPerson(body) {
  const person = Object.fromEntries(FIELDS.map((f) => [f, String(body?.[f] ?? '').trim()]))
  person.age = Number(body?.age)
  if (!person.name || !person.surname) return { error: 'Le nom et le prénom sont obligatoires.' }
  if (!Number.isInteger(person.age) || person.age < 0 || person.age > 130) return { error: 'Âge invalide.' }
  return { person }
}

// Les guillemets protègent le CSV ; l'apostrophe empêche un tableur d'exécuter une formule.
const csvCell = (value) => {
  const text = String(value ?? '')
  return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`
}

export function createApp({ store, defaultPersonId = '', detector = new SensorDetector() }) {
  const app = express()
  const listeners = new Set()
  app.use(express.json(), express.text({ type: 'text/plain' }))

  const route = (handler) => (req, res, next) => handler(req, res).catch(next)
  const notFound = (res) => res.status(404).json({ error: 'Introuvable.' })

  async function saveFall(etat, personId, readings = [], now = new Date()) {
    const fall = await store.falls.add({
      etat, date: now, heure: now.toTimeString().slice(0, 8), person_id: personId, readings,
    })
    for (const res of listeners) res.write(`data: ${JSON.stringify(fall)}\n\n`)
    return fall
  }

  // Bracelet : une mesure toutes les 200 ms
  app.post('/data', route(async (req, res) => {
    const reading = typeof req.body === 'string' && parseReading(req.body)
    if (!reading) return res.status(400).json({ error: 'Format attendu : ax,ay,az,gx,gy,gz,température' })
    const personId = String(req.query.person ?? defaultPersonId)
    const readings = detector.add(personId, reading)
    if (!readings) return res.json({ fall: false })
    await saveFall('chute par capteur', personId, readings)
    res.status(201).json({ fall: true })
  }))

  // Caméra : une chute déjà confirmée pendant 5 secondes
  app.post('/falls', route(async (req, res) => {
    res.status(201).json(await saveFall('Chute', String(req.body?.person_id ?? defaultPersonId)))
  }))

  app.get('/falls', route(async (req, res) => {
    const falls = await store.falls.list()
    res.json(falls.map(({ readings, ...fall }) => fall))
  }))

  app.get('/falls.csv', route(async (req, res) => {
    const people = new Map((await store.people.list()).map((p) => [p.id, `${p.name} ${p.surname}`]))
    const rows = (await store.falls.list()).map((f) =>
      [new Date(f.date).toISOString(), f.heure, f.etat, people.get(f.person_id) ?? f.person_id])
    res.type('text/csv').attachment('chutes.csv')
      .send([['date', 'heure', 'etat', 'personne'], ...rows].map((r) => r.map(csvCell).join(',')).join('\n'))
  }))

  // Alertes en direct (Server-Sent Events)
  app.get('/falls/stream', (req, res) => {
    res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' }).flushHeaders()
    listeners.add(res)
    req.on('close', () => listeners.delete(res))
  })

  app.get('/falls/:id', route(async (req, res) => {
    const fall = await store.falls.get(req.params.id)
    if (!fall) return notFound(res)
    res.json({ ...fall, person: await store.people.get(fall.person_id) })
  }))

  app.get('/people', route(async (req, res) => res.json(await store.people.list())))
  app.post('/people', route(async (req, res) => {
    const { person, error } = readPerson(req.body)
    if (error) return res.status(400).json({ error })
    res.status(201).json(await store.people.add(person))
  }))
  app.put('/people/:id', route(async (req, res) => {
    const { person, error } = readPerson(req.body)
    if (error) return res.status(400).json({ error })
    const saved = await store.people.update(req.params.id, person)
    return saved ? res.json(saved) : notFound(res)
  }))
  app.delete('/people/:id', route(async (req, res) =>
    (await store.people.remove(req.params.id)) ? res.status(204).end() : notFound(res)))

  app.use((err, req, res, next) => {
    if (err.status && err.status < 500) return res.status(err.status).json({ error: 'Requête invalide.' })
    console.error(err)
    res.status(500).json({ error: 'Erreur interne du serveur.' })
  })
  return app
}
