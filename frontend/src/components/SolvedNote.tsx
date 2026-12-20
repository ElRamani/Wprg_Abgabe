import { Link } from 'react-router'

/**
 * Wird angezeigt, wenn ein Rätsel gelöst ist: Stempel und Weg zurück.
 *
 * @param props.text Was gespeichert wurde
 */
export default function SolvedNote({ text }: { text: string }) {
  return (
    <div className="puzzle__done sheet">
      <span className="stamp stamp--thump">ERLEDIGT</span>
      <p>{text}</p>
      <Link className="button" to="/spiel">
        Zurück zum Antrag
      </Link>
    </div>
  )
}
