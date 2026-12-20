import { useSearchParams } from 'react-router'
import { runFilterToQuery } from '../api/endpoints'
import { filterFromParams } from '../api/runFilter'
import Highscores from '../components/Highscores'

/** Hall of Fame: alle, die es geschafft haben. */
export default function HallOfFamePage() {
  const [params, setParams] = useSearchParams()

  return (
    <section className="sheet" aria-labelledby="hof-title">
      <h1 id="hof-title">Hall of Fame</h1>
      <p className="muted">Alle, die ihren Account erstellt haben. Und wie viel Nerven es sie gekostet hat.</p>
      <Highscores filter={filterFromParams(params)} onChange={(filter) => setParams(new URLSearchParams(runFilterToQuery(filter)))} />
    </section>
  )
}
