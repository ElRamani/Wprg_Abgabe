import { Link } from 'react-router'

/** Wird bei jeder unbekannten Adresse angezeigt. */
export default function NotFoundPage() {
  return (
    <section className="sheet not-found" aria-labelledby="not-found-title">
      <span className="stamp stamp--red">UNBEKANNT</span>
      <h1 id="not-found-title">Diese Seite gibt es nicht.</h1>
      <p>Vielleicht hat der Affe sie mitgenommen. Oder sie liegt im Spam-Ordner.</p>
      <Link className="button" to="/">
        Zur Startseite
      </Link>
    </section>
  )
}
