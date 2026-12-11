<script lang="ts">
import { untrack } from 'svelte'
import { drawTrack, scaleOptics } from './glass/draw'
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring, type Spring } from './glass/physics'
import type { GlassViewHandle } from './glass/runtime'
import { bindGlassCanvas, iconShapes, type IconName, type Theme } from './shared'

export type { IconName }
export type GlassRangeSliderSize = 'sm' | 'md' | 'lg' | 'xl'

export type GlassRangeSliderProps = {
  value?: number
  onValueChange?: (value: number) => void
  min?: number
  max?: number
  step?: number
  label?: string
  /** Submits the value with the form around it under this name. */
  name?: string
  theme?: Theme
  /** Colour of the filled part of the track: a hex, rgb() or named colour, not a CSS variable. Defaults to the kit's blue. */
  color?: string
  size?: GlassRangeSliderSize
  startIcon?: IconName | 'none'
  endIcon?: IconName | 'none'
  showValue?: boolean
  /** At rest: 1 (default) = a flat white pill, 0 = clear glass. Held, it is always clear glass. */
  restFrost?: number
  /** Size of the lens while held: 1 (default) is the full lens, down to 0.57, where it is no taller than the thumb at rest. Its optics shrink with it. */
  lensScale?: number
  refraction?: number
  dispersion?: number
  rimIntensity?: number
  magnification?: number
  motionStretch?: number
  motionSmoothing?: number
  pressSpeed?: number
  pressBounce?: number
  disabled?: boolean
  id?: string
  class?: string
}

// The hero slider's design units (params.ts / engine.ts).
const TRACK = 32
const LENS = { w: 245, h: 120 }
const REST = { w: 132, h: 68 }
const PRESS_LEAD = 22
/** The smallest `lensScale`: a held lens as tall as the thumb at rest. Above 1 it would leave the canvas. */
const MIN_LENS = REST.h / LENS.h
const MARGIN = { x: 80, top: 80, bottom: 220 }
const trackHeights: Record<GlassRangeSliderSize, number> = { sm: 8, md: 12, lg: 18, xl: 26 }

let {
  value = $bindable(50),
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  label = 'Volume',
  name,
  theme,
  color,
  size = 'md',
  startIcon = 'none',
  endIcon = 'none',
  showValue = true,
  restFrost = 1,
  lensScale = 1,
  refraction = 37,
  dispersion = 0.12,
  rimIntensity = 0.55,
  magnification = 0,
  motionStretch = 3,
  motionSmoothing = 30,
  pressSpeed = PRESS.omega,
  pressBounce = 1 - PRESS.zeta,
  disabled = false,
  id,
  class: className = '',
}: GlassRangeSliderProps = $props()

const uid = $props.id()
const inputId = $derived(id ?? `lg-slider-${uid}`)

let areaEl = $state<HTMLDivElement | undefined>()
let areaW = $state(0)
let canvasEl = $state<HTMLCanvasElement | undefined>()
let glassHandle: GlassViewHandle | null = null

const unit = $derived(trackHeights[size] / TRACK)
const length = $derived(Math.max(areaW / unit, 1))
const areaH = $derived(REST.h * unit + 8)
const fraction = $derived(max > min ? saturate((value - min) / (max - min)) : 0)

const scale = $derived(Math.min(1, Math.max(MIN_LENS, lensScale)) || 1)
const optics = $derived.by(() => {
  const full = { ...sliderOptics, refraction, dispersion, rimIntensity, magnification }
  // At 1 nothing is scaled: the lens and its optics are the ones the slider has always had.
  return scale === 1 ? full : scaleOptics(full, scale)
})
const held = $derived(scale === 1 ? LENS : { w: LENS.w * scale, h: LENS.h * scale })

const sim = {
  value: { x: untrack(() => fraction), v: 0 } as Spring,
  press: { x: 0, v: 0 } as Spring,
  stretch: 0,
  pressed: false,
}

// One pointer at a time (a second finger changes nothing). `before`: the value the press found, put back if the browser takes the touch for a scroll before it has moved the thumb.
let drag: { id: number; startX: number; startFraction: number; before: number; moved: boolean } | null = null

function glassCenter() {
  const lens = pressedLens(sim.press.x, REST, held, restFrost, optics)
  const pc = saturate(sim.press.x)
  const inset = lens.hx * (1 - 0.44 * pc)
  return { lens, x: Math.min(length - inset, Math.max(inset, sim.value.x * length - PRESS_LEAD * scale * pc)) }
}

$effect(() => {
  const el = areaEl
  if (!el) return
  const update = () => {
    areaW = el.offsetWidth
  }
  update()
  const observer = new ResizeObserver(update)
  observer.observe(el)
  return () => observer.disconnect()
})

$effect(() => {
  const canvas = canvasEl
  if (!canvas) return
  return bindGlassCanvas(
    canvas,
    () => ({
      width: areaW + MARGIN.x * 2 * unit,
      height: (MARGIN.top + MARGIN.bottom) * unit,
      unit,
      cursorLight: true,
      step(dt, reduced) {
        const pressTarget = sim.pressed ? 1 : 0
        if (reduced) {
          sim.value = { x: fraction, v: 0 }
          sim.press = { x: pressTarget, v: 0 }
          sim.stretch = 0
          return false
        }
        const moving = stepSpring(sim.value, fraction, Math.max(motionSmoothing, 0.01), 1, dt)
        // Velocity-driven squash & stretch
        const speed = sim.value.v * length
        const stretch = Math.max(-0.04, Math.min(0.04, speed * 3e-5 * motionStretch))
        sim.stretch += (stretch - sim.stretch) * Math.min(1, dt * 18)
        const zeta = Math.min(1, Math.max(0.05, 1 - pressBounce))
        const pressing = stepSpring(sim.press, pressTarget, Math.max(pressSpeed, 0.01), zeta, dt)
        return moving || pressing || Math.abs(sim.stretch) > 1e-4
      },
      draw(bg, _fg, tokens) {
        drawTrack(bg, {
          x: MARGIN.x * unit,
          y: MARGIN.top * unit,
          length: areaW,
          height: TRACK * unit,
          fillEnd: (MARGIN.x + sim.value.x * length) * unit,
          track: tokens.track,
          accent: color ?? tokens.accent,
        })
        const { lens, x } = glassCenter()
        return {
          ...lens,
          x: MARGIN.x + x,
          y: MARGIN.top,
          stretchX: 1 + Math.abs(sim.stretch),
          stretchY: 1 - Math.abs(sim.stretch) * 0.45,
          shiftX: sim.stretch * -60,
          // The resting thumb is a white pill in both themes; it turns to glass only while held.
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
  void value
  void min
  void max
  void step
  void areaW
  void theme
  void color
  void size
  void restFrost
  void lensScale
  void refraction
  void dispersion
  void rimIntensity
  void magnification
  void motionStretch
  void motionSmoothing
  void pressSpeed
  void pressBounce
  glassHandle?.invalidate()
})

function setValue(next: number) {
  value = next
  onValueChange?.(next)
  glassHandle?.invalidate()
}

function setFraction(f: number) {
  if (areaW <= 0) return
  const raw = min + saturate(f) * (max - min)
  const snapped = Math.min(max, Math.max(min, Math.round(raw / step) * step))
  setValue(snapped)
}

function localX(e: PointerEvent & { currentTarget: HTMLDivElement }) {
  return e.clientX - e.currentTarget.getBoundingClientRect().left
}

function onPointerDown(e: PointerEvent & { currentTarget: HTMLDivElement }) {
  if (disabled || e.button !== 0 || drag) return
  e.currentTarget.setPointerCapture(e.pointerId)
  sim.pressed = true
  const x = localX(e)
  const { lens, x: gx } = glassCenter()
  let start = fraction
  // Clicked the track rather than the glass: jump there, then drag relative to it.
  if (Math.abs(x / unit - gx) > lens.hx + 8 && areaW > 0) {
    start = x / areaW
    setFraction(start)
  }
  drag = { id: e.pointerId, startX: x, startFraction: start, before: value, moved: false }
  glassHandle?.invalidate()
  e.preventDefault()
}

function onPointerMove(e: PointerEvent & { currentTarget: HTMLDivElement }) {
  if (!drag || e.pointerId !== drag.id) return
  const dx = localX(e) - drag.startX
  if (Math.abs(dx) > 3) drag.moved = true
  if (areaW > 0) setFraction(drag.startFraction + dx / areaW)
}

function onPointerUp(e: PointerEvent & { currentTarget: HTMLDivElement }) {
  if (drag && e.pointerId !== drag.id) return
  // A touch the page took for a scroll leaves the value as it found it.
  if (drag && e.type === 'pointercancel' && !drag.moved) setValue(drag.before)
  drag = null
  sim.pressed = false
  glassHandle?.invalidate()
}

function onInput(e: Event & { currentTarget: HTMLInputElement }) {
  setValue(Number(e.currentTarget.value))
}

const iconSize = $derived(Math.max(14, trackHeights[size] + 4))
</script>

{#snippet renderIcon(iconName: IconName)}
  {@const shape = iconShapes[iconName]}
  <svg
    width={iconSize}
    height={iconSize}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    class="lg-ctrl-slider__icon"
  >
    {#each shape.circles ?? [] as [cx, cy, r] (`${cx}-${cy}-${r}`)}
      <circle {cx} {cy} {r} />
    {/each}
    {#each shape.paths as d (d)}
      <path {d} />
    {/each}
  </svg>
{/snippet}

<div data-theme={theme} class="lg-ctrl-slider {className}">
  {#if label || showValue}
    <div class="lg-ctrl-slider__header">
      {#if label}
        <label for={inputId} class="lg-ctrl-slider__label">{label}</label>
      {:else}
        <span></span>
      {/if}
      {#if showValue}
        <span class="lg-ctrl-slider__value">{Math.round(value)}</span>
      {/if}
    </div>
  {/if}
  <div class="lg-ctrl-slider__row">
    {#if startIcon !== 'none'}
      {@render renderIcon(startIcon)}
    {/if}
    <div
      bind:this={areaEl}
      role="presentation"
      onpointerdown={onPointerDown}
      onpointermove={onPointerMove}
      onpointerup={onPointerUp}
      onpointercancel={onPointerUp}
      class="lg-ctrl-slider__track"
      class:lg-ctrl-slider__track--disabled={disabled}
      style="height: {areaH}px;"
    >
      <canvas
        bind:this={canvasEl}
        aria-hidden="true"
        class="lg-ctrl-canvas"
        style="left: {-MARGIN.x * unit}px; top: {areaH / 2 - MARGIN.top * unit}px; width: {areaW + MARGIN.x * 2 * unit}px; height: {(MARGIN.top + MARGIN.bottom) * unit}px;"
      ></canvas>
      <!-- The thumb carries the input that takes focus; the canvas draws the glass. -->
      <input
        id={inputId}
        type="range"
        {min}
        {max}
        {step}
        {name}
        {disabled}
        {value}
        oninput={onInput}
        aria-label={label || undefined}
        class="lg-ctrl-slider__thumb"
      />
    </div>
    {#if endIcon !== 'none'}
      {@render renderIcon(endIcon)}
    {/if}
  </div>
</div>

<style>
  .lg-ctrl-slider {
    display: flex;
    width: 100%;
    max-width: 448px;
    flex-direction: column;
    gap: 8px;
  }

  .lg-ctrl-slider__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-inline: 4px;
    font-size: 13px;
    font-weight: 500;
  }

  .lg-ctrl-slider__label {
    color: #171717;
  }

  .lg-ctrl-slider[data-theme='dark'] .lg-ctrl-slider__label,
  :global(.dark) .lg-ctrl-slider:not([data-theme='light']) .lg-ctrl-slider__label,
  :global([data-theme='dark']) .lg-ctrl-slider:not([data-theme='light']) .lg-ctrl-slider__label {
    color: #ffffff;
  }

  .lg-ctrl-slider__value {
    color: #737373;
    font-variant-numeric: tabular-nums;
  }

  .lg-ctrl-slider__row {
    display: flex;
    align-items: center;
    gap: 16px;
    color: #737373;
  }

  .lg-ctrl-slider__icon {
    position: relative;
    z-index: 10;
    flex-shrink: 0;
  }

  .lg-ctrl-slider__track {
    position: relative;
    flex: 1 1 0%;
    border-radius: 9999px;
    touch-action: pan-y;
    -webkit-tap-highlight-color: transparent;
    user-select: none;
    cursor: grab;
  }

  .lg-ctrl-slider__track:active {
    cursor: grabbing;
  }

  .lg-ctrl-slider__track--disabled {
    cursor: not-allowed;
    opacity: 0.4;
  }

  .lg-ctrl-slider__track:has(:focus-visible) {
    outline: 2px solid #3291ff;
    outline-offset: 4px;
  }

  .lg-ctrl-canvas {
    position: absolute;
    pointer-events: none;
  }

  .lg-ctrl-slider__thumb {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
    pointer-events: none;
  }
</style>
