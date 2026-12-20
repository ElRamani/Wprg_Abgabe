import { useState, type FormEvent } from 'react'
import PuzzleLayout from '../components/PuzzleLayout'
import SolvedNote from '../components/SolvedNote'
import { draftOf, useGame } from '../game/gameContext'
import { cleanInput } from '../game/text'
import { buildMailbox, checkCode, createCodes, FOLDER_NAMES, type Folder, type MailCodes } from '../puzzles/mails'
import '../puzzles/email.css'

interface EmailDraft {
  email: string
  codes: MailCodes
  round: 1 | 2
}

const FEEDBACK = {
  expired: 'Hm, dieser Code ist leider abgelaufen. Er war vier Sekunden gültig. Wir haben dir einen neuen geschickt.',
  old: 'Das ist der alte Code. Der ist abgelaufen, schon vergessen?',
  phishing: 'Halt! Der Code stammt aus einer Phishing-Mail. Schau dir die Absenderadresse genau an.',
  wrong: 'Dieser Code stimmt nicht.',
} as const

/**
 * Rätsel „Bitte bestätigen“: Die Bestätigungsmail muss man im Fake-Postfach
 * zwischen Spam und Phishing finden. Der erste echte Code läuft natürlich ab.
 */
export default function EmailPage() {
  const { game, solve, saveDraft, addRage } = useGame()
  const [draft, setDraft] = useState<EmailDraft | undefined>(() => draftOf<EmailDraft>(game, 'email'))
  const [email, setEmail] = useState(draft?.email ?? '')
  const [folder, setFolder] = useState<Folder>('inbox')
  const [openId, setOpenId] = useState<string | null>(null)
  const [read, setRead] = useState<string[]>([])
  const [code, setCode] = useState('')
  const [feedback, setFeedback] = useState<{ text: string; tone: 'error' | 'ok' } | null>(null)

  function update(next: EmailDraft) {
    setDraft(next)
    saveDraft('email', next)
  }

  function sendMail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const address = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setFeedback({ text: 'Das sieht nicht nach einer E-Mail-Adresse aus.', tone: 'error' })
      addRage()
      return
    }
    setFeedback(null)
    update({ email: address, codes: createCodes(), round: 1 })
  }

  function submitCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft) return
    const result = checkCode(code, draft.codes, draft.round)
    if (result === 'accepted') {
      solve('email', { email: draft.email })
      return
    }
    if (result === 'expired') {
      update({ ...draft, round: 2 })
      setFeedback({ text: FEEDBACK.expired, tone: 'ok' })
    } else {
      addRage()
      setFeedback({ text: FEEDBACK[result], tone: 'error' })
    }
    setCode('')
  }

  function open(id: string) {
    setOpenId(id)
    if (!read.includes(id)) setRead([...read, id])
  }

  if (game?.solved.includes('email')) {
    return (
      <PuzzleLayout id="email" intro="Deine E-Mail-Adresse, bitte.">
        <SolvedNote text={`${game.data.email} ist bestätigt. Vom Prinzen hörst du trotzdem weiter.`} />
      </PuzzleLayout>
    )
  }

  const mails = draft ? buildMailbox(draft.email, draft.codes, draft.round) : []
  const opened = mails.find((mail) => mail.id === openId)
  const unread = (target: Folder) => mails.filter((mail) => mail.folder === target && !read.includes(mail.id)).length

  return (
    <PuzzleLayout id="email" intro="Deine E-Mail-Adresse, bitte. Wir schicken dir nur ganz kurz einen Bestätigungscode.">
      {!draft ? (
        <form className="form" onSubmit={sendMail} noValidate>
          <label className="field">
            E-Mail-Adresse
            <input type="email" value={email} onChange={(event) => setEmail(cleanInput(event.target.value))} autoComplete="email" />
          </label>
          {feedback && <p className="message message--error">{feedback.text}</p>}
          <div>
            <button type="submit" className="button">
              Bestätigungscode senden
            </button>
          </div>
        </form>
      ) : (
        <>
          <form className="code-form" onSubmit={submitCode}>
            <p>
              Wir haben dir einen Code an <strong>{draft.email}</strong> geschickt.
            </p>
            <label className="field">
              Bestätigungscode
              <input
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/[^\d ]/g, ''))}
                inputMode="numeric"
                maxLength={7}
                autoComplete="one-time-code"
              />
            </label>
            <button type="submit" className="button" disabled={code.replace(/\s/g, '').length !== 6}>
              Code bestätigen
            </button>
            <button
              type="button"
              className="link-button muted"
              onClick={() => {
                setDraft(undefined)
                saveDraft('email', undefined)
              }}
            >
              Andere Adresse
            </button>
          </form>
          {feedback && (
            <p className={`message message--${feedback.tone}`} role="alert">
              {feedback.text}
            </p>
          )}

          <div className="mailbox" aria-label="Dein Postfach">
            <nav className="mailbox__folders" aria-label="Ordner">
              <p className="mailbox__brand">Postkasten</p>
              {(Object.keys(FOLDER_NAMES) as Folder[]).map((name) => (
                <button
                  key={name}
                  type="button"
                  className={`mailbox__folder ${folder === name ? 'is-current' : ''}`}
                  aria-pressed={folder === name}
                  onClick={() => {
                    setFolder(name)
                    setOpenId(null)
                  }}
                >
                  {FOLDER_NAMES[name]}
                  {unread(name) > 0 && <span className="mailbox__count">{unread(name)}</span>}
                </button>
              ))}
            </nav>

            <ul className="mailbox__list" aria-label={FOLDER_NAMES[folder]}>
              {mails
                .filter((mail) => mail.folder === folder)
                .map((mail) => (
                  <li key={mail.id}>
                    <button
                      type="button"
                      className={`mailbox__item ${read.includes(mail.id) ? '' : 'is-unread'} ${openId === mail.id ? 'is-open' : ''}`}
                      onClick={() => open(mail.id)}
                    >
                      <span className="mailbox__from">{mail.fromName}</span>
                      <span className="mailbox__subject">{mail.subject}</span>
                    </button>
                  </li>
                ))}
            </ul>

            <article className="mailbox__reader" aria-live="polite">
              {opened ? (
                <>
                  <h2 className="mailbox__title">{opened.subject}</h2>
                  <p className="mailbox__meta">
                    Von {opened.fromName} &lt;{opened.fromAddress}&gt;
                    <br />
                    An {draft.email}
                  </p>
                  {opened.body.map((line, index) => (
                    <p key={index}>{line}</p>
                  ))}
                  {opened.phishing && (
                    <button
                      type="button"
                      className="button button--danger"
                      onClick={() => {
                        addRage()
                        setFeedback({ text: 'Auf so einen Button klickt man nicht. Das war Phishing.', tone: 'error' })
                      }}
                    >
                      Jetzt sofort bestätigen
                    </button>
                  )}
                </>
              ) : (
                <p className="muted">Wähl links eine Mail aus.</p>
              )}
            </article>
          </div>
        </>
      )}
    </PuzzleLayout>
  )
}
