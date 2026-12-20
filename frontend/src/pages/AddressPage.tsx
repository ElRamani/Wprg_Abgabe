import { useEffect, useState, type FormEvent } from 'react'
import { errorMessage, isAbortError } from '../api/client'
import { searchCities, type Address, type City } from '../api/endpoints'
import PuzzleLayout from '../components/PuzzleLayout'
import SolvedNote from '../components/SolvedNote'
import { draftOf, useGame } from '../game/gameContext'
import { cleanInput } from '../game/text'
import { distanceKm, HOUSE_NUMBER, isCloseEnough, POSTAL_CODE, type LonLat } from '../puzzles/geo'
import Globe from '../puzzles/Globe'
import '../puzzles/globe.css'

interface AddressDraft {
  address: Address
  city: City
  step: 'doubt' | 'globe'
}

const EMPTY: Address = { street: '', houseNumber: '', postalCode: '', city: '' }

function sameName(a: string, b: string): boolean {
  return a.localeCompare(b, 'de', { sensitivity: 'base' }) === 0
}

/**
 * Rätsel „Vertrauen ist gut“: Erst ein ganz normales Adressformular, dann
 * muss man den Wohnort auf einem drehbaren Globus zeigen.
 */
export default function AddressPage() {
  const { game, solve, saveDraft, addRage } = useGame()
  const [draft, setDraft] = useState<AddressDraft | undefined>(() => draftOf<AddressDraft>(game, 'address'))
  const [form, setForm] = useState<Address>(draft?.address ?? EMPTY)
  const [suggestions, setSuggestions] = useState<City[]>([])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (form.city.trim().length < 2) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      searchCities(form.city.trim(), controller.signal).then(
        (result) => setSuggestions(result.items),
        (caught: unknown) => {
          if (!isAbortError(caught)) setSuggestions([])
        },
      )
    }, 250)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [form.city])

  function update(next: AddressDraft | undefined) {
    setDraft(next)
    saveDraft('address', next)
  }

  function change(field: keyof Address, value: string) {
    setForm({ ...form, [field]: cleanInput(value) })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const address = {
      street: form.street.trim(),
      houseNumber: form.houseNumber.trim(),
      postalCode: form.postalCode.trim(),
      city: form.city.trim(),
    }
    const problem =
      address.street.length < 2
        ? 'Bitte gib eine Straße an.'
        : !HOUSE_NUMBER.test(address.houseNumber)
          ? 'Die Hausnummer sieht ungewöhnlich aus, zum Beispiel 12 oder 12a.'
          : !POSTAL_CODE.test(address.postalCode)
            ? 'Die Postleitzahl sieht ungewöhnlich aus.'
            : address.city.length < 2
              ? 'Bitte gib deine Stadt an.'
              : null
    if (problem) {
      setMessage(problem)
      addRage()
      return
    }

    setBusy(true)
    try {
      const { items } = await searchCities(address.city)
      const city = items.find((candidate) => sameName(candidate.name, address.city))
      if (!city) {
        setMessage('Diese Stadt kennen wir nicht. Nimm die nächstgrößere Stadt aus der Vorschlagsliste.')
        return
      }
      setMessage('')
      update({ address: { ...address, city: city.name }, city, step: 'doubt' })
    } catch (caught) {
      setMessage(errorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  function login(point: LonLat | null) {
    if (!draft) return
    if (!point) {
      addRage()
      setMessage('Das ist der Weltraum. Da wohnt niemand.')
      return
    }
    const home: LonLat = [draft.city.lon, draft.city.lat]
    if (isCloseEnough(point, home)) {
      solve('address', { address: draft.address })
      return
    }
    addRage()
    setMessage(`Ich glaube ja eher nicht. (Daneben um ${Math.round(distanceKm(point, home)).toLocaleString('de-DE')} km.)`)
  }

  if (game?.solved.includes('address') && game.data.address) {
    const { street, houseNumber, postalCode, city } = game.data.address
    return (
      <PuzzleLayout id="address" intro="Und wo wohnst du?">
        <SolvedNote text={`${street} ${houseNumber}, ${postalCode} ${city}. Wir glauben es dir jetzt.`} />
      </PuzzleLayout>
    )
  }

  return (
    <PuzzleLayout id="address" intro="Und wo wohnst du? Ganz normale Adresse, ganz normales Formular.">
      {!draft ? (
        <form className="form" onSubmit={handleSubmit} noValidate>
          <div className="field-row">
            <label className="field">
              Straße
              <input value={form.street} onChange={(event) => change('street', event.target.value)} autoComplete="address-line1" maxLength={80} />
            </label>
            <label className="field">
              Hausnummer
              <input value={form.houseNumber} onChange={(event) => change('houseNumber', event.target.value)} maxLength={10} />
            </label>
          </div>
          <div className="field-row field-row--reverse">
            <label className="field">
              Postleitzahl
              <input value={form.postalCode} onChange={(event) => change('postalCode', event.target.value)} autoComplete="postal-code" maxLength={10} />
            </label>
            <label className="field">
              Stadt
              <input
                value={form.city}
                onChange={(event) => change('city', event.target.value)}
                list="city-suggestions"
                autoComplete="off"
                maxLength={80}
              />
              <datalist id="city-suggestions">
                {suggestions.map((city) => (
                  <option key={`${city.name}-${city.country}-${city.lat}`} value={city.name}>
                    {city.name}, {city.country}
                  </option>
                ))}
              </datalist>
            </label>
          </div>
          {message && (
            <p className="message message--error" role="alert">
              {message}
            </p>
          )}
          <div>
            <button type="submit" className="button" disabled={busy}>
              Adresse speichern
            </button>
          </div>
        </form>
      ) : draft.step === 'doubt' ? (
        <div className="address-doubt">
          <p className="address-quote slip">
            Weißt du, ich glaube dir ja total, dass das deine Adresse ist. Aber man sagt ja so schön: Vertrauen ist gut,
            Kontrolle ist besser.
          </p>
          <div className="actions">
            <button type="button" className="button" onClick={() => update({ ...draft, step: 'globe' })}>
              Na gut, zeig her
            </button>
            <button type="button" className="button button--light" onClick={() => update(undefined)}>
              Adresse ändern
            </button>
          </div>
        </div>
      ) : (
        <>
          <h2>Du wohnst auf der Erde? Dann nenn mir alle Städte.</h2>
          <p>Na gut, eine reicht. Zeig mir auf dem Globus, wo {draft.city.name} liegt.</p>
          {message && (
            <p className="message message--error" role="alert">
              {message}
            </p>
          )}
          <Globe onLogin={login} />
        </>
      )}
    </PuzzleLayout>
  )
}
