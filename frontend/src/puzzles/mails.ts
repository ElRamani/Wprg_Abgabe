/** Ordner im Fake-Postfach. */
export type Folder = 'inbox' | 'promotions' | 'spam'

/** Eine Mail im Fake-Postfach. */
export interface Mail {
  id: string
  folder: Folder
  fromName: string
  fromAddress: string
  subject: string
  body: string[]
  /** Bestätigungscode in dieser Mail, falls es einen gibt. */
  code?: string
  /** `true` bei gefälschten Mails. */
  phishing?: boolean
}

/** Die Codes einer Runde des E-Mail-Rätsels. */
export interface MailCodes {
  real: string
  second: string
  fakeA: string
  fakeB: string
  fakeC: string
}

/** Anzeigenamen der Ordner. */
export const FOLDER_NAMES: Record<Folder, string> = {
  inbox: 'Posteingang',
  promotions: 'Werbung',
  spam: 'Spam',
}

/** Die einzige echte Absenderadresse. */
export const REAL_SENDER = 'noreply@accounthoelle.de'

/**
 * Würfelt die Codes für ein neues Postfach. Alle fünf sind verschieden.
 *
 * @param random Zufallsquelle
 * @returns Echte und gefälschte Codes
 */
export function createCodes(random: () => number = Math.random): MailCodes {
  const used = new Set<string>()
  const next = (): string => {
    for (;;) {
      const code = String(Math.floor(100000 + random() * 900000))
      if (!used.has(code)) {
        used.add(code)
        return code
      }
    }
  }
  return { real: next(), second: next(), fakeA: next(), fakeB: next(), fakeC: next() }
}

/**
 * Baut das Postfach. In Runde 2 (nachdem der erste Code „abgelaufen“ ist)
 * kommen zwei neue Mails dazu.
 *
 * @param email Adresse des Spielers
 * @param codes Codes dieser Runde
 * @param round 1 oder 2
 * @returns Alle Mails, neueste zuerst
 */
export function buildMailbox(email: string, codes: MailCodes, round: 1 | 2): Mail[] {
  const mails: Mail[] = [
    {
      id: 'fake-support',
      folder: 'inbox',
      fromName: 'Accounthölle Support',
      fromAddress: 'support@accounth0elle.de',
      subject: 'Dein Bestätigungscode',
      body: ['Hallo,', `dein Bestätigungscode lautet ${codes.fakeA}.`, 'Bitte gib ihn innerhalb von 3 Minuten ein, sonst wird dein Konto gelöscht.'],
      code: codes.fakeA,
      phishing: true,
    },
    {
      id: 'oma',
      folder: 'inbox',
      fromName: 'Oma Gerda',
      fromAddress: 'gerda.kowalski@posteo.example',
      subject: 'Hast du schon gegessen?',
      body: ['Liebes,', 'ich wollte nur fragen, ob du schon gegessen hast. Es gibt Buchstabensuppe.', 'Deine Oma'],
    },
    {
      id: 'parcel',
      folder: 'inbox',
      fromName: 'Paketdienst',
      fromAddress: 'info@paket-zustellung24.example',
      subject: 'Ihr Paket konnte nicht zugestellt werden',
      body: ['Sehr geehrter Kunde,', 'Ihr Paket wartet auf Sie. Bitte zahlen Sie 1,99 € Zollgebühren, damit wir es zustellen können.'],
    },
    {
      id: 'fake-warning',
      folder: 'inbox',
      fromName: 'Accounthölle',
      fromAddress: 'noreply@accounthoelle.verify-now.biz',
      subject: 'LETZTE WARNUNG: Code bestätigen!!!',
      body: ['Ihr Account ist in Gefahr!!', `Code: ${codes.fakeB}`, 'Jetzt sofort bestätigen, sonst ist alles weg.'],
      code: codes.fakeB,
      phishing: true,
    },
    {
      id: 'mensa',
      folder: 'inbox',
      fromName: 'Mensa-Newsletter',
      fromAddress: 'newsletter@mensa.example',
      subject: 'Speiseplan der Woche',
      body: ['Montag: Buchstabensuppe', 'Dienstag: Buchstabensuppe (aufgewärmt)', 'Mittwoch: Überraschung'],
    },
    {
      id: 'sofa',
      folder: 'promotions',
      fromName: 'Möbel Sitzkissen',
      fromAddress: 'deals@sitzkissen.example',
      subject: 'Nur heute: Sofas zum halben Preis',
      body: ['Gönn dir was. Du hast heute schon genug Formulare ausgefüllt.'],
    },
    {
      id: 'horoscope',
      folder: 'promotions',
      fromName: 'Sternenblick',
      fromAddress: 'horoskop@sternenblick.example',
      subject: 'Dein Horoskop: Heute erstellst du etwas Großes',
      body: ['Die Sterne sagen: Geduld. Viel Geduld. Wirklich sehr viel Geduld.'],
    },
    {
      id: 'lottery',
      folder: 'spam',
      fromName: 'Gewinnspiel-Zentrale',
      fromAddress: 'gewinner@glueckspilz.example',
      subject: 'Sie haben ein Fahrrad gewonnen!',
      body: ['Herzlichen Glückwunsch! Für die Versandkosten benötigen wir nur Ihre Kontonummer.'],
    },
    {
      id: 'real',
      folder: 'spam',
      fromName: 'Accounthölle',
      fromAddress: REAL_SENDER,
      subject: 'Bitte bestätige deine E-Mail-Adresse',
      body: [`Hallo ${email},`, `dein Bestätigungscode ist ${codes.real}.`, 'Viel Spaß beim Ausfüllen!'],
      code: codes.real,
    },
    {
      id: 'prince',
      folder: 'spam',
      fromName: 'Prinz Bartholomäus',
      fromAddress: 'prinz@schatzkammer.example',
      subject: 'Vertrauliche Geschäftsanfrage',
      body: ['Ich habe 14 Millionen geerbt und brauche nur kurz Ihre Hilfe.'],
    },
  ]

  if (round === 2) {
    mails.unshift(
      {
        id: 'real-second',
        folder: 'promotions',
        fromName: 'Accounthölle',
        fromAddress: REAL_SENDER,
        subject: 'Dein neuer Code (diesmal wirklich)',
        body: [`Hallo ${email},`, `hier ist dein neuer Code: ${codes.second}.`, 'Der hält auch länger als vier Sekunden. Versprochen.'],
        code: codes.second,
      },
      {
        id: 'fake-new',
        folder: 'inbox',
        fromName: 'Accounthölle Team',
        fromAddress: 'team@accounthoelle-de.com',
        subject: 'Neuer Code!',
        body: ['Hier ist dein neuer Code:', codes.fakeC, 'Klicke auf den Button, um ihn zu bestätigen.'],
        code: codes.fakeC,
        phishing: true,
      },
    )
  }

  return mails
}

/** Ergebnis, wenn jemand einen Code eingibt. */
export type CodeCheck = 'accepted' | 'expired' | 'old' | 'phishing' | 'wrong'

/**
 * Prüft einen eingegebenen Code.
 *
 * @param input Eingabe des Spielers
 * @param codes Codes dieser Runde
 * @param round 1 oder 2
 * @returns `expired` beim ersten echten Code (der läuft absichtlich ab), `accepted` beim zweiten
 */
export function checkCode(input: string, codes: MailCodes, round: 1 | 2): CodeCheck {
  const code = input.replace(/\s/g, '')
  if (round === 1 && code === codes.real) return 'expired'
  if (round === 2 && code === codes.second) return 'accepted'
  if (round === 2 && code === codes.real) return 'old'
  if ([codes.fakeA, codes.fakeB, codes.fakeC].includes(code)) return 'phishing'
  return 'wrong'
}
