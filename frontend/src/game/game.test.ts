import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearPassword,
  createGame,
  deleteGame,
  elapsedSeconds,
  loadGame,
  loadPassword,
  savePassword,
  updateGame,
} from './gameStorage'
import { cleanInput, formatDate, formatDuration, titleCase } from './text'

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
})

describe('Spielstand im localStorage (CRUD)', () => {
  it('legt an, liest, ändert und löscht', () => {
    expect(loadGame()).toBeNull()
    const created = createGame(1000)
    expect(loadGame()).toEqual(created)

    const updated = updateGame((state) => ({ ...state, rageClicks: 5, solved: ['name'], data: { firstName: 'Max' } }))
    expect(updated).toMatchObject({ rageClicks: 5, solved: ['name'] })
    expect(loadGame()).toEqual(updated)

    deleteGame()
    expect(loadGame()).toBeNull()
    expect(updateGame((state) => state)).toBeNull()
  })

  it('ignoriert kaputte Daten', () => {
    localStorage.setItem('accounthoelle.game', '{kaputt')
    expect(loadGame()).toBeNull()
    localStorage.setItem('accounthoelle.game', JSON.stringify({ version: 2, startedAt: 1, rageClicks: 0, hintsUsed: 0, solved: ['hack'], data: {}, drafts: {} }))
    expect(loadGame()).toBeNull()
  })

  it('öffnet das Passwort-Rätsel wieder, wenn das Passwort fehlt', () => {
    createGame()
    updateGame((state) => ({ ...state, solved: ['password', 'name'] }))
    expect(loadGame()?.solved).toEqual(['name'])
    savePassword('Xk7#Pz8Rtqm')
    expect(loadGame()?.solved).toEqual(['password', 'name'])
    expect(loadPassword()).toBe('Xk7#Pz8Rtqm')
    clearPassword()
    expect(loadPassword()).toBeNull()
  })

  it('rechnet die Spielzeit in Sekunden', () => {
    expect(elapsedSeconds({ startedAt: 10_000 }, 75_400)).toBe(65)
    expect(elapsedSeconds({ startedAt: 10_000 }, 10_000)).toBe(1)
  })
})

describe('Texte', () => {
  it('entfernt HTML-Zeichen und Steuerzeichen', () => {
    expect(cleanInput('<script>alert(1)</script>')).toBe('scriptalert(1)/script')
    expect(cleanInput('Zeile\u0007eins')).toBe('Zeileeins')
    expect(cleanInput('Badstraße 3')).toBe('Badstraße 3')
  })

  it('formatiert Zeiten, Daten und Namen', () => {
    expect(formatDuration(65)).toBe('1:05')
    expect(formatDuration(3725)).toBe('1:02:05')
    expect(formatDate('2001-04-23')).toBe('23. April 2001')
    expect(titleCase('ANNA-LENA MÜLLER')).toBe('Anna-Lena Müller')
  })
})
