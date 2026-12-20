import { describe, expect, it } from 'vitest'
import { hashPassword, parseBasicAuth, verifyPassword } from '../src/auth'
import { cityCount, normalizeName, searchCities } from '../src/domain/cities'
import { checkPassword, digitSum, isGamePasswordValid, isPrime, normalPasswordProblem } from '../src/domain/passwordRules'
import { ageOn, isValidUsername, medalForDuration } from '../src/domain/rules'
import { GAME_PASSWORD } from './helpers'

describe('Passwort-Rätsel', () => {
  it('kennt Primzahlen und Ziffernsummen', () => {
    expect([2, 3, 5, 7, 11, 13].every(isPrime)).toBe(true)
    expect([0, 1, 4, 9, 12, 15].some(isPrime)).toBe(false)
    expect(digitSum('a7b8')).toBe(15)
  })

  it('akzeptiert ein Passwort, das alle Regeln erfüllt', () => {
    expect(isGamePasswordValid(GAME_PASSWORD)).toBe(true)
  })

  it('meldet jede verletzte Regel einzeln', () => {
    const failed = (password: string) => checkPassword(password).filter((rule) => !rule.passed).map((rule) => rule.id)
    expect(failed('abc')).toContain('letters-and-digits')
    expect(failed('Xk7#Pz8Rtqa')).toEqual(['no-vowels'])
    expect(failed('Xk7#Pz8Rtqq')).toEqual(['no-duplicates'])
    expect(failed('Xk7#Pz8Rtq')).toEqual(['prime-length'])
    expect(failed('Xk7#Pz9Rtqm')).toEqual(['digit-sum'])
    expect(failed('Xk7Pz8Rtqmn')).toEqual(['special-character'])
    expect(failed('Xk7#Pz8Rtqmbcdfghjl')).toContain('max-length')
  })

  it('verlangt danach ein normales Passwort', () => {
    expect(normalPasswordProblem('kurz1')).toMatch(/10 Zeichen/)
    expect(normalPasswordProblem('nurbuchstabenhier')).toMatch(/Buchstaben und Zahlen/)
    expect(normalPasswordProblem('Xk7#Pz8Rtqm')).toMatch(/Rätsel-Regeln|10 Zeichen/)
    expect(normalPasswordProblem('mein neues passwort 2026')).toBeNull()
  })
})

describe('Benutzername, Alter und Medaillen', () => {
  it('prüft den Benutzernamen', () => {
    expect(isValidUsername('kurz')).toBe(false)
    expect(isValidUsername('mit leerzeichen')).toBe(false)
    expect(isValidUsername('genau_zehn')).toBe(true)
  })

  it('berechnet das Alter tagesgenau', () => {
    const today = new Date(2026, 11, 19)
    expect(ageOn('2000-12-19', today)).toBe(26)
    expect(ageOn('2000-12-20', today)).toBe(25)
  })

  it('vergibt Medaillen nach Zeit', () => {
    expect(medalForDuration(900)).toBe('gold')
    expect(medalForDuration(901)).toBe('silber')
    expect(medalForDuration(1801)).toBe('bronze')
  })
})

describe('Städte', () => {
  it('findet Städte auch ohne Umlaute und unter englischem Namen', () => {
    expect(cityCount()).toBeGreaterThan(1000)
    expect(normalizeName('Straße Ü')).toBe('strasse u')
    expect(searchCities('munc', 3)[0].name).toBe('München')
    expect(searchCities('Munich', 1)[0].name).toBe('München')
    expect(searchCities('berl', 5).map((city) => city.name)).toContain('Berlin')
    expect(searchCities('', 5)).toEqual([])
  })
})

describe('Passwort-Hashing und Basic Auth', () => {
  it('hasht mit Salt und prüft korrekt', () => {
    const hash = hashPassword('Geheim!')
    expect(hash).not.toContain('Geheim')
    expect(hashPassword('Geheim!')).not.toBe(hash)
    expect(verifyPassword('Geheim!', hash)).toBe(true)
    expect(verifyPassword('falsch', hash)).toBe(false)
    expect(verifyPassword('x', 'kaputt')).toBe(false)
  })

  it('liest den Authorization-Header', () => {
    const header = `Basic ${Buffer.from('nutzer_1:pa:ss#').toString('base64')}`
    expect(parseBasicAuth(header)).toEqual({ username: 'nutzer_1', password: 'pa:ss#' })
    expect(parseBasicAuth(undefined)).toBeNull()
    expect(parseBasicAuth('Bearer abc')).toBeNull()
  })
})
