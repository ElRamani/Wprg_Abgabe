/** Kennungen aller Rätsel. */
export const PUZZLE_IDS = ['name', 'password', 'username', 'birthday', 'phone', 'email', 'address'] as const

/** Ein Rätsel. */
export type PuzzleId = (typeof PUZZLE_IDS)[number]

/** Alles, was Übersicht, Rätselseite und Tipp-Knopf über ein Rätsel wissen müssen. */
export interface PuzzleInfo {
  /** Bezeichnung des Formularfelds im Antrag. */
  field: string
  /** Überschrift der Rätselseite. */
  title: string
  path: string
  /** Durchschlagfarbe der Rätselseite. */
  accent: string
  /** Bedienung, steht direkt beim Rätsel. */
  controls: string
  /** Tipps, die der Tipp-Knopf nacheinander zeigt. */
  hints: string[]
  /** Feldnamen der API, die zu diesem Rätsel gehören (für Fehlermeldungen). */
  fieldKeys: string[]
}

/** Die Rätsel in der Reihenfolge, in der sie im Antrag stehen. */
export const PUZZLES: Record<PuzzleId, PuzzleInfo> = {
  name: {
    field: 'Vor- und Nachname',
    title: 'Buchstabensuppe',
    path: '/spiel/name',
    fieldKeys: ['firstName', 'lastName'],
    accent: 'var(--carbon-yellow)',
    controls:
      'Buchstaben anklicken oder in ein Feld ziehen. Tastatur: Buchstaben tippen, Leertaste fischt eine Nudel ohne Buchstabe (wird zur Lücke, z. B. bei Doppelnamen), Rücktaste löscht, Pfeil hoch und runter wechselt das Feld.',
    hints: [
      'Du musst nicht suchen: Tipp den Buchstaben auf der Tastatur, wir fischen ihn für dich raus.',
      'Jedes Feld braucht mindestens 3 Buchstaben. Wenn beide passen, drück auf „Name ist fertig“.',
      'Ein falsches Teil wieder rausnehmen? Klick es im Feld an.',
    ],
  },
  password: {
    field: 'Passwort',
    title: 'Die wachsenden Regeln',
    path: '/spiel/passwort',
    fieldKeys: ['password'],
    accent: 'var(--carbon-pink)',
    controls: 'Einfach tippen. Neue Regeln tauchen auf, sobald die alten erfüllt sind.',
    hints: [
      'Kümmere dich immer um die oberste rote Regel. Die anderen kommen danach.',
      'Primzahlen bis 16: 2, 3, 5, 7, 11 und 13.',
      'Ohne Vokale geht es mit Konsonanten wie k, z, t, m. Die Ziffern 7 und 8 ergeben zusammen 15.',
    ],
  },
  username: {
    field: 'Benutzername',
    title: 'Der Affe und die Schlange',
    path: '/spiel/username',
    fieldKeys: ['username'],
    accent: 'var(--carbon-green)',
    controls: 'Snake: Pfeiltasten oder WASD, Leertaste pausiert. Am Handy wischen oder die Pfeile unter dem Spielfeld benutzen.',
    hints: [
      'Der Name braucht 8 bis 12 Zeichen: Buchstaben, Ziffern oder Unterstrich.',
      'Die Schlange darf durch die Wände. Nur in den eigenen Schwanz beißen ist verboten.',
      'Die Buchstaben kommen in der richtigen Reihenfolge. Du musst nur fressen.',
    ],
  },
  birthday: {
    field: 'Geburtsdatum',
    title: 'Der Abreißkalender',
    path: '/spiel/geburtstag',
    fieldKeys: ['birthDate'],
    accent: 'var(--carbon-pink)',
    controls:
      'Abstand mit dem Regler oder als Zahl einstellen. Blatt nach unten ziehen oder auf „Abreißen“ drücken. Tastatur: Kalender anwählen, Pfeil runter reißt ab, Pfeil hoch klebt zurück.',
    hints: [
      'Große Abstände bringen dich schnell in dein Geburtsjahrzehnt. Für den Monat dann auf 1 Monat runterschalten.',
      'Zu weit gerissen? „Zurückkleben“ holt Blätter wieder.',
      'Erlaubt ist ein Alter zwischen 5 und 100 Jahren.',
    ],
  },
  phone: {
    field: 'Telefonnummer',
    title: 'Budget-Kürzungen',
    path: '/spiel/telefon',
    fieldKeys: ['phone'],
    accent: 'var(--carbon-blue)',
    controls:
      'Ein Loch der Wählscheibe greifen und im Uhrzeigersinn bis zum Metallhaken ziehen. Tastatur: Pfeiltasten wählen die Ziffer, Enter oder Leertaste wählt.',
    hints: [
      'Du musst wirklich bis zum Haken unten rechts drehen, sonst zählt die Ziffer nicht.',
      'Vertippt? „Letzte Ziffer löschen“ hilft.',
      'Die Nummer braucht 6 bis 13 Ziffern, ohne Vorwahl.',
    ],
  },
  email: {
    field: 'E-Mail-Adresse',
    title: 'Bitte bestätigen',
    path: '/spiel/email',
    fieldKeys: ['email'],
    accent: 'var(--carbon-yellow)',
    controls: 'Ordner und Mails anklicken oder mit Tab und Enter öffnen. Den Code oben eintippen.',
    hints: [
      'Echte Mails landen erstaunlich oft im Spam.',
      'Schau dir die Absenderadresse genau an. Echt ist nur „accounthoelle.de“.',
      'Der zweite Code landet nicht im selben Ordner wie der erste.',
    ],
  },
  address: {
    field: 'Adresse',
    title: 'Vertrauen ist gut',
    path: '/spiel/adresse',
    fieldKeys: ['address', 'street', 'houseNumber', 'postalCode', 'city'],
    accent: 'var(--carbon-green)',
    controls:
      'Ziehen dreht die Erde, Mausrad zoomt, Klick setzt die Markierung. Tastatur: WASD dreht, Pfeiltasten bewegen das Fadenkreuz, + und − zoomen, Enter oder Leertaste loggt ein.',
    hints: [
      'Zoom rein. Mit dem Mausrad oder mit + und − geht es viel genauer.',
      'Du musst nicht auf den Meter treffen. Grob die richtige Gegend reicht.',
      'Wenn du gar nicht weißt, wo du bist: Deutschland liegt nördlich der Alpen, zwischen Nordsee und Ostsee.',
    ],
  },
}
