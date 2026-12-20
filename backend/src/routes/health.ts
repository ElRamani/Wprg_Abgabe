import { Router } from 'express'

/** Router für `GET /api/health`: zeigt, dass der Server läuft. */
const router = Router()

router.get('/', (_request, response) => {
  response.json({ status: 'ok' })
})

export default router
