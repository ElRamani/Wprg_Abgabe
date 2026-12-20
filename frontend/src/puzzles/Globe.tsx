import { geoGraticule10, geoOrthographic, geoPath } from 'd3-geo'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { feature, mesh } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import world from 'world-atlas/countries-110m.json'
import type { LonLat } from './geo'
import './globe.css'

const SIZE = 600
const BASE_SCALE = 280
const MAX_ZOOM = 16

const topology = world as unknown as Topology<{ countries: GeometryCollection; land: GeometryCollection }>
const LAND = feature(topology, topology.objects.land)
const BORDERS = mesh(topology, topology.objects.countries, (a, b) => a !== b)
const GRATICULE = geoGraticule10()

interface Drag {
  pointerId: number
  x: number
  y: number
  rotation: [number, number]
  moved: boolean
}

/**
 * Drehbare Erdkugel (orthografische Projektion mit d3-geo, Karte von Natural Earth).
 * Ziehen dreht, Mausrad zoomt, Klick setzt das Fadenkreuz. Tastatur: WASD
 * dreht, Pfeiltasten bewegen das Fadenkreuz, + und − zoomen, Enter oder
 * Leertaste loggt den Punkt unter dem Fadenkreuz ein.
 *
 * @param props.onLogin Wird mit dem Punkt unter dem Fadenkreuz aufgerufen,
 *   oder mit `null`, wenn das Fadenkreuz im Weltall steht
 */
export default function Globe({ onLogin }: { onLogin: (point: LonLat | null) => void }) {
  const svg = useRef<SVGSVGElement>(null)
  const [rotation, setRotation] = useState<[number, number]>([-165, -12])
  const [zoom, setZoom] = useState(1)
  const [cursor, setCursor] = useState<[number, number]>([SIZE / 2, SIZE / 2])
  const drag = useRef<Drag | null>(null)

  const projection = useMemo(
    () => geoOrthographic().scale(BASE_SCALE * zoom).translate([SIZE / 2, SIZE / 2]).rotate(rotation).clipAngle(90),
    [rotation, zoom],
  )
  const path = geoPath(projection)

  useEffect(() => {
    const element = svg.current
    if (!element) return
    function handleWheel(event: WheelEvent) {
      event.preventDefault()
      setZoom((current) => Math.min(MAX_ZOOM, Math.max(1, current * (event.deltaY < 0 ? 1.15 : 1 / 1.15))))
    }
    element.addEventListener('wheel', handleWheel, { passive: false })
    return () => element.removeEventListener('wheel', handleWheel)
  }, [])

  function toSvg(event: PointerEvent<SVGSVGElement>): [number, number] {
    const box = svg.current!.getBoundingClientRect()
    return [((event.clientX - box.left) / box.width) * SIZE, ((event.clientY - box.top) / box.height) * SIZE]
  }

  function pointUnderCursor(): LonLat | null {
    const distance = Math.hypot(cursor[0] - SIZE / 2, cursor[1] - SIZE / 2)
    if (distance > BASE_SCALE * zoom) return null
    const point = projection.invert?.(cursor)
    return point && Number.isFinite(point[0]) ? [point[0], point[1]] : null
  }

  function rotate(dLon: number, dLat: number) {
    setRotation(([lon, lat]) => [lon + dLon, Math.max(-89, Math.min(89, lat + dLat))])
  }

  function handlePointerDown(event: PointerEvent<SVGSVGElement>) {
    event.currentTarget.setPointerCapture(event.pointerId)
    const [x, y] = toSvg(event)
    drag.current = { pointerId: event.pointerId, x, y, rotation, moved: false }
  }

  function handlePointerMove(event: PointerEvent<SVGSVGElement>) {
    const current = drag.current
    if (!current || current.pointerId !== event.pointerId) return
    const [x, y] = toSvg(event)
    const dx = x - current.x
    const dy = y - current.y
    if (!current.moved && Math.hypot(dx, dy) < 5) return
    current.moved = true
    const speed = 0.3 / zoom
    setRotation([current.rotation[0] + dx * speed, Math.max(-89, Math.min(89, current.rotation[1] - dy * speed))])
  }

  function handlePointerUp(event: PointerEvent<SVGSVGElement>) {
    const current = drag.current
    if (!current || current.pointerId !== event.pointerId) return
    if (!current.moved) setCursor(toSvg(event))
    drag.current = null
  }

  function handleKeyDown(event: KeyboardEvent<SVGSVGElement>) {
    const step = 8 / zoom
    const move = (dx: number, dy: number) =>
      setCursor(([x, y]) => [Math.max(0, Math.min(SIZE, x + dx)), Math.max(0, Math.min(SIZE, y + dy))])
    const actions: Record<string, () => void> = {
      w: () => rotate(0, -step),
      s: () => rotate(0, step),
      a: () => rotate(step, 0),
      d: () => rotate(-step, 0),
      ArrowUp: () => move(0, -8),
      ArrowDown: () => move(0, 8),
      ArrowLeft: () => move(-8, 0),
      ArrowRight: () => move(8, 0),
      '+': () => setZoom((current) => Math.min(MAX_ZOOM, current * 1.25)),
      '-': () => setZoom((current) => Math.max(1, current / 1.25)),
      Enter: () => onLogin(pointUnderCursor()),
      ' ': () => onLogin(pointUnderCursor()),
    }
    const action = actions[event.key.length === 1 ? event.key.toLowerCase() : event.key] ?? actions[event.key]
    if (action) {
      event.preventDefault()
      action()
    }
  }

  return (
    <div className="globe">
      <svg
        ref={svg}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="globe__svg"
        tabIndex={0}
        role="application"
        aria-label="Drehbare Erdkugel. WASD dreht, Pfeiltasten bewegen das Fadenkreuz, Plus und Minus zoomen, Enter loggt ein."
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => (drag.current = null)}
        onKeyDown={handleKeyDown}
      >
        <path d={path({ type: 'Sphere' }) ?? undefined} className="globe__ocean" />
        <path d={path(GRATICULE) ?? undefined} className="globe__grid" />
        <path d={path(LAND) ?? undefined} className="globe__land" />
        <path d={path(BORDERS) ?? undefined} className="globe__borders" />
        <g className="globe__cursor" transform={`translate(${cursor[0]} ${cursor[1]})`} aria-hidden="true">
          <circle r="11" />
          <path d="M -20 0 H -6 M 6 0 H 20 M 0 -20 V -6 M 0 6 V 20" />
        </g>
      </svg>

      <div className="actions globe__controls">
        <button type="button" className="button" onClick={() => onLogin(pointUnderCursor())}>
          Hier wohne ich
        </button>
        <button type="button" className="button button--light" aria-label="Hineinzoomen" onClick={() => setZoom(Math.min(MAX_ZOOM, zoom * 1.25))}>
          +
        </button>
        <button type="button" className="button button--light" aria-label="Herauszoomen" onClick={() => setZoom(Math.max(1, zoom / 1.25))}>
          −
        </button>
        <span className="muted">Zoom {zoom.toFixed(1)}×</span>
      </div>
    </div>
  )
}
