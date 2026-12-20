# Accounthölle

Accounthölle ist ein browserbasiertes Rätselspiel, das schlecht gestaltete Registrierungsverfahren satirisch darstellt. Ziel des Spielers ist es, so schnell wie möglich einen Account zu erstellen. Der Antrag besteht aus sieben Feldern, wobei jedes Feld als eigenes Minispiel umgesetzt ist:

| Feld | Minispiel |
|---|---|
| Vor- und Nachname | Buchstabensuppe, aus der die Buchstaben in die Felder gelegt werden; nach jedem dritten Buchstaben wird umgerührt |
| Passwort | Passwortregeln, die nach und nach dazukommen (z. B. Länge als Primzahl, keine Vokale, Ziffernsumme 15) |
| Benutzername | Ein Affe klaut den Namen, der anschließend über ein Snake-Spiel zurückgeholt werden muss |
| Geburtsdatum | Abreißkalender, bei dem man Blatt für Blatt zurückblättert |
| Telefonnummer | Wählscheibe |
| E-Mail-Adresse | Fake-Postfach, in dem der echte Bestätigungscode zwischen Spam und Phishing-Mails gefunden werden muss |
| Adresse | Formular mit anschließender Kontrolle, bei der der Wohnort auf einem Globus gezeigt werden muss |

Zum Abschluss muss der Spieler die AGB akzeptieren. Erst danach folgt ein Multiple-Choice-Test zu den AGB, bei dem diese nicht mehr sichtbar sind. Wer den Test nicht besteht, muss die AGB erneut lesen. Während des Spiels werden die benötigte Zeit, die Wutklicks und die genutzten Tipps gezählt. Nach dem erfolgreichen Abschluss wird der Spieler automatisch in die Hall of Fame eingetragen und kann sein Rätsel-Passwort durch ein normales Passwort ersetzen.

Das Projekt ist im Rahmen der Module Webprogrammierung und API-Entwicklung an der HWR Berlin (WiSe 2026) entstanden und kombiniert beide Teile in einem Repository:

- Frontend: Single Page Application mit React, React Router und Vite (TypeScript)
- Backend: REST-API mit Express und SQLite (TypeScript)

## Starten

Benötigt wird Node.js in Version 22.13 oder neuer, da das Backend die in Node eingebaute SQLite-Datenbank verwendet.

Zuerst werden die Pakete installiert:

```sh
npm ci --prefix backend
npm ci --prefix frontend
```

Anschließend werden Backend und Frontend in zwei getrennten Terminals gestartet:

```sh
npm --prefix backend run dev
npm --prefix frontend run dev
```

Die Anwendung ist danach unter http://localhost:5173 erreichbar, die API unter http://localhost:5001. Beim ersten Start legt das Backend die Datenbank `backend/data/accounthoelle.sqlite` an und trägt einige Demo-Läufe in die Hall of Fame ein. Die Meldung „SQLite is an experimental feature“ ist dabei normal.

Unter Windows blockiert PowerShell häufig den Befehl `npm`. In diesem Fall kann stattdessen `npm.cmd` verwendet werden.

## Befehle

| Befehl | Zweck |
|---|---|
| `npm --prefix frontend run lint` | Code mit ESLint prüfen |
| `npm --prefix frontend run build` | Typprüfung und Build des Frontends |
| `npm --prefix frontend run test:coverage` | Frontend-Tests mit Testabdeckung |
| `npm --prefix backend run build` | Backend nach `backend/dist` kompilieren |
| `npm --prefix backend run test:coverage` | Backend-Tests mit Testabdeckung |

## Dokumentation

- [Aufbau der Anwendung](docs/ARCHITEKTUR.md)
- [Beschreibung der API](docs/API.md)

## Verwendete Daten

- Städte und Koordinaten stammen von [GeoNames](https://www.geonames.org/) (Lizenz CC BY 4.0) und werden über das npm-Paket `all-the-cities` bezogen.
- Die Weltkarte stammt von [Natural Earth](https://www.naturalearthdata.com/) (gemeinfrei) und wird über das npm-Paket `world-atlas` eingebunden.
- Die Schriftarten Atkinson Hyperlegible, Bagel Fat One und Caveat stehen unter der SIL Open Font License und werden über Fontsource eingebunden.
