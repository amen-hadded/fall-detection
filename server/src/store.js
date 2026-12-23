import { MongoClient, ObjectId } from 'mongodb'

const clean = ({ _id, ...rest }) => ({ id: String(_id), ...rest })

// Les noms de collections et de champs sont ceux du projet d'origine.
export async function mongoStore(uri, name = 'fall_detection') {
  const client = await new MongoClient(uri, { serverSelectionTimeoutMS: 5000 }).connect()
  const db = client.db(name)
  const crud = (collection, sort) => ({
    list: async () => (await collection.find().sort(sort).toArray()).map(clean),
    get: async (id) => {
      const doc = ObjectId.isValid(id) && (await collection.findOne({ _id: new ObjectId(id) }))
      return doc ? clean(doc) : null
    },
    add: async (doc) => ({ id: String((await collection.insertOne({ ...doc })).insertedId), ...doc }),
    update: async (id, doc) => {
      if (!ObjectId.isValid(id)) return null
      const found = await collection.findOneAndUpdate(
        { _id: new ObjectId(id) }, { $set: doc }, { returnDocument: 'after' })
      return found ? clean(found) : null
    },
    remove: async (id) =>
      ObjectId.isValid(id) && (await collection.deleteOne({ _id: new ObjectId(id) })).deletedCount === 1,
  })
  return {
    people: crud(db.collection('people'), { surname: 1, name: 1 }),
    falls: crud(db.collection('chute'), { date: -1 }),
    drop: () => db.dropDatabase(),
    close: () => client.close(),
  }
}

// Pour les tests et la démonstration : rien n'est enregistré sur le disque.
export function memoryStore() {
  const crud = (compare) => {
    const docs = new Map()
    return {
      list: async () => [...docs.values()].sort(compare),
      get: async (id) => docs.get(id) ?? null,
      add: async (doc) => {
        const saved = { id: String(new ObjectId()), ...doc }
        docs.set(saved.id, saved)
        return saved
      },
      update: async (id, doc) => {
        if (!docs.has(id)) return null
        docs.set(id, { ...docs.get(id), ...doc })
        return docs.get(id)
      },
      remove: async (id) => docs.delete(id),
    }
  }
  return {
    people: crud((a, b) => a.surname.localeCompare(b.surname) || a.name.localeCompare(b.name)),
    falls: crud((a, b) => b.date - a.date),
    close: async () => {},
  }
}
