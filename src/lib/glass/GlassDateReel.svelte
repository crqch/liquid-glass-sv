<script module lang="ts">
import type { GlassMaterial, GlassOptics } from './GlassLayer.svelte'

export type GlassDateReelSize = 'sm' | 'md' | 'lg'

export type GlassDateReelProps = {
  value?: Date
  onValueChange?: (date: Date) => void
  minDate?: Date
  maxDate?: Date
  locale?: string
  disabled?: boolean
  material?: GlassMaterial
  tint?: number
  size?: GlassDateReelSize
  intro?: boolean
  optics?: GlassOptics
  'aria-label'?: string
  'aria-labelledby'?: string
  class?: string
  style?: string
  [key: string]: unknown
}

export const DATE_REEL = {
  row: 36,
  angle: (20 * Math.PI) / 180,
  radius: 3.36,
  depth: 4,
  fade: 1.5,
  drag: 42,
  friction: 3,
  spring: { omega: 17.5, zeta: 1.04 },
  set: { omega: 12.75, zeta: 1.04 },
  stretch: { limit: 3, resistance: 0.5 },
  wheel: 60,
  wheelSpring: { omega: 52.5, zeta: 1.18 },
  stagger: 0.07,
  intro: 6,
  reveal: { duration: 0.36, ease: 'cubic-bezier(.22,1,.36,1)', turn: 0.12 },
}
</script>

<script lang="ts">
// GlassDateReel — 3-column (Month, Day, Year) iOS-style drum picker with a WebGL2 liquid glass magnifier lens.
// Svelte port of bilalgursen/liquid-glass (MIT).

import { onMount } from 'svelte'
import GlassLayer from './GlassLayer.svelte'
import { rubberBand, stepSpring, type Spring } from './engine'

type ColType = 'month' | 'day' | 'year'

type Spec = {
  type: ColType
  min: number
  count: number
  cyclic: boolean
  label: (value: number) => string
}

type ReelState = {
  spec: Spec
  pos: number
  target: number
  value: number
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

const SIDE = 5
const NODES = SIDE * 2 + 1

const SIZE_ROW: Record<GlassDateReelSize, number> = {
  sm: 30,
  md: 36,
  lg: 42,
}

const LENS_OPTICS: GlassOptics = {
  bendMode: 'bezel',
  bendDepth: 0.45,
  refraction: 1.2,
  dispersion: 0.35,
  zoom: 1.08,
  rimShine: 0.6,
  saturation: 1.25,
  borderColor: '#000000',
  borderAlpha: 0.08,
  borderWidth: 0.5,
  light: 0.3,
  cursorLight: true,
  shadow: 0.25,
  dark: {
    tintColor: '#ffffff',
    borderColor: '#ffffff',
    borderAlpha: 0.18,
  },
}

const mod = (a: number, n: number) => ((a % n) + n) % n
const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate()

let {
  value = $bindable<Date>(new Date()),
  onValueChange,
  minDate,
  maxDate,
  locale,
  disabled = false,
  material = 'clear',
  tint,
  size = 'md',
  intro = true,
  optics,
  'aria-label': ariaLabel = 'Date picker',
  'aria-labelledby': ariaLabelledBy,
  class: className = '',
  style = '',
  ...rest
}: GlassDateReelProps = $props()

const rowPx = $derived(SIZE_ROW[size])
const drumHeight = $derived(2 * DATE_REEL.radius * rowPx)
const dragPx = $derived((DATE_REEL.drag * rowPx) / DATE_REEL.row)

const mergedOptics = $derived<GlassOptics>(
  optics
    ? {
        ...LENS_OPTICS,
        ...optics,
        dark: { ...LENS_OPTICS.dark, ...optics.dark },
      }
    : LENS_OPTICS,
)

let rootEl = $state<HTMLDivElement | null>(null)
let pageLang = $state<string>('en-US')
let introState = $state<'wait' | 'play' | 'done'>('done')
let anyMoving = $state(false)
let draggingCol = $state<ColType | null>(null)

$effect(() => {
  introState = intro ? 'wait' : 'done'
})

const resolvedLocale = $derived(locale ?? pageLang)

const safeValue = $derived(
  value instanceof Date && !Number.isNaN(value.getTime()) ? value : new Date(),
)

const thisYear = new Date().getFullYear()
const minYear = $derived(minDate ? minDate.getFullYear() : thisYear - 100)
const maxYear = $derived(Math.max(minYear, maxDate ? maxDate.getFullYear() : thisYear + 20))

const currentYear = $derived(Math.max(minYear, Math.min(maxYear, safeValue.getFullYear())))
const currentMonth = $derived(safeValue.getMonth() + 1)
const currentDay = $derived(Math.min(safeValue.getDate(), daysInMonth(currentYear, currentMonth)))

const columnOrder = $derived.by<ColType[]>(() => {
  try {
    const parts = new Intl.DateTimeFormat(resolvedLocale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).formatToParts(new Date(2001, 0, 15))
    const found: ColType[] = []
    for (const p of parts) {
      if ((p.type === 'month' || p.type === 'day' || p.type === 'year') && !found.includes(p.type)) {
        found.push(p.type)
      }
    }
    if (found.length === 3) return found
  } catch {
    // Fallback to default order if locale is invalid.
  }
  return ['month', 'day', 'year']
})

const monthNames = $derived.by(() => {
  const fmt = new Intl.DateTimeFormat(resolvedLocale, { month: 'short', timeZone: 'UTC' })
  return Array.from({ length: 12 }, (_, m) => fmt.format(Date.UTC(2001, m, 1)))
})

const specs = $derived<Record<ColType, Spec>>({
  month: {
    type: 'month',
    min: 1,
    count: 12,
    cyclic: true,
    label: (v) => monthNames[v - 1] ?? String(v),
  },
  day: {
    type: 'day',
    min: 1,
    count: daysInMonth(currentYear, currentMonth),
    cyclic: true,
    label: (v) => String(v),
  },
  year: {
    type: 'year',
    min: minYear,
    count: maxYear - minYear + 1,
    cyclic: false,
    label: (v) => String(v),
  },
})

const colLabels: Record<ColType, string> = {
  month: 'Month',
  day: 'Day',
  year: 'Year',
}

function indexOf(spec: Spec, val: number): number {
  return Math.round(val - spec.min)
}

function valueAt(spec: Spec, i: number): number {
  return spec.min + (spec.cyclic ? mod(i, spec.count) : Math.max(0, Math.min(spec.count - 1, i)))
}

function clampDateToBounds(d: Date): Date {
  if (minDate && d.getTime() < minDate.getTime()) return new Date(minDate.getTime())
  if (maxDate && d.getTime() > maxDate.getTime()) return new Date(maxDate.getTime())
  return d
}

function commitColumn(type: ColType, val: number) {
  let nextYear = currentYear
  let nextMonth = currentMonth
  let nextDay = currentDay

  if (type === 'year') nextYear = val
  else if (type === 'month') nextMonth = val
  else if (type === 'day') nextDay = val

  nextDay = Math.min(nextDay, daysInMonth(nextYear, nextMonth))
  const next = clampDateToBounds(
    new Date(
      nextYear,
      nextMonth - 1,
      nextDay,
      safeValue.getHours(),
      safeValue.getMinutes(),
      safeValue.getSeconds(),
      safeValue.getMilliseconds(),
    ),
  )

  if (next.getTime() !== safeValue.getTime()) {
    value = next
    onValueChange?.(next)
  }
}

// ── Imperative reel engine ──

const reelMap = new Map<ColType, ReelState>()
let rafId = 0
let lastTime = 0
let reducedMotion = false

function wakeEngine() {
  if (rafId || typeof window === 'undefined') return
  anyMoving = true
  lastTime = performance.now()
  rafId = requestAnimationFrame(stepFrame)
}

function stopEngine() {
  if (rafId) {
    cancelAnimationFrame(rafId)
    rafId = 0
  }
  anyMoving = false
}

function landIndex(reel: ReelState, at: number): number {
  const i = Math.round(at)
  return reel.spec.cyclic ? i : Math.max(0, Math.min(reel.spec.count - 1, i))
}

function settleReel(
  reel: ReelState,
  target: number,
  opts: { commit?: boolean; wait?: number; pace?: { omega: number; zeta: number } } = {},
) {
  reel.target = target
  reel.pace = opts.pace ?? DATE_REEL.spring
  reel.commit = opts.commit ?? false
  reel.wait = reducedMotion ? 0 : (opts.wait ?? 0)
  reel.motion = 'spring'
  reel.spring.x = reel.pos
  wakeEngine()
}

function restReel(reel: ReelState): false {
  const { spec } = reel
  reel.motion = 'rest'
  reel.spring.v = 0
  if (spec.cyclic) {
    const wrapped = mod(reel.target, spec.count)
    reel.pos += wrapped - reel.target
    reel.target = wrapped
  }
  reel.spring.x = reel.pos
  if (reel.commit) {
    reel.commit = false
    const val = valueAt(spec, reel.target)
    if (val !== reel.value) {
      reel.value = val
      commitColumn(spec.type, val)
    }
  }
  return false
}

function stepReel(reel: ReelState, dt: number): boolean {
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

function drawReel(reel: ReelState) {
  const { angle, radius, depth, fade } = DATE_REEL
  const R = radius * rowPx
  const D = depth * R
  const base = Math.round(reel.pos)
  for (let k = -SIDE; k <= SIDE; k++) {
    const i = base + k
    const slot = mod(i, NODES)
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
    for (const [nodes, isLens] of [
      [reel.drum, false],
      [reel.lens, true],
    ] as const) {
      const node = nodes[slot]
      if (!node) continue
      const cacheIdx = slot + (isLens ? NODES : 0)
      if (reel.shown[cacheIdx] !== text) {
        node.textContent = text
        reel.shown[cacheIdx] = text
      }
      node.style.transform = transform
      node.style.opacity = isLens ? (visible ? '1' : '0') : opacity
    }
  }
}

function stepFrame(now: number) {
  rafId = 0
  const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000))
  lastTime = now
  let moving = false
  for (const reel of reelMap.values()) {
    if (stepReel(reel, dt)) moving = true
    drawReel(reel)
  }
  if (moving) {
    wakeEngine()
  } else {
    anyMoving = false
    if (rootEl) {
      rootEl.querySelector('[data-glass-host]')?.dispatchEvent(new Event('glass-measure'))
    }
  }
}

function fadeTransition(order: number): string {
  return `opacity ${DATE_REEL.reveal.duration}s ${DATE_REEL.reveal.ease} ${order * DATE_REEL.stagger}s`
}

// ── Column DOM action ──

function mountColumn(node: HTMLElement, col: ColType) {
  const drumSpan = node.querySelector<HTMLElement>('[data-reel-drum="back"]')
  const lensSpan = node.querySelector<HTMLElement>('[data-reel-window="front"]')

  const getInitialValue = (t: ColType) =>
    t === 'year' ? currentYear : t === 'month' ? currentMonth : currentDay

  const spec = specs[col]
  const val = getInitialValue(col)
  const raw = indexOf(spec, val)
  const at = spec.cyclic ? raw : Math.max(0, Math.min(spec.count - 1, raw))

  const reel: ReelState = {
    spec,
    pos: at,
    target: at,
    value: val,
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
    drum: Array.from(drumSpan?.children ?? []) as HTMLElement[],
    lens: Array.from(lensSpan?.children ?? []) as HTMLElement[],
    shown: [],
  }
  reelMap.set(col, reel)
  drawReel(reel)

  const onWheel = (e: WheelEvent) => {
    if (disabled) return
    e.preventDefault()
    const dy =
      e.deltaMode === 1
        ? e.deltaY * 16
        : e.deltaMode === 2
          ? e.deltaY * node.clientHeight
          : e.deltaY
    if (reel.motion !== 'wheel') {
      reel.wheelTarget = reel.motion === 'rest' ? reel.target : reel.pos
      reel.spring.x = reel.pos
    }
    reel.motion = 'wheel'
    reel.commit = true
    reel.wait = 0
    reel.wheelIdle = 0
    reel.wheelTarget += dy / DATE_REEL.wheel
    if (!reel.spec.cyclic) {
      reel.wheelTarget = Math.max(0, Math.min(reel.spec.count - 1, reel.wheelTarget))
    }
    wakeEngine()
  }

  node.addEventListener('wheel', onWheel, { passive: false })

  return {
    destroy() {
      node.removeEventListener('wheel', onWheel)
      reelMap.delete(col)
    },
  }
}

// Sync spec changes (e.g. daysInMonth or locale) and external value changes
$effect(() => {
  const vals: Record<ColType, number> = {
    month: currentMonth,
    day: currentDay,
    year: currentYear,
  }
  let order = 0
  for (const col of columnOrder) {
    const reel = reelMap.get(col)
    if (!reel) continue
    const nextSpec = specs[col]
    const v = vals[col]
    if (reel.spec !== nextSpec) {
      const resting = reel.motion === 'rest'
      reel.spec = nextSpec
      reel.shown = []
      if (resting) {
        const idx = nextSpec.cyclic
          ? indexOf(nextSpec, v)
          : Math.max(0, Math.min(nextSpec.count - 1, indexOf(nextSpec, v)))
        reel.pos = reel.target = reel.spring.x = idx
      }
      drawReel(reel)
    }

    const want = nextSpec.cyclic
      ? indexOf(nextSpec, v)
      : Math.max(0, Math.min(nextSpec.count - 1, indexOf(nextSpec, v)))
    const current = nextSpec.cyclic ? mod(reel.target, nextSpec.count) : reel.target
    reel.value = v
    if (want !== current && reel.motion !== 'drag') {
      let to = want
      if (nextSpec.cyclic) {
        const n = nextSpec.count
        let d = mod(want - current, n)
        if (d > n / 2) d -= n
        to = reel.target + d
      }
      settleReel(reel, to, { wait: order * DATE_REEL.stagger, pace: DATE_REEL.set })
      order++
    }
  }
})

// Pointer handlers
function onPointerDown(e: PointerEvent, col: ColType) {
  const reel = reelMap.get(col)
  if (!reel || disabled || e.button !== 0) return
  e.preventDefault()
  const target = e.currentTarget as HTMLElement
  target.focus({ preventScroll: true })
  target.setPointerCapture(e.pointerId)
  reel.motion = 'drag'
  reel.wait = 0
  reel.drag = {
    y0: e.clientY,
    pos0: reel.pos,
    samples: [{ t: performance.now(), y: e.clientY }],
    moved: 0,
    pointer: e.pointerId,
  }
  draggingCol = col
  anyMoving = true
}

function onPointerMove(e: PointerEvent, col: ColType) {
  const reel = reelMap.get(col)
  const drag = reel?.drag
  if (!reel || !drag || drag.pointer !== e.pointerId) return
  drag.moved = Math.max(drag.moved, Math.abs(e.clientY - drag.y0))
  drag.samples.push({ t: performance.now(), y: e.clientY })
  if (drag.samples.length > 8) drag.samples.shift()

  const raw = drag.pos0 - (e.clientY - drag.y0) / dragPx
  const { limit, resistance } = DATE_REEL.stretch
  const last = reel.spec.count - 1
  reel.pos = reel.spec.cyclic
    ? raw
    : raw < 0
      ? -rubberBand(-raw, limit, resistance)
      : raw > last
        ? last + rubberBand(raw - last, limit, resistance)
        : raw
  drawReel(reel)
}

function onPointerUp(e: PointerEvent, col: ColType) {
  const reel = reelMap.get(col)
  const drag = reel?.drag
  if (!reel || !drag || drag.pointer !== e.pointerId) return
  reel.drag = null
  if (draggingCol === col) draggingCol = null

  const { spec } = reel
  const targetEl = e.currentTarget as HTMLElement

  if (drag.moved < 4 && e.type === 'pointerup') {
    const box = targetEl.getBoundingClientRect()
    const R = DATE_REEL.radius * rowPx
    const y = Math.max(-1, Math.min(1, (e.clientY - (box.top + box.height / 2)) / R))
    const rows = Math.asin(y) / DATE_REEL.angle
    settleReel(reel, landIndex(reel, reel.pos + rows), { commit: true })
    return
  }

  const now = performance.now()
  const recent = drag.samples.filter((s) => now - s.t < 60)
  const first = recent[0]
  const end = recent[recent.length - 1]
  const span = first && end ? (end.t - first.t) / 1000 : 0
  const v = span > 0.004 ? -((end.y - first.y) / dragPx) / span : 0
  reel.spring.v = v

  const past = !spec.cyclic && (reel.pos < 0 || reel.pos > spec.count - 1)
  if (!past && Math.abs(v) > 0.5) {
    const target = landIndex(reel, reel.pos + v / DATE_REEL.friction)
    const rate = v / (target - reel.pos)
    if (rate > 1 && rate < 8) {
      reel.target = target
      reel.rate = rate
      reel.motion = 'glide'
      reel.commit = true
      reel.wait = 0
      wakeEngine()
      return
    }
    settleReel(reel, target, { commit: true })
    reel.spring.v = v
    return
  }
  settleReel(reel, landIndex(reel, reel.pos), { commit: true })
}

function onKeyDown(e: KeyboardEvent, col: ColType) {
  if (disabled) return
  const reel = reelMap.get(col)
  if (!reel) return
  const { spec } = reel
  const at = indexOf(spec, reel.value)
  let to: number | null = null

  if (e.key === 'ArrowUp') to = at + 1
  else if (e.key === 'ArrowDown') to = at - 1
  else if (e.key === 'PageUp') to = at + (col === 'year' ? 5 : 3)
  else if (e.key === 'PageDown') to = at - (col === 'year' ? 5 : 3)
  else if (e.key === 'Home') to = 0
  else if (e.key === 'End') to = spec.count - 1

  if (to === null) return
  e.preventDefault()

  const clamped = spec.cyclic ? to : Math.max(0, Math.min(spec.count - 1, to))
  settleReel(reel, clamped, { commit: true, pace: DATE_REEL.spring })
}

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

  let io: IntersectionObserver | null = null
  if (introState === 'wait' && rootEl) {
    io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        io?.disconnect()
        let order = 0
        for (const col of columnOrder) {
          const reel = reelMap.get(col)
          if (!reel) continue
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
        wakeEngine()
      },
      { threshold: 0.5 },
    )
    io.observe(rootEl)
  }

  return () => {
    langObserver.disconnect()
    media.removeEventListener('change', readMotion)
    io?.disconnect()
    stopEngine()
  }
})
</script>

<div
  bind:this={rootEl}
  role="group"
  aria-label={ariaLabel}
  aria-labelledby={ariaLabelledBy}
  aria-disabled={disabled || undefined}
  data-reel-intro={introState === 'wait' ? '' : undefined}
  data-disabled={disabled ? '' : undefined}
  class="lg-date-reel lg-date-reel--{size} {className}"
  style:--reel-row="{rowPx}px"
  style:--reel-height="{drumHeight}px"
  {style}
  {...rest}
>
  <!-- WebGL2 liquid glass magnifier lens spanning the selected row -->
  <div
    aria-hidden="true"
    data-glass-host=""
    data-material={material}
    class="lg-date-reel-band"
    style:top="{drumHeight / 2 - rowPx / 2}px"
    style:height="{rowPx}px"
  >
    <GlassLayer
      {material}
      {tint}
      blur={0}
      swell={false}
      live={anyMoving}
      optics={mergedOptics}
    />
  </div>

  {#each columnOrder as col, order (col)}
    {@const spec = specs[col]}
    {@const colVal = col === 'year' ? currentYear : col === 'month' ? currentMonth : currentDay}
    {@const labels = Array.from({ length: Math.min(spec.count, 400) }, (_, i) => spec.label(spec.min + i))}
    <div
      role="spinbutton"
      tabindex={disabled ? -1 : 0}
      aria-label={colLabels[col]}
      aria-valuemin={spec.min}
      aria-valuemax={spec.min + spec.count - 1}
      aria-valuenow={colVal}
      aria-valuetext={spec.label(colVal)}
      aria-disabled={disabled || undefined}
      data-reel={col}
      data-dragging={draggingCol === col ? '' : undefined}
      class="lg-date-reel-col"
      style:height="{drumHeight}px"
      use:mountColumn={col}
      onpointerdown={(e) => onPointerDown(e, col)}
      onpointermove={(e) => onPointerMove(e, col)}
      onpointerup={(e) => onPointerUp(e, col)}
      onpointercancel={(e) => onPointerUp(e, col)}
      onkeydown={(e) => onKeyDown(e, col)}
    >
      <!-- Width sizer: as wide as its widest entry -->
      <span
        aria-hidden="true"
        class="lg-date-reel-sizer"
        style:height="{rowPx}px"
        style:line-height="{rowPx}px"
        style:margin-top="{drumHeight / 2 - rowPx / 2}px"
      >
        {#each labels as l, i (i)}
          <span class="lg-date-reel-sizer-item">{l}</span>
        {/each}
      </span>

      <!-- The drum: all rows, faint, behind the glass band -->
      <span
        aria-hidden="true"
        data-reel-drum="back"
        class="lg-date-reel-drum"
        style:transition={fadeTransition(introState === 'play' ? order : 0)}
      >
        {#each Array.from({ length: NODES }) as _, i (i)}
          <span
            data-reel-item=""
            class="lg-date-reel-item"
            style:height="{rowPx}px"
            style:margin-top="{-rowPx / 2}px"
            style:line-height="{rowPx}px"
          ></span>
        {/each}
      </span>

      <!-- Selected row window: crisp text over the glass band -->
      <span
        aria-hidden="true"
        data-reel-window="front"
        class="lg-date-reel-window"
        style:top="{drumHeight / 2 - rowPx / 2}px"
        style:height="{rowPx}px"
        style:transition={fadeTransition(introState === 'play' ? order : 0)}
      >
        {#each Array.from({ length: NODES }) as _, i (i)}
          <span
            data-reel-item=""
            class="lg-date-reel-item"
            style:top="{rowPx / 2}px"
            style:height="{rowPx}px"
            style:margin-top="{-rowPx / 2}px"
            style:line-height="{rowPx}px"
          ></span>
        {/each}
      </span>
    </div>
  {/each}
</div>

<style>
  .lg-date-reel {
    position: relative;
    isolation: isolate;
    display: inline-flex;
    align-items: center;
    user-select: none;
    -webkit-user-select: none;
    font-variant-numeric: tabular-nums;
  }

  .lg-date-reel--sm {
    font-size: 0.9375rem;
  }

  .lg-date-reel--md {
    font-size: 1.125rem;
  }

  .lg-date-reel--lg {
    font-size: 1.25rem;
  }

  .lg-date-reel[data-disabled] {
    opacity: 0.5;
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
    padding-inline: 0.625rem;
    cursor: grab;
    touch-action: none;
    border-radius: 12px;
    outline: none;
    -webkit-tap-highlight-color: transparent;
  }

  .lg-date-reel-col[data-dragging] {
    cursor: grabbing;
  }

  .lg-date-reel[data-disabled] .lg-date-reel-col {
    cursor: default;
  }

  .lg-date-reel-col:focus-visible {
    box-shadow: inset 0 0 0 2px #3291ff;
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
    inset-inline: 0.625rem;
    inset-block: 0;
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
    inset-inline: 0.625rem;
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
</style>
