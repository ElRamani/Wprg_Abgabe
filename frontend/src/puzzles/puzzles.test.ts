import { describe, expect, it } from 'vitest'
import { countCorrect, QUESTIONS } from '../game/terms'
import {
  addMonths,
  ageComment,
  ageOn,
  daysInMonth,
  describeStep,
  firstWeekday,
  isMonthPlausible,
  monthName,
  monthsBetween,
  toIsoDate,
} from './calendar'
import { distanceKm, HOUSE_NUMBER, isCloseEnough, POSTAL_CODE } from './geo'
import { buildMailbox, checkCode, createCodes } from './mails'
import { angleDelta, angleOf, DIAL_DIGITS, holeAngle, isPhoneLengthOk, travelFor } from './rotary'
import { createSnakeGame, directionForKey, placeFood, tick, turn } from './snake'
import { createSoup, findNoodle, nameProblem, piecesToName, SOUP_LETTERS, stir, takeNoodle } from './soup'

/** Zufall mit festem Startwert, damit Tests immer gleich laufen. */
function seeded(seed = 1) {
  let value = seed
  return () => {
    value = (value * 16807) % 2147483647
    return value / 2147483647
  }
}

describe('Buchstabensuppe', () => {
  it('hat jeden Buchstaben dreimal und Nudeln ohne Buchstaben', () => {
    const soup = createSoup(seeded())
    for (const letter of SOUP_LETTERS) expect(soup.filter((noodle) => noodle.char === letter)).toHaveLength(3)
    expect(soup.filter((noodle) => noodle.char === null).length).toBeGreaterThan(0)
    expect(soup.every((noodle) => Math.hypot(noodle.x - 50, noodle.y - 50) <= 40.01)).toBe(true)
  })

  it('legt genau denselben Buchstaben nach', () => {
    const soup = createSoup(seeded())
    const a = findNoodle(soup, 'A')!
    const { soup: next, taken } = takeNoodle(soup, a.id, seeded(2))
    expect(taken?.char).toBe('A')
    expect(next.filter((noodle) => noodle.char === 'A')).toHaveLength(3)
    expect(next.some((noodle) => noodle.id === a.id)).toBe(false)
    expect(takeNoodle(soup, -1).taken).toBeNull()
  })

  it('rührt um, ohne Nudeln zu verlieren', () => {
    const soup = createSoup(seeded())
    const stirred = stir(soup, seeded(3))
    expect(stirred.map((noodle) => noodle.id)).toEqual(soup.map((noodle) => noodle.id))
    expect(stirred.some((noodle, index) => noodle.x !== soup[index].x)).toBe(true)
  })

  it('macht aus Nudeln Namen und prüft sie', () => {
    expect(piecesToName([null, 'A', 'N', 'N', 'A', null, 'L', 'E', 'N', 'A', null])).toBe('ANNA LENA')
    expect(nameProblem('Max', 'Mustermann')).toBeNull()
    expect(nameProblem('Al', 'Bo')).toMatch(/3 Buchstaben/)
    expect(nameProblem('-Max', 'Muster')).toMatch(/Bindestriche/)
    expect(nameProblem('', 'Muster')).not.toBeNull()
  })
})

describe('Snake', () => {
  it('läuft, frisst Buchstaben in Reihenfolge und gewinnt', () => {
    let state = createSnakeGame(['A', 'B'], 8, seeded())
    state = { ...state, food: { x: state.snake[0].x + 1, y: state.snake[0].y } }
    state = tick(state, seeded())
    expect(state.eaten).toBe(1)
    expect(state.snake).toHaveLength(4)
    state = { ...state, food: { x: state.snake[0].x + 1, y: state.snake[0].y } }
    state = tick(state, seeded())
    expect(state.won).toBe(true)
    expect(state.food).toBeNull()
    expect(tick(state)).toBe(state)
  })

  it('läuft durch Wände und darf nicht umdrehen', () => {
    let state = createSnakeGame(['A'], 6, seeded())
    state = { ...state, snake: [{ x: 5, y: 2 }, { x: 4, y: 2 }, { x: 3, y: 2 }], food: { x: 0, y: 5 } }
    state = tick(state)
    expect(state.snake[0]).toEqual({ x: 0, y: 2 })
    expect(turn(state, 'left').nextDirection).toBe('right')
    expect(turn(state, 'up').nextDirection).toBe('up')
  })

  it('stirbt beim Biss in den eigenen Körper', () => {
    let state = createSnakeGame(['A'], 8, seeded())
    state = {
      ...state,
      snake: [{ x: 2, y: 2 }, { x: 3, y: 2 }, { x: 3, y: 3 }, { x: 2, y: 3 }, { x: 1, y: 3 }],
      direction: 'left',
      nextDirection: 'down',
      food: { x: 7, y: 7 },
    }
    expect(tick(state).over).toBe(true)
  })

  it('legt Futter nur auf freie Felder und kennt die Tasten', () => {
    const snake = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }]
    expect(placeFood(snake, 2, () => 0)).toEqual({ x: 1, y: 1 })
    expect(directionForKey('w')).toBe('up')
    expect(directionForKey('ArrowLeft')).toBe('left')
    expect(directionForKey('x')).toBeNull()
  })
})

describe('Wählscheibe', () => {
  it('braucht für die 1 den kürzesten und für die 0 den längsten Weg', () => {
    const travels = DIAL_DIGITS.map((_, index) => travelFor(index))
    expect(Math.min(...travels)).toBe(travelFor(0))
    expect(Math.max(...travels)).toBe(travelFor(9))
    expect(new Set(DIAL_DIGITS.map((_, index) => holeAngle(index))).size).toBe(10)
  })

  it('rechnet Winkel im Uhrzeigersinn ab 12 Uhr', () => {
    expect(angleOf(0, -10)).toBe(0)
    expect(angleOf(10, 0)).toBe(90)
    expect(angleOf(0, 10)).toBe(180)
    expect(angleDelta(350, 10)).toBe(20)
    expect(angleDelta(10, 350)).toBe(-20)
  })

  it('prüft die Länge der Nummer', () => {
    expect(isPhoneLengthOk('12345')).toBe(false)
    expect(isPhoneLengthOk('1701234567')).toBe(true)
    expect(isPhoneLengthOk('12345678901234')).toBe(false)
  })
})

describe('Kalender', () => {
  const today = new Date(2026, 11, 19)

  it('rechnet mit Monaten', () => {
    expect(addMonths({ year: 2026, month: 12 }, -13)).toEqual({ year: 2025, month: 11 })
    expect(addMonths({ year: 2026, month: 1 }, 1)).toEqual({ year: 2026, month: 2 })
    expect(monthsBetween({ year: 2000, month: 1 }, { year: 2001, month: 3 })).toBe(14)
    expect(describeStep(1)).toBe('1 Monat')
    expect(describeStep(24)).toBe('2 Jahre')
    expect(describeStep(15)).toBe('1 Jahr und 3 Monate')
    expect(daysInMonth({ year: 2024, month: 2 })).toBe(29)
    expect(firstWeekday({ year: 2026, month: 12 })).toBe(1)
    expect(monthName(3)).toBe('März')
    expect(toIsoDate({ year: 2001, month: 4 }, 3)).toBe('2001-04-03')
  })

  it('prüft das Alter', () => {
    expect(ageOn({ year: 2000, month: 12 }, 19, today)).toBe(26)
    expect(ageOn({ year: 2000, month: 12 }, 20, today)).toBe(25)
    expect(isMonthPlausible({ year: 2024, month: 1 }, today)).toBe(false)
    expect(isMonthPlausible({ year: 2000, month: 6 }, today)).toBe(true)
    expect(isMonthPlausible({ year: 1920, month: 1 }, today)).toBe(false)
  })

  it('kommentiert das Alter wie verlangt', () => {
    expect(ageComment(12)).toMatch(/Mama und Papa/)
    expect(ageComment(17)).toMatch(/Schule/)
    expect(ageComment(22)).toMatch(/Perfektes Alter/)
    expect(ageComment(28)).toMatch(/Fritten/)
    expect(ageComment(40)).toBe('Holy Unc.')
  })
})

describe('Globus und Adresse', () => {
  it('misst Entfernungen auf der Erde', () => {
    expect(distanceKm([13.411, 52.524], [13.066, 52.399])).toBeCloseTo(27, -1)
    expect(isCloseEnough([13.4, 52.5], [11.58, 48.14])).toBe(false)
    expect(isCloseEnough([13.4, 52.5], [13.07, 52.4])).toBe(true)
  })

  it('kennt Hausnummern und Postleitzahlen', () => {
    expect(HOUSE_NUMBER.test('12a')).toBe(true)
    expect(HOUSE_NUMBER.test('12-14')).toBe(true)
    expect(HOUSE_NUMBER.test('zwölf')).toBe(false)
    expect(POSTAL_CODE.test('10115')).toBe(true)
    expect(POSTAL_CODE.test('1')).toBe(false)
  })
})

describe('Postfach', () => {
  it('erzeugt fünf verschiedene Codes', () => {
    const codes = createCodes(seeded())
    expect(new Set(Object.values(codes)).size).toBe(5)
  })

  it('versteckt den echten Code im Spam und schickt in Runde 2 einen neuen', () => {
    const codes = createCodes(seeded())
    const first = buildMailbox('a@b.de', codes, 1)
    expect(first.find((mail) => mail.code === codes.real)?.folder).toBe('spam')
    const second = buildMailbox('a@b.de', codes, 2)
    expect(second.length).toBe(first.length + 2)
    expect(second.find((mail) => mail.code === codes.second)?.folder).toBe('promotions')
  })

  it('bewertet eingegebene Codes', () => {
    const codes = createCodes(seeded())
    expect(checkCode(codes.real, codes, 1)).toBe('expired')
    expect(checkCode(codes.second, codes, 2)).toBe('accepted')
    expect(checkCode(codes.real, codes, 2)).toBe('old')
    expect(checkCode(codes.fakeA, codes, 1)).toBe('phishing')
    expect(checkCode('000000', codes, 1)).toBe('wrong')
  })
})

describe('AGB-Test', () => {
  it('zählt richtige Antworten', () => {
    const allRight = Object.fromEntries(QUESTIONS.map((question) => [question.id, question.answer]))
    expect(countCorrect(allRight)).toBe(QUESTIONS.length)
    expect(countCorrect({})).toBe(0)
  })
})
