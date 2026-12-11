<script module lang="ts">
import type {
  GlassDateMatchers,
  GlassDateReelChangeDetails,
  GlassDateReelHourCycle,
  GlassDateReelMode,
} from './date-reel-model'

export {
  DATE_REEL,
  createDateReelController,
  type GlassDateMatcher,
  type GlassDateMatchers,
  type GlassDateReelChangeDetails,
  type GlassDateReelChangeOptions,
  type GlassDateReelController,
  type GlassDateReelControllerTarget,
  type GlassDateReelHourCycle,
  type GlassDateReelMode,
  type GlassDateReelValueChangeReason,
} from './date-reel-model'

export type GlassDateReelProps = {
  /** Which wheels: the date and the time (default), the date alone, or the time alone. */
  mode?: GlassDateReelMode
  /** The value, as an ISO string: `"2026-12-10T09:00"`, `"2026-12-10"` or `"09:00"`. Pass it to control the picker. */
  value?: string | null
  /** The value it starts with when uncontrolled. Left out, the wheels start at now. */
  defaultValue?: string | null
  /** Runs once a wheel has come to rest on a new entry, and on every change from the keyboard. */
  onValueChange?: (value: string | null, details: GlassDateReelChangeDetails) => void
  /** The earliest value (ISO). Also where the year wheel begins (default: 100 years back). */
  min?: string
  /** The latest value (ISO). Also where the year wheel ends (default: 20 years ahead). */
  max?: string
  /** A 12 or 24 hour clock. Defaults to the locale's. */
  hourCycle?: GlassDateReelHourCycle
  /** The language for the reels' order, month names and AM/PM. Defaults to the page's. */
  locale?: string
  /** Dates that can't be chosen. Date modes only. */
  unavailable?: GlassDateMatchers
  /** Minutes between two entries of the minute wheel: 1 (default), 5, 10, 15 or 30. */
  minuteStep?: 1 | 5 | 10 | 15 | 30
  /** The wheels turn in, one after another, the first time the picker is seen. Default `true`. */
  intro?: boolean
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  /** Submits the ISO value under this name. */
  name?: string
  form?: string
  /** A controller (`createDateReelController()`) to set the value from elsewhere: the wheels turn to it. */
  controller?:
    | import('./date-reel-model').GlassDateReelController
    | {
        setValue: (value: string | null, options?: import('./date-reel-model').GlassDateReelChangeOptions) => boolean
        getValue: () => string | null
      }
  'aria-label'?: string
  'aria-labelledby'?: string
  class?: string
  [key: string]: unknown
}
</script>

<script lang="ts">
// GlassDateReel — a date and time picker of wheels that turn through one band across them.
//
//        Sep   24   2026    8   55   AM
//      ( Oct   25   2027    9   00   PM )      ← the band: one quiet fill across every reel
//        Nov   26   2028   10   05
//
// Svelte port of bilalgursen/liquid-glass (MIT), 1:1 with the upstream React component:
//   - mode datetime/date/time, ISO string values, defaultValue, onValueChange with reasons,
//   - min/max, hourCycle, locale, unavailable, minuteStep, intro, disabled, readOnly,
//   - required/name/form and the hidden input the form submits,
//   - the keyboard, typing, paste, controller, ARIA and the flat fill band (not glass).
//
// The wheels' motion was measured on Arc UI's Date reel (DATE_REEL): 20° a row, a 3.36-row
// radius, a perspective four radii away, cos^1.5 opacity, friction, rubber band, springs.

import { onDestroy, onMount, untrack } from 'svelte'
import { rubberBand, stepSpring, type Spring } from './engine'
import {
  DATE_REEL,
  DATE_REEL_CONTROLLER,
  NODES,
  SIDE,
  boundsOf,
  clampDay,
  compose,
  createDateReelController,
  fieldsOf,
  hourCycleOf,
  indexOfValue,
  makeChangeDetails,
  normalizeValue,
  nowValue,
  pageStepOf,
  parseDate,
  problemOf,
  segmentsOf,
  specOf,
  stepField,
  stepToEnd,
  typeDigit,
  typePeriod,
  typesOf,
  valueAt,
  valueOf,
  type DateReelProblem,
  type EditableType,
  type Fields,
  type Format,
  type GlassDateReelChangeOptions,
  type GlassDateReelController,
  type GlassDateReelControllerTarget,
  type SegmentData,
  type SegmentType,
  type Spec,
} from './date-reel-model'

// ── Props ──

let {
  mode = 'datetime',
  value = $bindable<string | null | undefined>(undefined),
  defaultValue,
  onValueChange,
  min,
  max,
  hourCycle,
  locale,
  unavailable,
  minuteStep = 1,
  intro = true,
  disabled = false,
  readOnly = false,
  required = false,
  name,
  form,
  controller,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  class: className = '',
  ...rest
}: GlassDateReelProps = $props()

// ── Locale, format and bounds ──

let pageLang = $state('en-US')
const activeLocale = $derived(locale ?? pageLang)
const activeHourCycle = $derived(
  (hourCycle ?? hourCycleOf(activeLocale)) as GlassDateReelHourCycle,
)
const format = $derived({
  kind: mode === 'time' ? 'time' : 'date',
  granularity: mode === 'date' ? 'day' : 'minute',
  hourCycle: activeHourCycle,
  locale: activeLocale,
} as Format)

const thisYear = new Date().getFullYear()
const years = $derived(
  [
    min ? Number(min.slice(0, 4)) || thisYear - 100 : thisYear - 100,
    max ? Number(max.slice(0, 4)) || thisYear + 20 : thisYear + 20,
  ] as [number, number],
)

// ── Value and segments ──

function initialRaw(): string | null {
  if (value === undefined && defaultValue === undefined) return nowValue(mode, minuteStep)
  return value !== undefined ? value : (defaultValue ?? null)
}

const initialRawValue = initialRaw()
const initialFormat = untrack(() => format)
const initialStartValue = normalizeValue(initialRawValue, initialFormat)

let currentValue = $state<string | null>(initialStartValue)
let fields = $state<Fields>(fieldsOf(initialStartValue, initialFormat))
let buffer = $state<{ type: EditableType; text: string } | null>(null)
let lastProp: string | null | undefined =
  value === undefined ? undefined : normalizeValue(value, initialFormat)

// The hidden input the form submits follows the value at once, before Svelte flushes a
// state change: Enter in a reel submits the value that was just typed, not the one before it.
function syncHidden() {
  if (hiddenEl) hiddenEl.value = currentValue ?? ''
  syncValidity()
}

const keepsValueOnReset = untrack(() => value !== undefined && defaultValue === undefined)

const segments = $derived.by(() => segmentsOf(format, fields, buffer))
const editableSegments = $derived(segments.filter((segment) => segment.editable))
const literalSegments = $derived(segments.filter((segment) => !segment.editable))
const partial = $derived.by(
  () => currentValue === null && typesOf(format).some((type) => fields[type] !== null),
)
const empty = $derived(currentValue === null && !partial)
const problem = $derived(
  problemOf(currentValue, min ?? null, max ?? null, unavailable ?? null) as DateReelProblem,
)
const invalid = $derived(!!problem)

const minBound = $derived(min ?? null)
const maxBound = $derived(max ?? null)

// Follow the page's language, as UI SDK's segments do. English on the server and at first paint.
$effect(() => {
  const nextFormat = format
  untrack(() => {
    const normalized = normalizeValue(currentValue, nextFormat)
    currentValue = normalized
    fields = fieldsOf(normalized, nextFormat)
    buffer = null
    lastProp = value === undefined ? undefined : normalizeValue(value, nextFormat)
    syncHidden()
  })
})

// A value that changed outside the reels (a controller, a typed digit, a shortened month)
// turns the reels to it. The reel layout effect below settles them, one after another.
$effect(() => {
  const propValue = value
  if (propValue === undefined) return
  const normalized = normalizeValue(propValue, format)
  if (normalized === lastProp) return
  lastProp = normalized
  if (normalized !== currentValue) {
    currentValue = normalized
    fields = fieldsOf(normalized, format)
    buffer = null
    syncHidden()
  }
})

function setValueInternal(
  next: string | null,
  options: GlassDateReelChangeOptions = {},
): boolean {
  const reason = options.reason ?? 'imperative'
  const normalized = next === null ? null : normalizeValue(next, format)
  if (next !== null && normalized === null) return false

  if (normalized === currentValue) {
    fields = fieldsOf(normalized, format)
    buffer = null
    syncHidden()
    return true
  }

  const previous = currentValue
  const details = makeChangeDetails(reason, options.event)
  onValueChange?.(normalized, details)
  if (details.canceled) {
    fields = fieldsOf(currentValue, format)
    buffer = null
    return false
  }
  // A change made from inside the callback (a controller call) wins, as UI SDK's does.
  if (currentValue !== previous) return true

  currentValue = normalized
  fields = fieldsOf(normalized, format)
  buffer = null
  lastProp = normalized
  value = normalized
  syncHidden()
  return true
}

const internalController = createDateReelController()
const activeController = $derived((controller ?? internalController) as GlassDateReelController)

const controllerTarget: GlassDateReelControllerTarget = {
  getValue: () => currentValue,
  setValue: (next, options) => setValueInternal(next, options),
  clear: (options) => setValueInternal(null, options),
  focus: (segment) => focusSegment(segment),
}

$effect(() => {
  const attach = activeController[DATE_REEL_CONTROLLER]
  if (!attach) return
  return attach(controllerTarget)
})

function driveController(
  next: string | null,
  options?: GlassDateReelChangeOptions,
): boolean {
  const accepted = activeController.setValue(next, options)
  if (accepted && activeController !== internalController) {
    const now = activeController.getValue()
    if (now !== currentValue) applyExternal(now)
  }
  return accepted
}

function applyExternal(next: string | null): void {
  const normalized = normalizeValue(next, format)
  if (normalized === currentValue) return
  currentValue = normalized
  fields = fieldsOf(normalized, format)
  buffer = null
  lastProp = normalized
  syncHidden()
}

// ── Reel model ──

type Reel = {
  spec: Spec
  specKey: string
  pos: number
  target: number
  value: number | null
  motion: 'rest' | 'drag' | 'glide' | 'spring' | 'wheel'
  spring: Spring
  pace: { omega: number; zeta: number }
  rate: number
  wait: number
  commit: boolean
  wheelTarget: number
  wheelIdle: number
  drag: { y0: number; pos0: number; samples: { t: number; y: number }[]; moved: number; pointer: number } | null
  el: HTMLElement | null
  drum: HTMLElement[]
  lens: HTMLElement[]
  shown: string[]
}

const reels = new Map<SegmentType, Reel>()
let raf = 0
let last = 0
let reducedMotion = false
let keyAt = -Infinity
let advancedTo: HTMLElement | null = null

const HEIGHT = 2 * DATE_REEL.radius * DATE_REEL.row

function wake() {
  if (raf || typeof window === 'undefined') return
  last = performance.now()
  raf = requestAnimationFrame(frame)
}

function stop() {
  if (raf) {
    cancelAnimationFrame(raf)
    raf = 0
  }
}

function frame(now: number) {
  raf = 0
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
  last = now
  let moving = false
  for (const reel of reels.values()) {
    if (stepReel(reel, dt)) moving = true
    drawReel(reel)
  }
  if (moving) wake()
}

function settleReel(
  reel: Reel,
  target: number,
  { commit = false, wait = 0, pace = DATE_REEL.spring }: { commit?: boolean; wait?: number; pace?: { omega: number; zeta: number } } = {},
) {
  reel.target = target
  reel.pace = pace
  reel.commit = commit
  reel.wait = wait
  reel.motion = 'spring'
  reel.spring.x = reel.pos
  if (reducedMotion) reel.wait = 0
  wake()
}

function landIndex(reel: Reel, at: number): number {
  const i = Math.round(at)
  return reel.spec.cyclic ? i : Math.max(0, Math.min(reel.spec.count - 1, i))
}

function restReel(reel: Reel): false {
  const { spec } = reel
  reel.motion = 'rest'
  reel.spring.v = 0
  if (spec.cyclic) {
    const wrapped = ((reel.target % spec.count) + spec.count) % spec.count
    reel.pos += wrapped - reel.target
    reel.target = wrapped
  }
  reel.spring.x = reel.pos
  if (reel.commit) {
    reel.commit = false
    const nextValue = valueAt(spec, reel.target)
    if (nextValue !== reel.value) {
      reel.value = nextValue
      commitReel(spec.type, nextValue)
    }
  }
  return false
}

function stepReel(reel: Reel, dt: number): boolean {
  if (reel.motion === 'rest' || reel.motion === 'drag') return false
  if (reel.wait > 0) {
    reel.wait -= dt
    return true
  }
  if (reducedMotion) {
    reel.pos = reel.target
    return restReel(reel)
  }
  if (reel.motion === 'glide') {
    const left = (reel.target - reel.pos) * Math.exp(-reel.rate * dt)
    reel.pos = reel.target - left
    reel.spring.v = reel.rate * left
    if (Math.abs(left) < 0.002) {
      reel.pos = reel.target
      return restReel(reel)
    }
    return true
  }
  if (reel.motion === 'wheel') {
    reel.wheelIdle += dt
    if (reel.wheelIdle > 0.15) reel.wheelTarget = landIndex(reel, reel.wheelTarget)
    const moving = stepSpring(reel.spring, reel.wheelTarget, DATE_REEL.wheelSpring, dt)
    reel.pos = reel.spring.x
    if (!moving && reel.wheelIdle > 0.15) {
      reel.target = reel.wheelTarget
      return restReel(reel)
    }
    return true
  }
  const moving = stepSpring(reel.spring, reel.target, reel.pace, dt)
  reel.pos = reel.spring.x
  return moving || !restReel(reel)
}

function drawReel(reel: Reel) {
  const { angle, radius, depth, fade } = DATE_REEL
  const R = radius * DATE_REEL.row
  const D = depth * R
  const base = Math.round(reel.pos)
  for (let k = -SIDE; k <= SIDE; k++) {
    const i = base + k
    const slot = ((i % NODES) + NODES) % NODES
    const off = i - reel.pos
    const theta = off * angle
    const inside = reel.spec.cyclic || (i >= 0 && i < reel.spec.count)
    const text = inside ? reel.spec.label(valueAt(reel.spec, i)) : ''
    const visible = Math.abs(theta) < Math.PI / 2 - 1e-3
    const cos = Math.cos(theta)
    const p = D / (D + R * (1 - cos))
    const transform = visible
      ? `translate3d(0px, ${(R * Math.sin(theta)).toFixed(2)}px, 0px) scale(${p.toFixed(4)}, ${(p * cos).toFixed(4)})`
      : 'scale(0)'
    const opacity = visible ? Math.pow(cos, fade).toFixed(3) : '0'
    for (const [nodes, lens] of [
      [reel.drum, false],
      [reel.lens, true],
    ] as const) {
      const node = nodes[slot]
      if (!node) continue
      const cache = slot + (lens ? NODES : 0)
      if (reel.shown[cache] !== text) {
        node.textContent = text
        reel.shown[cache] = text
      }
      node.style.transform = transform
      node.style.opacity = lens ? (visible ? '1' : '0') : opacity
    }
  }
}

function reelSegments(): SegmentData[] {
  return Array.from(reels.values()).map(
    (reel) =>
      ({
        type: reel.spec.type,
        value: reel.value,
        editable: true,
        key: reel.spec.type,
        text: '',
        min: reel.spec.min,
        max: reel.spec.min + (reel.spec.count - 1) * reel.spec.step,
        empty: reel.value === null,
        label: '',
      }) as SegmentData,
  )
}

function commitReel(type: SegmentType, nextValue: number) {
  const next = compose(segments, mode, { [type]: nextValue })
  driveController(next)
}

// A value that changed from outside the reels (a key, a typed digit, the controller, a month
// that shortens the day) turns the reels to it on the spring, the shorter way round, one after
// another. A key or a typed digit turns them on the spring a release lands on; the controller,
// on a softer one.
$effect(() => {
  const editable = editableSegments
  const pace = performance.now() - keyAt < 250 ? DATE_REEL.spring : DATE_REEL.set
  let order = 0
  for (const segment of editable) {
    const reel = reels.get(segment.type as SegmentType)
    if (!reel || segment.value === null) continue
    const want = reel.spec.cyclic
      ? indexOfValue(reel.spec, segment.value)
      : Math.max(0, Math.min(reel.spec.count - 1, indexOfValue(reel.spec, segment.value)))
    const current = reel.spec.cyclic
      ? ((reel.target % reel.spec.count) + reel.spec.count) % reel.spec.count
      : reel.target
    reel.value = segment.value
    if (want === current) continue
    if (reel.motion === 'drag') continue
    let to = want
    if (reel.spec.cyclic) {
      const n = reel.spec.count
      let d = ((want - current) % n + n) % n
      if (d > n / 2) d -= n
      to = reel.target + d
    }
    settleReel(reel, to, { wait: order * DATE_REEL.stagger, pace })
    order++
  }
})

// The way in: the first time half of it is on screen, each reel turns in from DATE_REEL.intro
// rows back (a reel that ends comes from its other end), one after another, as it fades in.
let introState = $state<'wait' | 'play' | 'done'>(untrack(() => intro) ? 'wait' : 'done')
let rootEl = $state<HTMLDivElement | null>(null)

$effect(() => {
  if (introState !== 'wait' || !rootEl) return
  if (typeof IntersectionObserver === 'undefined') {
    introState = 'done'
    return
  }
  const el = rootEl
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      io.disconnect()
      let order = 0
      for (const reel of reels.values()) {
        const { spec } = reel
        const to = reel.target
        let from = to - DATE_REEL.intro - order
        if (!spec.cyclic && from < 0) {
          from =
            to + DATE_REEL.intro + order < spec.count
              ? to + DATE_REEL.intro + order
              : to === 0
                ? Math.min(spec.count - 1, 1)
                : 0
        }
        reel.pos = from
        reel.motion = 'glide'
        reel.rate = DATE_REEL.friction
        reel.wait = order * DATE_REEL.stagger + DATE_REEL.reveal.turn
        reel.commit = false
        drawReel(reel)
        order++
      }
      introState = 'play'
      wake()
    },
    { threshold: 0.5 },
  )
  io.observe(el)
  return () => io.disconnect()
})

// ── Column action: DOM, wheel and the reel's own model ──

type ColumnParams = {
  type: SegmentType
  segment: SegmentData
  spec: Spec
  locale: string
  disabled: boolean
  readOnly: boolean
}

const specKeyOf = (spec: Spec, locale: string) =>
  `${spec.type}|${spec.min}|${spec.count}|${spec.step}|${spec.cyclic}|${locale}`

function reelColumn(node: HTMLElement, params: ColumnParams) {
  let current = params
  const type = params.type
  const drumSpan = node.querySelector<HTMLElement>('[data-reel-drum]:not([data-reel-window])')
  const lensSpan = node.querySelector<HTMLElement>('[data-reel-window]')
  const drum = Array.from(drumSpan?.children ?? []) as HTMLElement[]
  const lens = Array.from(lensSpan?.children ?? []) as HTMLElement[]

  let reel = reels.get(type)
  if (!reel) {
    const raw = params.segment.value === null ? 0 : indexOfValue(params.spec, params.segment.value)
    const at = params.spec.cyclic
      ? raw
      : Math.max(0, Math.min(params.spec.count - 1, raw))
    reel = {
      spec: params.spec,
      specKey: specKeyOf(params.spec, params.locale),
      pos: at,
      target: at,
      value: params.segment.value,
      motion: 'rest',
      spring: { x: at, v: 0 },
      pace: DATE_REEL.spring,
      rate: DATE_REEL.friction,
      wait: 0,
      commit: false,
      wheelTarget: at,
      wheelIdle: 0,
      drag: null,
      el: node,
      drum,
      lens,
      shown: [],
    }
    reels.set(type, reel)
  }
  const columnReel = reel

  function update(next: ColumnParams) {
    current = next
    const key = specKeyOf(next.spec, next.locale)
    if (columnReel.specKey !== key) {
      const resting = columnReel.motion === 'rest'
      columnReel.spec = next.spec
      columnReel.specKey = key
      columnReel.shown = []
      if (resting) {
        const raw =
          next.segment.value === null ? 0 : indexOfValue(next.spec, next.segment.value)
        const at = next.spec.cyclic
          ? raw
          : Math.max(0, Math.min(next.spec.count - 1, raw))
        columnReel.pos = columnReel.target = columnReel.spring.x = at
      }
    } else {
      columnReel.spec = next.spec
    }
    columnReel.el = node
    drawReel(columnReel)
  }

  update(params)

  const onWheel = (event: WheelEvent) => {
    if (!columnReel || current.disabled || current.readOnly) return
    event.preventDefault()
    const dy =
      event.deltaMode === 1
        ? event.deltaY * 16
        : event.deltaMode === 2
          ? event.deltaY * node.clientHeight
          : event.deltaY
    if (columnReel.motion !== 'wheel') {
      columnReel.wheelTarget =
        columnReel.motion === 'rest' ? columnReel.target : columnReel.pos
      columnReel.spring.x = columnReel.pos
    }
    columnReel.motion = 'wheel'
    columnReel.commit = true
    columnReel.wait = 0
    columnReel.wheelIdle = 0
    columnReel.wheelTarget += dy / DATE_REEL.wheel
    if (!columnReel.spec.cyclic) {
      columnReel.wheelTarget = Math.max(
        0,
        Math.min(columnReel.spec.count - 1, columnReel.wheelTarget),
      )
    }
    wake()
  }

  node.addEventListener('wheel', onWheel, { passive: false })

  return {
    update,
    destroy() {
      node.removeEventListener('wheel', onWheel)
      if (reels.get(type) === columnReel) reels.delete(type)
    },
  }
}

// ── Pointer, keys and typing ──

const segmentEls: Partial<Record<SegmentType, HTMLInputElement>> = {}
function bindSegment(node: HTMLInputElement, type: SegmentType) {
  segmentEls[type] = node
  return {
    destroy() {
      if (segmentEls[type] === node) delete segmentEls[type]
    },
  }
}

let groupEl = $state<HTMLDivElement | null>(null)
let hiddenEl = $state<HTMLInputElement | null>(null)
let formDisabled = $state(false)

const effectiveDisabled = $derived(disabled || formDisabled)

function editable(): boolean {
  return !effectiveDisabled && !readOnly
}

function orderedInputs(): HTMLInputElement[] {
  return editableSegments
    .map((segment) => segmentEls[segment.type as SegmentType])
    .filter((input): input is HTMLInputElement => !!input)
}

function focusSegment(type?: string): void {
  if (type) {
    segmentEls[type as SegmentType]?.focus({ preventScroll: true })
    return
  }
  orderedInputs()[0]?.focus({ preventScroll: true })
}

function isRtl(el: HTMLElement): boolean {
  return getComputedStyle(el).direction === 'rtl'
}

function moveFocus(from: HTMLInputElement, offset: number): boolean {
  const list = orderedInputs()
  const target = list[list.indexOf(from) + offset]
  target?.focus({ preventScroll: true })
  return !!target
}

const selectFrames = new WeakMap<HTMLInputElement, number>()
function selectInput(input: HTMLInputElement) {
  cancelAnimationFrame(selectFrames.get(input) ?? 0)
  const frameId = requestAnimationFrame(() => {
    if (input.matches(':focus')) input.select()
  })
  selectFrames.set(input, frameId)
}

function writeInput(input: HTMLInputElement) {
  const type = input.dataset.type as SegmentType | undefined
  if (!type) return
  const text = segments.find((segment) => segment.key === type)?.text ?? ''
  if (input.value !== text) input.value = text
  if (document.activeElement === input) selectInput(input)
}

// UI SDK selects the segment it edits whenever its value changes: the next digit replaces it.
$effect(() => {
  segments.length
  const active = document.activeElement
  if (
    active instanceof HTMLInputElement &&
    active.classList.contains('lg-date-reel-segment') &&
    groupEl?.contains(active)
  ) {
    selectInput(active)
  }
})

function segmentFor(type: SegmentType): SegmentData | undefined {
  return segments.find((segment) => segment.key === type)
}

function nearestSegment(event: MouseEvent): HTMLInputElement | undefined {
  const list = orderedInputs()
  if (!editable() || list.some((el) => el.contains(event.target as Node))) return undefined
  const distance = (el: HTMLInputElement) => {
    const { left, right } = el.getBoundingClientRect()
    return Math.max(left - event.clientX, event.clientX - right, 0)
  }
  return list.reduce<HTMLInputElement | undefined>(
    (best, el) => (!best || distance(el) < distance(best) ? el : best),
    undefined,
  )
}

function onGroupMouseDown(event: MouseEvent) {
  if (nearestSegment(event)) event.preventDefault()
}

function onGroupClick(event: MouseEvent) {
  nearestSegment(event)?.focus({ preventScroll: true })
}

function onPointerDown(event: PointerEvent, type: SegmentType) {
  const reel = reels.get(type)
  if (!reel || effectiveDisabled || event.button !== 0) return
  event.preventDefault()
  const input = segmentEls[type]
  if (input) {
    input.dataset.pressed = ''
    input.focus({ preventScroll: true })
  }
  if (readOnly) return
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  // A reel caught while it turns stops where it is.
  reel.motion = 'drag'
  reel.wait = 0
  reel.drag = {
    y0: event.clientY,
    pos0: reel.pos,
    samples: [{ t: performance.now(), y: event.clientY }],
    moved: 0,
    pointer: event.pointerId,
  }
  groupEl?.setAttribute('data-dragging', '')
}

function onPointerMove(event: PointerEvent, type: SegmentType) {
  const reel = reels.get(type)
  const drag = reel?.drag
  if (!reel || !drag || drag.pointer !== event.pointerId) return
  drag.moved = Math.max(drag.moved, Math.abs(event.clientY - drag.y0))
  drag.samples.push({ t: performance.now(), y: event.clientY })
  if (drag.samples.length > 8) drag.samples.shift()
  // One row per row of arc at the band: the drum's face moves with the finger.
  const raw = drag.pos0 - (event.clientY - drag.y0) / DATE_REEL.drag
  const { limit, resistance } = DATE_REEL.stretch
  const lastIndex = reel.spec.count - 1
  reel.pos = reel.spec.cyclic
    ? raw
    : raw < 0
      ? -rubberBand(-raw, limit, resistance)
      : raw > lastIndex
        ? lastIndex + rubberBand(raw - lastIndex, limit, resistance)
        : raw
  drawReel(reel)
}

function onPointerUp(event: PointerEvent, type: SegmentType) {
  const reel = reels.get(type)
  const drag = reel?.drag
  if (!reel || !drag || drag.pointer !== event.pointerId) return
  reel.drag = null
  groupEl?.removeAttribute('data-dragging')
  const { spec } = reel
  // A tap off the band turns the entry that was tapped in.
  if (drag.moved < 4 && event.type === 'pointerup') {
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
    const R = DATE_REEL.radius * DATE_REEL.row
    const y = Math.max(-1, Math.min(1, (event.clientY - (box.top + box.height / 2)) / R))
    const rows = Math.asin(y) / DATE_REEL.angle
    settleReel(reel, landIndex(reel, reel.pos + rows), { commit: true })
    return
  }
  // The finger's speed over its last moves (60 ms), in entries a second: none if it had stopped.
  const now = performance.now()
  const recent = drag.samples.filter((sample) => now - sample.t < 60)
  const first = recent[0]
  const end = recent[recent.length - 1]
  const span = first && end ? (end.t - first.t) / 1000 : 0
  const velocity = span > 0.004 ? -((end.y - first.y) / DATE_REEL.drag) / span : 0
  reel.spring.v = velocity
  const past = !spec.cyclic && (reel.pos < 0 || reel.pos > spec.count - 1)
  if (!past && Math.abs(velocity) > 0.5) {
    // A flick glides on and slows by friction; it lands on the entry it reaches, and the glide
    // is reshaped a little so that it ends there exactly.
    const target = landIndex(reel, reel.pos + velocity / DATE_REEL.friction)
    const rate = velocity / (target - reel.pos)
    if (rate > 1 && rate < 8) {
      reel.target = target
      reel.rate = rate
      reel.motion = 'glide'
      reel.commit = true
      reel.wait = 0
      wake()
      return
    }
    settleReel(reel, target, { commit: true })
    reel.spring.v = velocity
    return
  }
  settleReel(reel, landIndex(reel, reel.pos), { commit: true })
}

function startOf(type: EditableType, direction: 1 | -1, fieldsNow: Fields): number {
  const now = new Date()
  if (type === 'year') return now.getFullYear()
  if (type === 'month') return now.getMonth() + 1
  const [minValue, maxValue] = boundsOf(type, fieldsNow, format.hourCycle)
  if (type === 'day') return Math.min(now.getDate(), maxValue)
  return direction === 1 ? minValue : maxValue
}

function step(type: EditableType, key: string, event: KeyboardEvent) {
  const fieldsNow = fields
  let next: Fields
  if (key === 'Home' || key === 'End') {
    next = stepToEnd(fieldsNow, type, key === 'Home' ? 'min' : 'max', format.hourCycle)
  } else {
    const direction = key === 'ArrowUp' || key === 'PageUp' ? 1 : -1
    const size = key.startsWith('Page') ? pageStepOf(type) : 1
    next = stepField(
      fieldsNow,
      type,
      direction * size,
      format.hourCycle,
      startOf(type, direction, fieldsNow),
    )
  }
  edit(next, null, 'step-key', event)
}

function edit(
  nextFields: Fields,
  nextBuffer: { type: EditableType; text: string } | null,
  reason: 'input-change' | 'step-key',
  event: Event,
) {
  if (nextBuffer) {
    fields = nextFields
    buffer = nextBuffer
    return
  }
  const next = valueOf(nextFields, format)
  if (next !== currentValue) {
    const details = makeChangeDetails(reason, event)
    onValueChange?.(next, details)
    if (!details.canceled) {
      currentValue = next
      lastProp = next
      value = next
    }
  }
  fields = nextFields
  buffer = null
  syncHidden()
}

function finish(event: Event) {
  if (!buffer) return
  buffer = null
  edit(clampDay(fields), null, 'input-change', event)
  syncValidity()
}

function insertText(startType: EditableType, el: HTMLInputElement, text: string, event: Event) {
  let target = el
  let current = startType

  for (const char of text) {
    const advanced = advancedTo === target
    advancedTo = null
    if (/\d/.test(char) && current !== 'dayPeriod') {
      const typed = typeDigit(fields, buffer, current, char, format.hourCycle)
      edit(typed.fields, typed.buffer, 'input-change', event)
      if (typed.done && advance()) advancedTo = target
      else if (typed.done) break
    } else if (/[\s/.,:\-–]/.test(char)) {
      if (advanced || (buffer?.type !== current && fields[current] === null)) continue
      finish(event)
      if (!advance()) break
    } else if (/\p{L}/u.test(char)) {
      const period = typePeriod(fields, char, format.locale)
      if (period && (current === 'dayPeriod' || format.hourCycle === 12)) {
        edit(period, null, 'input-change', event)
        if (current === 'dayPeriod' && !advance()) break
      }
    }
  }

  function advance(): boolean {
    const list = orderedInputs()
    const index = list.indexOf(target)
    const following = list[index + 1]
    if (!following) {
      finish(event)
      return false
    }
    following.focus({ preventScroll: true })
    target = following
    current = following.dataset.type as EditableType
    return true
  }
}

function remove(type: EditableType, el: HTMLInputElement, backward: boolean, event: Event) {
  const fieldsNow = fields
  const currentBuffer = buffer
  if (backward && currentBuffer?.type === type && currentBuffer.text.length > 1) {
    const text = currentBuffer.text.slice(0, -1)
    const typed = typeDigit(
      { ...fieldsNow, [type]: null },
      null,
      type,
      text,
      format.hourCycle,
    )
    edit(typed.fields, { type, text }, 'input-change', event)
    return
  }
  if (fieldsNow[type] !== null || currentBuffer?.type === type) {
    edit({ ...fieldsNow, [type]: null }, null, 'input-change', event)
    return
  }
  if (backward) moveFocus(el, -1)
}

function adopt(type: EditableType, input: HTMLInputElement, typed: string, event: Event) {
  const shown = segmentFor(type)?.text ?? ''
  if (typed === shown) return
  if (!editable()) {
    writeInput(input)
    return
  }
  const text = typed.normalize('NFKC')
  const digits = text.replace(/\D/g, '')
  if (type === 'dayPeriod' || digits === '') {
    const letter = text.replace(/[^\p{L}]/gu, '').slice(-1)
    if (letter) {
      insertText(type, input, letter, event)
    } else {
      edit({ ...fields, [type]: null }, null, 'input-change', event)
      writeInput(input)
    }
    return
  }
  const added =
    shown && text.startsWith(shown) ? digits.slice(shown.replace(/\D/g, '').length) : digits
  insertText(type, input, added || digits.slice(-1), event)
  writeInput(input)
}

function onInputKeyDown(event: KeyboardEvent, segment: SegmentData) {
  if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
  const type = segment.type as EditableType
  const input = event.currentTarget as HTMLInputElement
  const key = event.key

  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    event.preventDefault()
    moveFocus(input, key === 'ArrowRight' !== isRtl(input) ? 1 : -1)
  } else if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(key)) {
    event.preventDefault()
    if (editable()) step(type, key, event)
  } else if (key === 'Backspace' || key === 'Delete') {
    event.preventDefault()
    if (editable()) remove(type, input, key === 'Backspace', event)
  } else if (key === 'Enter') {
    finish(event)
  }
}

function onBeforeInput(event: InputEvent, segment: SegmentData) {
  if (event.isComposing && !event.cancelable) return
  if (event.inputType === 'insertLineBreak') {
    event.preventDefault()
    finish(event)
    return
  }
  event.preventDefault()
  if (!editable()) return
  const kind = event.inputType
  const input = event.currentTarget as HTMLInputElement
  const type = segment.type as EditableType
  if (kind.startsWith('insert') && kind !== 'insertFromPaste' && kind !== 'insertFromDrop' && event.data) {
    insertText(type, input, event.data, event)
    writeInput(input)
  } else if (kind.startsWith('delete')) {
    remove(type, input, kind.includes('Backward'), event)
    writeInput(input)
  }
}

function onInputEvent(event: Event, segment: SegmentData) {
  if ((event as InputEvent).isComposing) return
  adopt(
    segment.type as EditableType,
    event.currentTarget as HTMLInputElement,
    (event.currentTarget as HTMLInputElement).value,
    event,
  )
}

function onPaste(event: ClipboardEvent) {
  const text = event.clipboardData?.getData('text/plain')?.trim()
  event.preventDefault()
  if (!text || !editable()) return
  let next = normalizeValue(text, format)
  if (next === null && format.kind === 'date') next = parseDate(text, format.locale) ?? null
  if (next !== null) driveController(next, { reason: 'paste', event })
}

function onBlur(event: FocusEvent, segment: SegmentData) {
  advancedTo = null
  const input = event.currentTarget as HTMLInputElement
  delete input.dataset.pressed
  finish(event)
  const type = segment.type as EditableType
  const reel = reels.get(type)
  const valueNow = segmentFor(type)?.value ?? null
  if (!reel || reel.spec.step === 1 || valueNow === null || valueNow % reel.spec.step === 0)
    return
  driveController(
    compose(segments, mode, {
      minute: valueAt(reel.spec, indexOfValue(reel.spec, valueNow)),
    }),
  )
}

// Keys the reel takes over from the segment input. With a minute step, the arrow keys go from
// entry to entry (the segment input steps by one minute), and a typed minute between two entries
// is taken to the nearer one when the reel is left. The year reel ends where its wheel ends: Home
// and End go to its first and last year, and the arrows stop there.
function onKeyDownCapture(event: KeyboardEvent, segment: SegmentData) {
  keyAt = performance.now()
  if (event.key !== 'Shift' && event.target instanceof HTMLElement) {
    delete (event.target as HTMLElement).dataset.pressed
  }
  if (!editable() || segment.value === null) return
  const type = segment.type as EditableType
  const reel = reels.get(type)
  if (!reel) return
  const spec = reel.spec
  const at = indexOfValue(spec, segment.value)
  let to: number | null = null

  if (spec.type === 'year') {
    const by = { ArrowUp: 1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[event.key]
    if (event.key === 'Home') to = 0
    else if (event.key === 'End') to = spec.count - 1
    else if (by) to = Math.max(0, Math.min(spec.count - 1, at + by))
  } else if (spec.step > 1) {
    const by = { ArrowUp: 1, ArrowDown: -1, PageUp: 3, PageDown: -3 }[event.key]
    if (by) to = at + by
  }

  if (to === null) return
  event.preventDefault()
  event.stopPropagation()
  driveController(compose(reelSegments(), mode, { [spec.type]: valueAt(spec, to) }))
}

function onFocus(event: FocusEvent) {
  selectInput(event.currentTarget as HTMLInputElement)
}

// ── Form and validity ──

const nativeMessages = new Map<string, string>()
function valueMissingMessage(): string {
  if (typeof document === 'undefined') return 'Please fill out this field.'
  let message = nativeMessages.get('missing')
  if (message === undefined) {
    const input = Object.assign(document.createElement('input'), {
      type: 'text',
      required: true,
    })
    message = input.validationMessage || 'Please fill out this field.'
    nativeMessages.set('missing', message)
  }
  return message
}

function rangeMessage(problemKind: 'rangeUnderflow' | 'rangeOverflow'): string {
  const bound = problemKind === 'rangeUnderflow' ? (minBound ?? '') : (maxBound ?? '')
  return problemKind === 'rangeUnderflow'
    ? `Value must be ${bound} or later.`
    : `Value must be ${bound} or earlier.`
}

function syncValidity() {
  const first = orderedInputs()[0]
  if (!first) return
  let message = ''
  if (!effectiveDisabled && !readOnly) {
    if (required && currentValue === null && !partial) message = valueMissingMessage()
    else if (partial) message = format.kind === 'time' ? 'Enter a valid time.' : 'Enter a valid date.'
    else if (problem === 'unavailable') message = "This date isn't available."
    else if (problem) message = rangeMessage(problem)
  }
  first.setCustomValidity(message)
}

$effect(() => {
  syncValidity()
  return () => orderedInputs()[0]?.setCustomValidity('')
})

function resetToDefault() {
  if (keepsValueOnReset) return
  const reset =
    defaultValue !== undefined
      ? normalizeValue(defaultValue, format)
      : initialStartValue
  driveController(reset, { reason: 'reset' })
}

$effect(() => {
  const input = hiddenEl
  if (!input) return
  const formEl = form ? input.ownerDocument.getElementById(form) : input.form
  if (!(formEl instanceof HTMLFormElement)) return
  const onReset = (event: Event) => {
    if (event.target !== formEl) return
    setTimeout(() => {
      if (!event.defaultPrevented) resetToDefault()
    })
  }
  formEl.addEventListener('reset', onReset)
  return () => formEl.removeEventListener('reset', onReset)
})

// Fieldset disabled, as UI SDK reads it.
$effect(() => {
  const el = groupEl
  if (!el) return
  const check = () => {
    let node = el.parentElement
    let next = false
    while (node) {
      if (node instanceof HTMLFieldSetElement && node.disabled) {
        const legend = node.querySelector(':scope > legend')
        if (!legend || !legend.contains(el)) {
          next = true
          break
        }
      }
      node = node.parentElement
    }
    formDisabled = next
  }
  const observer = new MutationObserver(check)
  let node = el.parentElement
  while (node) {
    if (node instanceof HTMLFieldSetElement) {
      observer.observe(node, { attributes: true, attributeFilter: ['disabled'] })
    }
    node = node.parentElement
  }
  check()
  return () => observer.disconnect()
})

// ── Lifecycle ──

onMount(() => {
  pageLang = document.documentElement.lang || navigator.language || 'en-US'
  const langObserver = new MutationObserver(() => {
    pageLang = document.documentElement.lang || navigator.language || 'en-US'
  })
  langObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] })

  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  const readMotion = () => {
    reducedMotion = media.matches
  }
  readMotion()
  media.addEventListener('change', readMotion)

  return () => {
    langObserver.disconnect()
    media.removeEventListener('change', readMotion)
    stop()
  }
})

onDestroy(() => {
  stop()
  reels.clear()
})

const fade = (order: number) =>
  `opacity ${DATE_REEL.reveal.duration}s ${DATE_REEL.reveal.ease} ${order * DATE_REEL.stagger}s`

const itemStyle = `height:${DATE_REEL.row}px;margin-top:${-DATE_REEL.row / 2}px;line-height:${DATE_REEL.row}px;opacity:0`
const lensItemStyle = `${itemStyle};top:${DATE_REEL.row / 2}px`
const sizerStyle = `height:${DATE_REEL.row}px;line-height:${DATE_REEL.row}px;margin-top:${HEIGHT / 2 - DATE_REEL.row / 2}px`
</script>

<div
  bind:this={rootEl}
  data-reel-intro={introState === 'wait' ? '' : undefined}
  class="lg-date-reel {className}"
>
  <div
    {...rest}
    bind:this={groupEl}
    role="group"
    aria-label={ariaLabel}
    aria-labelledby={ariaLabelledBy}
    data-slot={mode === 'time' ? 'time-input' : 'date-input'}
    data-disabled={effectiveDisabled ? '' : undefined}
    data-readonly={readOnly ? '' : undefined}
    data-required={required ? '' : undefined}
    data-invalid={invalid ? '' : undefined}
    data-empty={empty ? '' : undefined}
    class="lg-date-reel-group"
    onmousedown={onGroupMouseDown}
    onclick={onGroupClick}
  >
    <!-- The band: one flat fill across every reel, behind the entry each one holds. -->
    <div
      aria-hidden="true"
      class="lg-date-reel-band"
      style:top="{HEIGHT / 2 - DATE_REEL.row / 2}px"
      style:height="{DATE_REEL.row}px"
    ></div>

    {#each editableSegments as segment, order (segment.key)}
      {@const spec = specOf(segment, activeLocale, minuteStep, years)}
      {@const labels = Array.from(
        { length: Math.min(spec.count, 400) },
        (_, i) => spec.label(spec.min + i * spec.step),
      )}
      <div
        role="presentation"
        data-reel={segment.type}
        class="lg-date-reel-col"
        style:height="{HEIGHT}px"
        style:--reel-i={order}
        use:reelColumn={{
          type: segment.type as SegmentType,
          segment,
          spec,
          locale: activeLocale,
          disabled: effectiveDisabled,
          readOnly,
        }}
        onpointerdown={(event) => onPointerDown(event, segment.type as SegmentType)}
        onpointermove={(event) => onPointerMove(event, segment.type as SegmentType)}
        onpointerup={(event) => onPointerUp(event, segment.type as SegmentType)}
        onpointercancel={(event) => onPointerUp(event, segment.type as SegmentType)}
        onkeydowncapture={(event) => onKeyDownCapture(event, segment)}
      >
        <!-- As wide as its widest entry. -->
        <span aria-hidden="true" class="lg-date-reel-sizer" style={sizerStyle}>
          {#each labels as label, i (i)}
            <span class="lg-date-reel-sizer-item">{label}</span>
          {/each}
        </span>

        <!-- The drum: every row, faint, under the band. -->
        <span
          aria-hidden="true"
          data-reel-drum=""
          class="lg-date-reel-drum"
          style:transition={fade(introState === 'play' ? order : 0)}
        >
          {#each Array.from({ length: NODES }) as _, i (i)}
            <span
              data-reel-item=""
              class="lg-date-reel-item"
              style={itemStyle}
            ></span>
          {/each}
        </span>

        <!-- What the band holds, sharp, over it. -->
        <span
          aria-hidden="true"
          data-reel-drum=""
          data-reel-window=""
          class="lg-date-reel-window"
          style:top="{HEIGHT / 2 - DATE_REEL.row / 2}px"
          style:height="{DATE_REEL.row}px"
          style:transition={fade(introState === 'play' ? order : 0)}
        >
          {#each Array.from({ length: NODES }) as _, i (i)}
            <span
              data-reel-item=""
              class="lg-date-reel-item"
              style={lensItemStyle}
            ></span>
          {/each}
        </span>

        <!-- UI SDK's segment, rebuilt here: the spinbutton the keyboard, the form and assistive
             technology use, over the whole reel, its text out of sight. -->
        <input
          use:bindSegment={segment.type as SegmentType}
          type="text"
          role="spinbutton"
          inputmode="none"
          aria-label={segment.label}
          aria-valuenow={segment.value === null ? undefined : segment.value}
          aria-valuemin={segment.min}
          aria-valuemax={segment.max}
          aria-valuetext={segment.empty ? 'Empty' : segment.text}
          aria-invalid={invalid ? 'true' : undefined}
          placeholder={segment.type === 'year' ? '––––' : '––'}
          size={segment.type === 'year' ? 4 : 2}
          autocomplete="off"
          autocorrect="off"
          autocapitalize="off"
          spellcheck="false"
          required={required || undefined}
          form={form}
          disabled={effectiveDisabled || undefined}
          readonly={readOnly || undefined}
          data-type={segment.type}
          data-slot={mode === 'time' ? 'time-input-segment' : 'date-input-segment'}
          data-empty={segment.empty ? '' : undefined}
          data-invalid={invalid ? '' : undefined}
          data-disabled={effectiveDisabled ? '' : undefined}
          data-readonly={readOnly ? '' : undefined}
          data-required={required ? '' : undefined}
          class="lg-date-reel-segment"
          value={segment.text}
          onfocus={onFocus}
          onblur={(event) => onBlur(event, segment)}
          onkeydown={(event) => onInputKeyDown(event, segment)}
          onbeforeinput={(event) => onBeforeInput(event, segment)}
          oninput={(event) => onInputEvent(event, segment)}
          oncompositionend={(event) => onInputEvent(event, segment)}
          onpaste={onPaste}
        />
      </div>
    {/each}

    <!-- The text between segments (slashes, a colon) is UI SDK's and stays out of sight:
         the reels stand side by side. -->
    {#each literalSegments as literal (literal.key)}
      <span
        aria-hidden="true"
        data-type="literal"
        data-slot={mode === 'time' ? 'time-input-segment' : 'date-input-segment'}
        class="lg-date-reel-literal"
        >{literal.text}</span
      >
    {/each}

    <input
      bind:this={hiddenEl}
      type="hidden"
      name={name}
      value={currentValue ?? ''}
      form={form}
      disabled={effectiveDisabled || undefined}
      data-slot={mode === 'time' ? 'time-input-hidden-input' : 'date-input-hidden-input'}
    />
  </div>
</div>

<style>
  .lg-date-reel {
    position: relative;
    display: inline-flex;
    user-select: none;
    -webkit-user-select: none;
  }

  .lg-date-reel-group {
    position: relative;
    isolation: isolate;
    display: flex;
    box-sizing: border-box;
  }

  .lg-date-reel-band {
    pointer-events: none;
    position: absolute;
    left: 0;
    right: 0;
    z-index: 1;
    border-radius: 12px;
    background-color: rgb(0 0 0 / 0.05);
  }

  @media (prefers-color-scheme: dark) {
    :global(:root:not([data-theme='light'])) .lg-date-reel-band {
      background-color: rgb(255 255 255 / 0.1);
    }
  }

  :global(.dark) .lg-date-reel-band,
  :global([data-theme='dark']) .lg-date-reel-band {
    background-color: rgb(255 255 255 / 0.1);
  }

  .lg-date-reel-col {
    position: relative;
    box-sizing: border-box;
    padding-inline: 0.5rem;
    cursor: grab;
    touch-action: none;
    font-size: 1.125rem;
    line-height: 1.75rem;
    font-variant-numeric: tabular-nums;
  }

  .lg-date-reel-group[data-dragging] .lg-date-reel-col {
    cursor: grabbing;
  }

  .lg-date-reel-group[data-disabled] .lg-date-reel-col {
    cursor: default;
    opacity: 0.5;
  }

  .lg-date-reel-sizer {
    visibility: hidden;
    display: grid;
    font-weight: 500;
  }

  .lg-date-reel-sizer-item {
    grid-column-start: 1;
    grid-row-start: 1;
    white-space: nowrap;
  }

  .lg-date-reel-drum {
    pointer-events: none;
    position: absolute;
    left: 0.5rem;
    right: 0.5rem;
    top: 0;
    bottom: 0;
    z-index: 0;
    color: #737373;
  }

  @media (prefers-color-scheme: dark) {
    :global(:root:not([data-theme='light'])) .lg-date-reel-drum {
      color: #a3a3a3;
    }
  }

  :global(.dark) .lg-date-reel-drum,
  :global([data-theme='dark']) .lg-date-reel-drum {
    color: #a3a3a3;
  }

  .lg-date-reel-window {
    pointer-events: none;
    position: absolute;
    left: 0.5rem;
    right: 0.5rem;
    z-index: 2;
    overflow: hidden;
    font-weight: 500;
    color: #171717;
  }

  @media (prefers-color-scheme: dark) {
    :global(:root:not([data-theme='light'])) .lg-date-reel-window {
      color: #ffffff;
    }
  }

  :global(.dark) .lg-date-reel-window,
  :global([data-theme='dark']) .lg-date-reel-window {
    color: #ffffff;
  }

  .lg-date-reel-group[data-invalid] .lg-date-reel-window {
    color: #ff3b30;
  }

  @media (prefers-color-scheme: dark) {
    :global(:root:not([data-theme='light'])) .lg-date-reel-group[data-invalid] .lg-date-reel-window {
      color: #ff453a;
    }
  }

  :global(.dark) .lg-date-reel-group[data-invalid] .lg-date-reel-window,
  :global([data-theme='dark']) .lg-date-reel-group[data-invalid] .lg-date-reel-window {
    color: #ff453a;
  }

  .lg-date-reel[data-reel-intro] .lg-date-reel-drum,
  .lg-date-reel[data-reel-intro] .lg-date-reel-window {
    opacity: 0;
  }

  .lg-date-reel-item {
    position: absolute;
    left: 0;
    right: 0;
    top: 50%;
    text-align: center;
    white-space: nowrap;
    will-change: transform;
    opacity: 0;
  }

  .lg-date-reel-segment {
    position: absolute;
    inset: 0;
    z-index: 3;
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 12px;
    background: transparent;
    color: transparent;
    caret-color: transparent;
    font: inherit;
    cursor: inherit;
    appearance: none;
    outline: none !important;
  }

  .lg-date-reel-segment::selection {
    background: transparent;
    color: transparent;
  }

  .lg-date-reel-segment::placeholder {
    color: transparent;
  }

  .lg-date-reel-segment[data-pressed] {
    opacity: 0;
  }

  .lg-date-reel-segment:focus-visible:not([data-pressed]) {
    box-shadow: 0 0 0 2px #3291ff;
  }

  .lg-date-reel-literal {
    display: none;
  }
</style>
