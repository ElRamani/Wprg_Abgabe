import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { angleDelta, angleOf, DIAL_DIGITS, FINGER_STOP, holeAngle, travelFor } from './rotary'
import './phone.css'

const SIZE = 300
const CENTER = SIZE / 2
const HOLE_RADIUS = 104
const HOLE_SIZE = 21

function polar(angle: number, radius: number) {
  const radians = (angle * Math.PI) / 180
  return { x: CENTER + radius * Math.sin(radians), y: CENTER - radius * Math.cos(radians) }
}

interface Grab {
  index: number
  pointerId: number
  lastAngle: number
}

/**
 * Eine alte Wählscheibe als SVG. Ein Loch greifen, im Uhrzeigersinn bis zum
 * Haken drehen, loslassen: Die Scheibe schnurrt zurück und die Ziffer zählt.
 * Mit der Tastatur wählen Pfeiltasten die Ziffer und Enter oder Leertaste drehen.
 *
 * @param props.onDigit Wird mit jeder fertig gewählten Ziffer aufgerufen
 */
export default function RotaryDial({ onDigit }: { onDigit: (digit: string) => void }) {
  const svg = useRef<SVGSVGElement>(null)
  const [rotation, setRotation] = useState(0)
  const [returning, setReturning] = useState(false)
  const [grab, setGrab] = useState<Grab | null>(null)
  const [selected, setSelected] = useState(4)
  const timers = useRef<number[]>([])

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach((timer) => window.clearTimeout(timer))
  }, [])

  function pointerAngle(event: PointerEvent<SVGSVGElement>): number {
    const box = svg.current!.getBoundingClientRect()
    const scale = box.width / SIZE
    return angleOf(event.clientX - box.left - CENTER * scale, event.clientY - box.top - CENTER * scale)
  }

  function letGo(finalRotation: number, index: number) {
    const reached = finalRotation >= travelFor(index) - 6
    setReturning(true)
    setRotation(0)
    if (reached) onDigit(DIAL_DIGITS[index])
    timers.current.push(window.setTimeout(() => setReturning(false), 150 + finalRotation * 3))
  }

  function handlePointerDown(event: PointerEvent<SVGSVGElement>) {
    if (returning || grab) return
    const box = svg.current!.getBoundingClientRect()
    const scale = box.width / SIZE
    const x = (event.clientX - box.left) / scale
    const y = (event.clientY - box.top) / scale
    const index = DIAL_DIGITS.findIndex((_, position) => {
      const hole = polar(holeAngle(position), HOLE_RADIUS)
      return Math.hypot(hole.x - x, hole.y - y) <= HOLE_SIZE + 4
    })
    if (index === -1) return
    event.currentTarget.setPointerCapture(event.pointerId)
    setSelected(index)
    setGrab({ index, pointerId: event.pointerId, lastAngle: pointerAngle(event) })
  }

  function handlePointerMove(event: PointerEvent<SVGSVGElement>) {
    if (!grab || event.pointerId !== grab.pointerId) return
    const angle = pointerAngle(event)
    const next = Math.min(travelFor(grab.index), Math.max(0, rotation + angleDelta(grab.lastAngle, angle)))
    setRotation(next)
    setGrab({ ...grab, lastAngle: angle })
  }

  function handlePointerUp(event: PointerEvent<SVGSVGElement>) {
    if (!grab || event.pointerId !== grab.pointerId) return
    letGo(rotation, grab.index)
    setGrab(null)
  }

  function cancelGrab() {
    if (!grab) return
    letGo(0, grab.index)
    setGrab(null)
  }

  function handleKeyDown(event: KeyboardEvent<SVGSVGElement>) {
    if (returning) return
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault()
      setSelected((selected + 1) % DIAL_DIGITS.length)
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault()
      setSelected((selected + DIAL_DIGITS.length - 1) % DIAL_DIGITS.length)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      const travel = travelFor(selected)
      setReturning(true)
      setRotation(travel)
      timers.current.push(window.setTimeout(() => letGo(travel, selected), 150 + travel * 2))
    }
  }

  const stop = polar(FINGER_STOP + 14, HOLE_RADIUS + 6)
  const duration = returning ? `${0.15 + rotation / 360}s` : '0s'

  return (
    <div className="dial">
      <svg
        ref={svg}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className={`dial__svg ${grab ? 'dial__svg--grabbing' : ''}`}
        tabIndex={0}
        role="group"
        aria-label={`Wählscheibe. Ausgewählt: ${DIAL_DIGITS[selected]}. Pfeiltasten wählen, Enter dreht.`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={cancelGrab}
        onKeyDown={handleKeyDown}
      >
        <circle cx={CENTER} cy={CENTER} r={146} className="dial__base" />
        {DIAL_DIGITS.map((digit, index) => {
          const point = polar(holeAngle(index), HOLE_RADIUS)
          return (
            <text key={digit} x={point.x} y={point.y + 7} className="dial__digit">
              {digit}
            </text>
          )
        })}

        <g
          className="dial__plate"
          style={{ transform: `rotate(${rotation}deg)`, transition: `transform ${duration} ease-out` }}
        >
          <mask id="dial-holes">
            <rect width={SIZE} height={SIZE} fill="#fff" />
            {DIAL_DIGITS.map((digit, index) => {
              const point = polar(holeAngle(index), HOLE_RADIUS)
              return <circle key={digit} cx={point.x} cy={point.y} r={HOLE_SIZE} fill="#000" />
            })}
          </mask>
          <circle cx={CENTER} cy={CENTER} r={134} className="dial__disc" mask="url(#dial-holes)" />
          {DIAL_DIGITS.map((digit, index) => {
            const point = polar(holeAngle(index), HOLE_RADIUS)
            return (
              <circle
                key={digit}
                cx={point.x}
                cy={point.y}
                r={HOLE_SIZE}
                className={`dial__hole ${index === selected ? 'dial__hole--selected' : ''}`}
              />
            )
          })}
          <circle cx={CENTER} cy={CENTER} r={52} className="dial__center" />
          <text x={CENTER} y={CENTER + 6} className="dial__label">
            Amt
          </text>
        </g>

        <path d={`M ${stop.x - 6} ${stop.y - 14} q 16 6 8 26`} className="dial__stop" />
      </svg>
    </div>
  )
}
