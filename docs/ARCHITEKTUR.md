# Aufbau der Anwendung

Die Anwendung besteht aus zwei getrennten Node-Projekten: dem Frontend im Ordner `frontend` und dem Backend im Ordner `backend`. Beide teilen sich keinen Code. Die Verbindung zwischen ihnen ist ausschließlich die REST-API, die in [API.md](API.md) beschrieben ist.

Eine Anfrage läuft vom Browser (React) per `fetch` an `/api/...`. In der Entwicklung leitet der Vite-Proxy diese Anfrage an den Express-Server weiter, der die Daten in einer SQLite-Datenbank speichert. Zusätzlich nutzt das Frontend zwei Speicher im Browser:

- Im `localStorage` liegt der Spielstand, also Fortschritt, Startzeit, Wutklicks und die Daten der einzelnen Rätsel.
- Im `sessionStorage` liegt bis zur Registrierung das Rätsel-Passwort und danach die Zugangsdaten.

## Frontend (`frontend/src`)

| Ordner oder Datei | Inhalt |
|---|---|
| `App.tsx` | Alle Routen der Anwendung (17 Seiten) |
| `pages/` | Eine Datei pro Seite; die Seiten der Rätsel steuern jeweils den Ablauf ihres Rätsels |
| `puzzles/` | Spielmechanik der Rätsel, aufgeteilt in reine Logik (z. B. `soup.ts`, `snake.ts`, `calendar.ts`) und größere Komponenten wie `SnakeGame`, `RotaryDial`, `TearOffCalendar` und `Globe` |
| `game/` | Spielstand im `localStorage`, Liste der Rätsel mit ihren Tipps, AGB-Test und Hilfsfunktionen für Texte |
| `components/` | Gemeinsame Bausteine wie der Seitenrahmen, die Anzeige von Zeit und Wutklicks, der Tipp-Knopf und die Bestenliste |
| `api/` | Kommunikation mit dem Backend: `client.ts` (Anfragen, Fehler, Basic Auth), `endpoints.ts` (eine Funktion pro Endpoint) und `useApiData.ts` (Laden von Daten) |
| `auth/` | Anmeldung mit Speicherung der Zugangsdaten im `sessionStorage` |

Wir haben die Logik der Rätsel von der Darstellung getrennt. Was ein Rätsel tut, etwa ob die Schlange stirbt oder wie weit die Wählscheibe für eine Ziffer gedreht werden muss, steht in einfachen Funktionen ohne React. Diese Funktionen lassen sich gut testen. Die Komponenten kümmern sich nur um die Anzeige und die Eingaben.

Der Spielstand wird in `game/gameStorage.ts` mit den vier CRUD-Funktionen `createGame`, `loadGame`, `updateGame` und `deleteGame` verwaltet. Da jede Änderung sofort gespeichert wird, kommt man nach dem Neuladen der Seite wieder an derselben Stelle heraus, auch mitten in einem Rätsel. Das Rätsel-Passwort liegt nur im `sessionStorage`. Wird der Tab geschlossen, ist es gelöscht und das Passwort-Rätsel muss erneut gelöst werden.

Als Wutklicks zählen Fehlversuche in den Rätseln sowie drei schnelle Klicks an fast derselben Stelle (`GameHud.tsx`). Über den Tipp-Knopf unten links erhält man pro Klick einen weiteren Tipp. Ist man länger als zwei Minuten auf einer Rätselseite, beginnt der Knopf zu wackeln (`HintButton.tsx`).

Jedes Rätsel lässt sich mit Maus, Tastatur und Touch bedienen. Die Tastenbelegung wird direkt beim jeweiligen Rätsel angezeigt. Ist im Betriebssystem „Bewegung reduzieren“ eingestellt, werden die Animationen abgeschaltet.

## Backend (`backend/src`)

| Datei oder Ordner | Inhalt |
|---|---|
| `index.ts` | Liest die Einstellungen, öffnet die Datenbank und startet den Server |
| `app.ts` | Erstellt die Express-App; die Datenbank wird übergeben, damit die Tests eine leere Datenbank im Arbeitsspeicher verwenden können |
| `routes/` | Ein Router pro Ressource: `users`, `runs`, `checks` (Benutzername, Passwortregeln, Städte) und `health` |
| `repositories/` | Alle SQL-Abfragen |
| `domain/` | Spielregeln unabhängig von HTTP und SQL, z. B. Passwortregeln, Medaillen, Alter und Städtesuche |
| `auth.ts` | Hashing der Passwörter mit scrypt und Salt sowie die Middleware für Basic Auth |
| `validation.ts` | Prüfung der Eingaben; spitze Klammern und Steuerzeichen werden abgelehnt |
| `errors.ts` | Einheitliches Format für Fehlermeldungen |
| `data/cities.json` | 3.269 Städte mit Koordinaten, erzeugt aus den Daten von GeoNames |

Eine Anfrage durchläuft im Backend die Route, die Prüfung der Eingaben, die Spielregeln im Ordner `domain`, das Repository und schließlich die SQLite-Datenbank.

## Sicherheit

- Passwörter werden mit scrypt und einem zufälligen Salt gehasht und nie im Klartext gespeichert.
- Bei falschen Zugangsdaten antwortet die API mit dem Statuscode 401. Normalerweise wird dabei der Header `WWW-Authenticate` mitgeschickt, woraufhin der Browser ein eigenes Login-Fenster öffnet. Um das zu verhindern, sendet das Frontend den Header `X-Requested-With: fetch`, und die API lässt `WWW-Authenticate` in diesem Fall weg.
- Da die Regeln für das Rätsel-Passwort öffentlich sind, ist ein solches Passwort vergleichsweise leicht zu erraten. Nach dem Spiel kann es deshalb über `PUT /api/users/me/password` durch ein normales Passwort ersetzt werden.
- Zum Schutz vor Cross-Site-Scripting gibt React Texte immer als Text und nie als HTML aus. Zusätzlich entfernt das Frontend spitze Klammern und Steuerzeichen aus den Eingaben (`game/text.ts`), und die API lehnt solche Zeichen ab (`validation.ts`). Für SQL-Abfragen werden Platzhalter verwendet.
- Das Passwort wird für die Prüfung der Regeln im Body der Anfrage und nicht in der URL übertragen, damit es nicht in Logdateien landet.

## Code-Stil

- TypeScript im `strict`-Modus und ESLint im Frontend
- Einrückung mit zwei Leerzeichen, einfache Anführungszeichen und keine Semikolons
- Ein JSDoc-Kommentar an jeder exportierten Funktion und Komponente
- Namen im Code auf Englisch, Kommentare und Texte auf Deutsch
- Echte HTML-Elemente wie `button`, `form`, `label` und `fieldset`
- Eigene CSS-Datei pro Bereich neben der jeweiligen Komponente; gemeinsame Farben und Bausteine liegen in `index.css`

## Tests

Die Tests werden mit Vitest ausgeführt. Im Backend wird zusätzlich Supertest verwendet, um Anfragen an die API zu schicken; die Datenbank liegt dabei im Arbeitsspeicher. Im Frontend werden die Rätsel- und Spiellogik getestet.

```sh
npm --prefix backend run test:coverage
npm --prefix frontend run test:coverage
```
