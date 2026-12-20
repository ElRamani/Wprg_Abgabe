import 'dotenv/config'
import { createApp } from './app'
import { openDatabase } from './db'
import { seedDemoData } from './seed'

const port = Number(process.env.PORT ?? 5001)
const dbPath = process.env.DB_PATH ?? 'data/accounthoelle.sqlite'
const frontendOrigin = process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173'

const db = openDatabase(dbPath)
if (process.env.SEED_DEMO_DATA !== 'false') {
  const seeded = seedDemoData(db)
  if (seeded > 0) console.log(`${seeded} Demo-Läufe für die Hall of Fame angelegt.`)
}

createApp(db, frontendOrigin).listen(port, () => {
  console.log(`Backend läuft auf http://localhost:${port}`)
})
