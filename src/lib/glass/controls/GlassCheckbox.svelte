<script lang="ts">
import { untrack } from 'svelte'
import { roundRect, scaleOptics } from './glass/draw'
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring, type Spring } from './glass/physics'
import type { GlassViewHandle } from './glass/runtime'
import { bindGlassCanvas, type Theme } from './shared'

export type GlassCheckboxSize = 'sm' | 'md' | 'lg'
export type GlassCheckboxShape = 'rounded' | 'circle'

export type GlassCheckboxProps = {
  checked?: boolean
  onCheckedChange?: (checked: boolean) => void
  label?: string
  description?: string
  theme?: Theme
  /** Colour of the box while checked: a hex, rgb() or named colour, not a CSS variable. Defaults to the kit's blue. */
  color?: string
  shape?: GlassCheckboxShape
  size?: GlassCheckboxSize
  disabled?: boolean
  /** Submits with the form around it under this name while checked. */
  name?: string
  /** Lens swell while pressed. */
  swell?: number
  id?: string
  class?: string
}

const boxSizes: Record<GlassCheckboxSize, number> = { sm: 18, md: 22, lg: 28 }
// A 100-unit glass cap over a recessed box.
const BOX = 100
const MARGIN = { x: 40, top: 40, bottom: 120 }
// The cap overhangs the box and bends it at rest too, so the glass always reads as glass.
const CAP = 1.2
const REST_BEND = 0.55

let {
  checked = $bindable(true),
  onCheckedChange,
  label = 'Remember this device',
  description,
  theme,
  color,
  shape = 'rounded',
  size = 'md',
  disabled = false,
  name,
  swell = 1.18,
  id,
  class: className = '',
}: GlassCheckboxProps = $props()

const uid = $props.id()
const controlId = $derived(id ?? `lg-checkbox-${uid}`)
const labelId = $derived(`${controlId}-label`)

const box = $derived(boxSizes[size])
const unit = $derived(box / BOX)
const radius = $derived(shape === 'circle' ? BOX / 2 : 30)
const canvasWidth = $derived((BOX + MARGIN.x * 2) * unit)
const canvasHeight = $derived((BOX + MARGIN.top + MARGIN.bottom) * unit)

let pressed = false
const sim = {
  fill: { x: untrack(() => (checked ? 1 : 0)), v: 0 } as Spring,
  press: { x: 0, v: 0 } as Spring,
}

let canvasEl = $state<HTMLCanvasElement | undefined>()
let glassHandle: GlassViewHandle | null = null

function drawCheckMark(ctx: CanvasRenderingContext2D, progress: number, cx: number, cy: number, b: number) {
  if (progress <= 0.02) return
  // The check stroke draws itself in as the fill arrives.
  const pts = [
    [-0.27, 0.02],
    [-0.08, 0.2],
    [0.29, -0.2],
  ].map(([px, py]) => [cx + px * b, cy + py * b])
  const l1 = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1])
  const l2 = Math.hypot(pts[2][0] - pts[1][0], pts[2][1] - pts[1][1])
  ctx.save()
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = b * 0.13
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.setLineDash([l1 + l2, l1 + l2])
  ctx.lineDashOffset = (l1 + l2) * (1 - progress)
  ctx.beginPath()
  ctx.moveTo(pts[0][0], pts[0][1])
  ctx.lineTo(pts[1][0], pts[1][1])
  ctx.lineTo(pts[2][0], pts[2][1])
  ctx.stroke()
  ctx.restore()
}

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
        if (reduced) {
          sim.fill = { x: checked ? 1 : 0, v: 0 }
          sim.press = { x: pressed ? 1 : 0, v: 0 }
          return false
        }
        const a = stepSpring(sim.fill, checked ? 1 : 0, 18, 1, dt)
        const b = stepSpring(sim.press, pressed ? 1 : 0, PRESS.omega, PRESS.zeta, dt)
        return a || b
      },
      draw(bg, _fg, tokens) {
        const x = MARGIN.x * unit
        const y = MARGIN.top * unit
        const r = (radius / BOX) * box
        // Recessed box, accent fill, then the mark — all beneath the glass.
        roundRect(bg, x, y, box, box, r)
        bg.fillStyle = tokens.well
        bg.fill()
        const p = saturate(sim.fill.x)
        if (p > 0) {
          bg.save()
          bg.globalAlpha = p
          roundRect(bg, x, y, box, box, r)
          bg.fillStyle = color ?? tokens.accent
          bg.fill()
          drawCheckMark(bg, p, x + box / 2, y + box / 2, box)
          bg.restore()
        }
        const scaled = scaleOptics(sliderOptics, (BOX * CAP * swell) / 120)
        const o = { ...scaled, restRefraction: scaled.refraction * REST_BEND, cornerRadius: radius * CAP * swell }
        const lens = pressedLens(sim.press.x, { w: BOX * CAP, h: BOX * CAP }, { w: BOX * CAP * swell, h: BOX * CAP * swell }, 0, o)
        lens.radius = radius * (lens.hy / (BOX / 2))
        return { ...lens, x: MARGIN.x + BOX / 2, y: MARGIN.top + BOX / 2, stretchX: 1, stretchY: 1, shiftX: 0 }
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
  void shape
  void size
  void swell
  glassHandle?.invalidate()
})

function toggle() {
  if (disabled) return
  const next = !checked
  checked = next
  onCheckedChange?.(next)
  glassHandle?.invalidate()
}

function setPressed(next: boolean) {
  pressed = next
  glassHandle?.invalidate()
}
</script>

<div data-theme={theme} class="lg-ctrl-checkbox {className}">
  <button
    id={controlId}
    type="button"
    role="checkbox"
    aria-checked={checked}
    aria-labelledby={label ? labelId : undefined}
    aria-label={!label ? 'Checkbox' : undefined}
    {disabled}
    onpointerdown={() => {
      if (!disabled) setPressed(true)
    }}
    onpointerup={() => setPressed(false)}
    onpointerleave={() => setPressed(false)}
    onpointercancel={() => setPressed(false)}
    onclick={toggle}
    class="lg-ctrl-checkbox__box"
    style="width: {box}px; height: {box}px; border-radius: {shape === 'circle' ? box / 2 : box * 0.3}px;"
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
  {#if label}
    <label id={labelId} for={controlId} class="lg-ctrl-checkbox__label" style="min-height: {box}px;">
      <span class="lg-ctrl-label-text">{label}</span>
      {#if description}
        <span class="lg-ctrl-description">{description}</span>
      {/if}
    </label>
  {/if}
</div>

<style>
  .lg-ctrl-checkbox {
    display: inline-flex;
    align-items: flex-start;
    gap: 12px;
  }

  .lg-ctrl-checkbox__box {
    position: relative;
    flex-shrink: 0;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: pointer;
  }

  .lg-ctrl-checkbox__box:disabled {
    cursor: not-allowed;
    opacity: 0.4;
  }

  .lg-ctrl-checkbox__box:focus-visible {
    outline: 2px solid #3291ff;
    outline-offset: 2px;
  }

  .lg-ctrl-canvas {
    position: absolute;
    pointer-events: none;
  }

  .lg-ctrl-checkbox__label {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: center;
    cursor: pointer;
    user-select: none;
  }

  .lg-ctrl-label-text {
    font-size: 13px;
    line-height: 20px;
    font-weight: 500;
    color: #171717;
  }

  .lg-ctrl-checkbox[data-theme='dark'] .lg-ctrl-label-text,
  :global(.dark) .lg-ctrl-checkbox:not([data-theme='light']) .lg-ctrl-label-text,
  :global([data-theme='dark']) .lg-ctrl-checkbox:not([data-theme='light']) .lg-ctrl-label-text {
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
