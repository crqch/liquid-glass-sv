<script lang="ts">
import { untrack } from 'svelte'
import { drawTrack, scaleOptics } from './glass/draw'
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring, type Spring } from './glass/physics'
import type { GlassViewHandle } from './glass/runtime'
import { bindGlassCanvas, type Theme } from './shared'

export type GlassSwitchSize = 'sm' | 'md' | 'lg'
export type GlassSwitchLabelSide = 'left' | 'right'

export type GlassSwitchProps = {
  checked?: boolean
  onCheckedChange?: (checked: boolean) => void
  label?: string
  description?: string
  theme?: Theme
  /** Colour of the track while on: a hex, rgb() or named colour, not a CSS variable. Defaults to the kit's blue. */
  color?: string
  size?: GlassSwitchSize
  labelSide?: GlassSwitchLabelSide
  disabled?: boolean
  /** Submits with the form around it under this name while on. */
  name?: string
  /** Pressed lens size relative to the resting knob. */
  lensScale?: number
  refraction?: number
  knobBounce?: number
  id?: string
  class?: string
}

// Design units: a 60-unit-tall track with a 51-unit frosted knob (iOS proportions).
const TRACK = { w: 137, h: 60 }
const KNOB = { w: 81, h: 51 }
const PAD = (TRACK.h - KNOB.h) / 2
const MARGIN = { x: 60, top: 50, bottom: 130 }
const heights: Record<GlassSwitchSize, number> = { sm: 22, md: 28, lg: 36 }
/** A flick: let go while the knob still moves at least `speed` px per ms (over the last `window` ms), and it goes the way it was flicked. */
const FLICK = { speed: 0.11, window: 80 }

let {
  checked = $bindable(false),
  onCheckedChange,
  label = 'Notifications',
  description,
  theme,
  color,
  size = 'md',
  labelSide = 'right',
  disabled = false,
  name,
  lensScale = 1.55,
  refraction = 26,
  knobBounce = 0.3,
  id,
  class: className = '',
}: GlassSwitchProps = $props()

const uid = $props.id()
const controlId = $derived(id ?? `lg-switch-${uid}`)
const labelId = $derived(`${controlId}-label`)

const unit = $derived(heights[size] / TRACK.h)
const w = $derived(TRACK.w * unit)
const h = $derived(TRACK.h * unit)
const travel = TRACK.w - KNOB.w - PAD * 2
const canvasWidth = $derived((TRACK.w + MARGIN.x * 2) * unit)
const canvasHeight = $derived((TRACK.h + MARGIN.top + MARGIN.bottom) * unit)

const sim = {
  pos: { x: untrack(() => (checked ? 1 : 0)), v: 0 } as Spring,
  press: { x: 0, v: 0 } as Spring,
  pressed: false,
  dragPos: null as number | null,
}

// One pointer at a time (a second finger changes nothing), and where it has been lately: a flick toggles whatever the knob's place.
let drag: { id: number; startX: number; startPos: number; moved: boolean; trail: { x: number; t: number }[] } | null = null
let pointerToggled = false

let canvasEl = $state<HTMLCanvasElement | undefined>()
let glassHandle: GlassViewHandle | null = null

$effect(() => {
  const canvas = canvasEl
  if (!canvas) return
  return bindGlassCanvas(
    canvas,
    () => ({
      width: canvasWidth,
      height: canvasHeight,
      unit,
      cursorLight: true,
      step(dt, reduced) {
        const target = sim.dragPos ?? (checked ? 1 : 0)
        if (reduced) {
          sim.pos = { x: target, v: 0 }
          sim.press = { x: sim.pressed ? 1 : 0, v: 0 }
          return false
        }
        // The knob swells into the clear lens while it crosses the track, then settles.
        const travelling = sim.dragPos === null && Math.abs(sim.pos.x - target) > 0.08
        const a = sim.dragPos !== null ? stepSpring(sim.pos, target, 40, 1, dt) : stepSpring(sim.pos, target, 15, 1 - knobBounce, dt)
        const b = stepSpring(sim.press, sim.pressed || travelling ? 1 : 0, PRESS.omega, PRESS.zeta, dt)
        return a || b
      },
      draw(bg, _fg, tokens) {
        drawTrack(bg, {
          x: MARGIN.x * unit,
          y: (MARGIN.top + TRACK.h / 2) * unit,
          length: w,
          height: h,
          fillEnd: (MARGIN.x + TRACK.w) * unit,
          track: tokens.track,
          accent: color ?? tokens.accent,
          fillOpacity: saturate(sim.pos.x),
        })
        const k = (KNOB.h * lensScale) / 120
        const o = { ...scaleOptics(sliderOptics, k), refraction, cornerRadius: 999 }
        const lens = pressedLens(sim.press.x, KNOB, { w: KNOB.w * lensScale, h: KNOB.h * lensScale }, 1, o)
        return {
          ...lens,
          x: MARGIN.x + PAD + KNOB.w / 2 + sim.pos.x * travel,
          y: MARGIN.top + TRACK.h / 2,
          stretchX: 1,
          stretchY: 1,
          shiftX: 0,
          // The resting knob stays a white pill in both themes.
          frostCenter: '#ffffff',
          frostEdge: '#e9ebef',
        }
      },
    }),
    (handle) => {
      glassHandle = handle
    },
  )
})

$effect(() => {
  void checked
  void theme
  void color
  void size
  void lensScale
  void refraction
  void knobBounce
  glassHandle?.invalidate()
})

function setChecked(next: boolean) {
  checked = next
  onCheckedChange?.(next)
  glassHandle?.invalidate()
}

function localX(e: PointerEvent & { currentTarget: HTMLButtonElement }) {
  return e.clientX - e.currentTarget.getBoundingClientRect().left
}

function onPointerDown(e: PointerEvent & { currentTarget: HTMLButtonElement }) {
  if (disabled || e.button !== 0 || drag) return
  e.currentTarget.setPointerCapture(e.pointerId)
  sim.pressed = true
  const x = localX(e)
  drag = { id: e.pointerId, startX: x, startPos: checked ? 1 : 0, moved: false, trail: [{ x, t: e.timeStamp }] }
  glassHandle?.invalidate()
}

function onPointerMove(e: PointerEvent & { currentTarget: HTMLButtonElement }) {
  if (!drag || e.pointerId !== drag.id) return
  const x = localX(e)
  drag.trail.push({ x, t: e.timeStamp })
  while (drag.trail.length > 2 && e.timeStamp - drag.trail[0].t > FLICK.window) drag.trail.shift()
  const dx = x - drag.startX
  if (!drag.moved && Math.abs(dx) < 3) return
  drag.moved = true
  sim.dragPos = saturate(drag.startPos + dx / (travel * unit))
  glassHandle?.invalidate()
}

function onPointerUp(e: PointerEvent & { currentTarget: HTMLButtonElement }) {
  if (drag && e.pointerId !== drag.id) return
  const d = drag
  drag = null
  sim.pressed = false
  if (!d) return
  // Taken by the browser (a scroll, a system gesture): nothing is toggled.
  if (e.type === 'pointercancel') {
    sim.dragPos = null
    glassHandle?.invalidate()
    return
  }
  const first = d.trail[0]
  const span = e.timeStamp - first.t
  const speed = span > 0 && span <= FLICK.window * 2 ? (localX(e) - first.x) / span : 0
  const next = !d.moved ? !checked : Math.abs(speed) >= FLICK.speed ? speed > 0 : (sim.dragPos ?? 0) > 0.5
  sim.dragPos = null
  pointerToggled = true
  setChecked(next)
}

function onClick() {
  if (disabled) return
  if (pointerToggled) {
    pointerToggled = false
    return
  }
  setChecked(!checked)
}
</script>

{#snippet control()}
  <button
    id={controlId}
    type="button"
    role="switch"
    aria-checked={checked}
    aria-labelledby={label ? labelId : undefined}
    aria-label={!label ? 'Switch' : undefined}
    {disabled}
    onpointerdown={onPointerDown}
    onpointermove={onPointerMove}
    onpointerup={onPointerUp}
    onpointercancel={onPointerUp}
    onclick={onClick}
    class="lg-ctrl-switch__track"
    style="width: {w}px; height: {h}px;"
  >
    <canvas
      bind:this={canvasEl}
      aria-hidden="true"
      class="lg-ctrl-canvas"
      style="left: {-MARGIN.x * unit}px; top: {-MARGIN.top * unit}px; width: {canvasWidth}px; height: {canvasHeight}px;"
    ></canvas>
  </button>
  {#if name}
    <input type="checkbox" {name} {checked} {disabled} tabindex="-1" aria-hidden="true" class="lg-ctrl-sr" />
  {/if}
{/snippet}

{#if !label}
  <span data-theme={theme} class="lg-ctrl-switch-only {className}">{@render control()}</span>
{:else}
  <div data-theme={theme} class="lg-ctrl-switch {labelSide === 'left' ? 'lg-ctrl-switch--left' : ''} {className}">
    {@render control()}
    <label id={labelId} for={controlId} class="lg-ctrl-switch__label">
      <span class="lg-ctrl-label-text">{label}</span>
      {#if description}
        <span class="lg-ctrl-description">{description}</span>
      {/if}
    </label>
  </div>
{/if}

<style>
  .lg-ctrl-switch-only {
    display: inline-flex;
  }

  .lg-ctrl-switch {
    display: inline-flex;
    align-items: center;
    gap: 12px;
  }

  .lg-ctrl-switch--left {
    flex-direction: row-reverse;
  }

  .lg-ctrl-switch__track {
    position: relative;
    flex-shrink: 0;
    padding: 0;
    border: 0;
    border-radius: 9999px;
    background: transparent;
    touch-action: none;
    cursor: pointer;
  }

  .lg-ctrl-switch__track:disabled {
    cursor: not-allowed;
    opacity: 0.4;
  }

  .lg-ctrl-switch__track:focus-visible {
    outline: 2px solid #3291ff;
    outline-offset: 2px;
  }

  .lg-ctrl-canvas {
    position: absolute;
    pointer-events: none;
  }

  .lg-ctrl-switch__label {
    position: relative;
    display: flex;
    flex-direction: column;
    cursor: pointer;
    user-select: none;
  }

  .lg-ctrl-label-text {
    font-size: 13px;
    font-weight: 500;
    color: #171717;
  }

  .lg-ctrl-switch[data-theme='dark'] .lg-ctrl-label-text,
  :global(.dark) .lg-ctrl-switch:not([data-theme='light']) .lg-ctrl-label-text,
  :global([data-theme='dark']) .lg-ctrl-switch:not([data-theme='light']) .lg-ctrl-label-text {
    color: #ffffff;
  }

  .lg-ctrl-description {
    font-size: 12px;
    color: #737373;
  }

  .lg-ctrl-sr {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
    pointer-events: none;
  }
</style>
