# Beschreibung der API

Die API ist unter `http://localhost:5001/api` erreichbar. Im Frontend wird sie über den Vite-Proxy als `/api` angesprochen.

Alle Antworten werden im JSON-Format zurückgegeben. Fehlermeldungen haben immer denselben Aufbau:

```json
{ "error": { "status": 422, "message": "Das Passwort erfüllt nicht alle Regeln.", "details": { "field": "password" } } }
```

Folgende Statuscodes werden verwendet:

| Status | Bedeutung |
|---|---|
| 200 | Anfrage erfolgreich |
| 201 | Ressource angelegt, mit `Location`-Header |
| 204 | Anfrage erfolgreich, ohne Inhalt in der Antwort |
| 400 | Ungültige Eingabe |
| 401 | Nicht angemeldet oder falsche Zugangsdaten |
| 403 | Angemeldet, aber kein Zugriff auf den Lauf eines anderen Spielers |
| 404 | Ressource nicht gefunden |
| 409 | Benutzername bereits vergeben |
| 422 | Eingabe formal richtig, verstößt aber gegen die Regeln (z. B. Rätsel-Passwort oder Alter) |

Die Anmeldung erfolgt über HTTP Basic Auth. Dabei wird bei jeder Anfrage der Header `Authorization: Basic ...` mit Benutzername und Passwort in Base64-Kodierung mitgeschickt. Die Ressourcen enthalten außerdem `_links` mit Adressen zu weiterführenden Anfragen.

## Prüfungen für die Rätsel

### `GET /usernames/:username`

Prüft, ob ein Benutzername gültig und noch frei ist. Erlaubt sind 8 bis 12 Zeichen aus Buchstaben, Ziffern und Unterstrichen.

Beispielantwort: `{ "username": "nick_quick_1", "available": true, "reason": "Der Name ist frei." }`

### `POST /password-validations`

Prüft ein Passwort gegen die Regeln des Passwort-Rätsels. Das Passwort wird im Body als `{ "password": "..." }` übergeben und nicht gespeichert.

Beispielantwort: `{ "valid": false, "rules": [{ "id": "max-length", "description": "Höchstens 16 Zeichen. ...", "passed": true }, ...] }`

Die Regeln werden in dieser Reihenfolge geprüft:

1. Mindestens 8 Zeichen mit Buchstaben und Zahlen
2. Mindestens ein Sonderzeichen
3. Höchstens 16 Zeichen
4. Die Länge ist eine Primzahl
5. Keine Vokale
6. Kein Zeichen kommt doppelt vor
7. Die Summe der Ziffern ergibt 15

### `GET /cities?search=pots&limit=8`

Sucht Städte für das Adress-Rätsel.

Beispielantwort: `{ "items": [{ "name": "Potsdam", "country": "Deutschland", "lat": 52.399, "lon": 13.066 }] }`

## Accounts (`/users`)

| Methode | Pfad | Anmeldung | Zweck |
|---|---|---|---|
| POST | `/users` | nein | Registrierung (Ziel des Spiels) |
| GET | `/users/me` | Basic Auth | Eigenes Profil abrufen |
| PATCH | `/users/me` | Basic Auth | Profil ändern |
| PUT | `/users/me/password` | Basic Auth | Passwort ersetzen |
| DELETE | `/users/me` | Basic Auth | Account mit allen Läufen löschen |

Beispiel für den Body einer Registrierung:

```json
{
  "username": "nick_quick_1",
  "password": "Xk7#Pz8Rtqm",
  "firstName": "Nick",
  "lastName": "Quick",
  "email": "nick@example.org",
  "phone": "+49 1701234567",
  "birthDate": "2002-09-10",
  "address": { "street": "Badstraße", "houseNumber": "35a", "postalCode": "13357", "city": "Berlin" }
}
```

Bei der Registrierung muss das Passwort alle Regeln des Rätsels erfüllen und das Alter zwischen 5 und 100 Jahren liegen. Vor- und Nachname müssen jeweils mindestens 3 Buchstaben haben. Mit `PATCH` können einzelne Felder geändert werden (`firstName`, `lastName`, `email`, `phone` sowie `address` mit einzelnen Unterfeldern). `PUT /users/me/password` erwartet `{ "password": "..." }` mit mindestens 10 Zeichen, Buchstaben und Zahlen.

## Spieldurchläufe (`/runs`, Hall of Fame)

| Methode | Pfad | Anmeldung | Zweck |
|---|---|---|---|
| GET | `/runs` | nein | Liste mit Seiten, Filtern und Sortierung |
| POST | `/runs` | Basic Auth | Eigenen Lauf speichern |
| GET | `/runs/:id` | nein | Einzelnen Lauf mit Platzierung abrufen |
| PATCH | `/runs/:id` | Basic Auth | Spruch zum eigenen Lauf ändern |
| DELETE | `/runs/:id` | Basic Auth | Eigenen Lauf löschen |

Beim Speichern eines Laufs wird zum Beispiel `{ "durationSeconds": 754, "rageClicks": 12, "hintsUsed": 2 }` übergeben. Die Medaille vergibt der Server: Gold gibt es bis 15 Minuten, Silber bis 30 Minuten und sonst Bronze.

Für `GET /runs` stehen folgende Parameter zur Verfügung:

| Parameter | Bedeutung |
|---|---|
| `page`, `pageSize` | Seite (ab 1) und Anzahl der Einträge pro Seite (1 bis 50, Standard 10) |
| `username` | Name enthält den angegebenen Text |
| `medal` | `gold`, `silber` oder `bronze` |
| `maxDuration` | Höchstens so viele Sekunden |
| `minRage`, `maxRage` | Mindest- und Höchstzahl an Wutklicks |
| `maxHints` | Höchstens so viele Tipps |
| `sort` | Sortierung nach `durationSeconds`, `rageClicks`, `hintsUsed` oder `createdAt` |
| `order` | `asc` (aufsteigend) oder `desc` (absteigend) |

Die Antwort enthält neben den Einträgen auch Angaben zur Seite sowie Links zu den anderen Seiten: `{ "items": [...], "page": 1, "pageSize": 10, "total": 25, "totalPages": 3, "_links": { "self", "first", "last", "next" } }`

## Sonstiges

`GET /health` antwortet mit `{ "status": "ok" }` und zeigt damit, dass das Backend erreichbar ist.
