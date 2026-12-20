/** Ein Paragraf der AGB. */
export interface Clause {
  title: string
  text: string
}

/** Eine Multiple-Choice-Frage zu den AGB. */
export interface TermsQuestion {
  id: string
  question: string
  options: string[]
  /** Index der richtigen Antwort in `options`. */
  answer: number
}

/** Die Allgemeinen Geschäftsbedingungen der Accounthölle. */
export const CLAUSES: Clause[] = [
  {
    title: '§ 1 Geltungsbereich',
    text: 'Diese Bedingungen gelten für alle Accounts, die an einem Wochentag erstellt werden. Sie gelten auch am Wochenende.',
  },
  {
    title: '§ 2 Erreichbarkeit',
    text: 'Dein Account ist rund um die Uhr erreichbar, außer mittwochs von 12 bis 13 Uhr. Da macht der Server Mittagspause.',
  },
  {
    title: '§ 3 Passwort',
    text: 'Dein Passwort darfst du niemandem verraten. Einzige Ausnahme ist deine Katze, sofern sie schweigen kann.',
  },
  {
    title: '§ 4 Buchstabensuppe',
    text: 'Für Buchstaben, die in der Suppe untergehen, übernehmen wir keine Haftung. Nudeln ohne Buchstaben sind kein Mangel.',
  },
  {
    title: '§ 5 Affen',
    text: 'Wird ein Benutzername von einem Affen entwendet, haftet ausschließlich der Affe.',
  },
  {
    title: '§ 6 Telefon',
    text: 'Wir rufen niemals an. Unsere Wählscheibe ist für eingehende Nummern reserviert.',
  },
  {
    title: '§ 7 Kündigung',
    text: 'Du kannst deinen Account jederzeit selbst löschen, im Profil unter „Account löschen“. Kündigungen per Brieftaube werden nicht angenommen.',
  },
  {
    title: '§ 8 Speicherung',
    text: 'Wir setzen keine Cookies. Dein Spielstand liegt im localStorage deines Browsers und wird gelöscht, sobald dein Account fertig ist.',
  },
  {
    title: '§ 9 Schlussbestimmung',
    text: 'Wer diese Bedingungen bis hierhin gelesen hat, bekommt im Test keine Bonuspunkte. Es gibt keine Bonuspunkte.',
  },
]

/** Der Test. Alle Fragen müssen richtig beantwortet werden. */
export const QUESTIONS: TermsQuestion[] = [
  {
    id: 'lunch',
    question: 'Wann macht der Server Mittagspause?',
    options: ['Montags von 12 bis 13 Uhr', 'Mittwochs von 12 bis 13 Uhr', 'Jeden Tag von 13 bis 14 Uhr', 'Nie, Server essen nicht'],
    answer: 1,
  },
  {
    id: 'password',
    question: 'Wem darfst du dein Passwort verraten?',
    options: ['Dem Support, wenn er nett fragt', 'Deiner Oma', 'Niemandem, außer deiner Katze', 'Allen in der Mensa'],
    answer: 2,
  },
  {
    id: 'monkey',
    question: 'Wer haftet, wenn ein Affe deinen Benutzernamen klaut?',
    options: ['Die Accounthölle', 'Du selbst', 'Die Schlange', 'Der Affe'],
    answer: 3,
  },
  {
    id: 'cancel',
    question: 'Wie kündigst du deinen Account?',
    options: ['Im Profil unter „Account löschen“', 'Per Brieftaube', 'Per Fax an die Wählscheibe', 'Gar nicht'],
    answer: 0,
  },
  {
    id: 'bonus',
    question: 'Wie viele Bonuspunkte gibt es fürs Lesen bis zum Ende?',
    options: ['Drei', 'Zehn', 'Keine', 'Einen Keks'],
    answer: 2,
  },
]

/**
 * Wertet den Test aus.
 *
 * @param answers Gewählte Antwort-Indizes je Frage-ID
 * @returns Anzahl der richtigen Antworten
 */
export function countCorrect(answers: Partial<Record<string, number>>): number {
  return QUESTIONS.filter((question) => answers[question.id] === question.answer).length
}
