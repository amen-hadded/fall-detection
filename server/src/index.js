import { createApp } from './app.js'
import { memoryStore, mongoStore } from './store.js'

const demo = process.argv.includes('--demo')
const store = demo
  ? memoryStore()
  : await mongoStore(process.env.MONGO_URL ?? 'mongodb://127.0.0.1:27017', process.env.MONGO_DB)

let defaultPersonId = process.env.PERSON_ID ?? ''
if (demo) {
  const person = await store.people.add({
    name: 'Salma', surname: 'Exemple', age: 74, email: 'salma@example.com', phone: '00 000 000',
    address: 'Tunis', emergencyContact: 'Karim Exemple', emergencyPhone: '00 000 001', healthStatus: 'Bon',
  })
  defaultPersonId = person.id
}

// 0.0.0.0 : le bracelet doit pouvoir joindre l'ordinateur sur le réseau local.
const port = Number(process.env.PORT ?? 3001)
createApp({ store, defaultPersonId }).listen(port, process.env.HOST ?? '0.0.0.0', () =>
  console.log(`Serveur prêt sur http://localhost:${port}${demo ? ' (démonstration, sans base de données)' : ''}`))
