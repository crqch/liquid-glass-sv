<script lang="ts">
// GlassActionButton — a button for one async action, whose arrow is a separate glass droplet.
// Press it and the droplet melts into the body (the kit's one gooey effect) and stays merged
// while the action runs and after it succeeds:
//
//   idle      [ Deploy ]  ( → )      the arrow floats apart as a droplet
//   pending   [ Deploying     ◌ ]    merged; a spinner turns where the arrow was
//   success   [ Deployed      ✓ ]    still merged; a check draws itself in, and the glass
//                                    swells, stretching the label with it. It
//                                    stays swollen until the label is in, waits, then lets go
//
//   <GlassActionButton
//     material="tinted"
//     class="bg-neutral-900 text-white"
//     pendingLabel="Deploying"
//     successLabel="Deployed"
//     onAction={deploy}            // return the promise: pending lasts until it settles
//   >
//     Deploy
//   </GlassActionButton>
//
// If the action throws, the droplet splits off again, `errorLabel` takes the label's place until the next press and `onActionError` is called.
// `resetAfter` (ms) splits it off again after a success; by default it stays merged.
// Change `resetKey` to split it off yourself ("Start over"): the button stays mounted, so
// the droplet springs out and the label morphs back instead of snapping.
// A label that is plain text changes letter by letter, each coming out of a blur and the dark;
// any other label rises in as one piece.
// Without WebGL2 it is a plain button with a divider. Svelte port of bilalgursen/liquid-glass (MIT).

import { flushSync, untrack, type Snippet } from 'svelte'
import GlassLayer, { type GlassMaterial } from './GlassLayer.svelte'
import { sweepFrom, sweepPage, type SWEEP, type SweepFrom } from './glass-sweep'

export type GlassActionState = 'idle' | 'pending' | 'success'
export type GlassActionButtonSize = 'sm' | 'md' | 'lg'

/** The page's turn on a success: `sweepPage`'s own options, with the action as its work. */
export type GlassActionSweep = {
  /**
   * Turns the page as the band leaves: a navigation, or a state update (flushed for you). It runs
   * inside a view transition, so the new page has to be there when it returns or resolves.
   * Left out, the band crosses the page as it is, and the button's success is what has changed.
   */
  change?: () => unknown
  /** Where the band comes from: a side of the screen, or `center`, a ring out of the button. Default: `SWEEP.from`. */
  from?: SweepFrom
  /** Four colours of your own (hex), from the back of the band's wake to its front; `null` is the kit's palette. Default: `SWEEP.colors`. */
  colors?: readonly string[] | null
  /** Numbers of `SWEEP` for this button's turn alone (a palette of its own, say), as `sweepPage` takes them. `from` and `colors` win over it. `sink` is 1 here unless you set it: the button goes in with the page as it leans in. */
  tune?: Partial<typeof SWEEP>
}

export type GlassActionButtonProps = {
  /** The idle label; also the button's accessible name. */
  children?: Snippet
  /** Runs on press. Return a promise to stay pending until it settles. */
  onAction: () => unknown
  /** Called when `onAction` throws or rejects; the button returns to idle. */
  onActionError?: (error: unknown) => void
  /** Label while `onAction` runs. Default: the idle label. */
  pendingLabel?: string | Snippet
  /** Label after `onAction` succeeds. Default: the idle label. */
  successLabel?: string | Snippet
  /** Replaces the idle label after a failure, until the next press: say what went wrong and that a press tries again. Default: the idle label. */
  errorLabel?: string | Snippet
  /** Milliseconds after a success before the droplet splits off again. 0 (default) stays merged. */
  resetAfter?: number
  /** Change it to return to idle: the droplet splits off again, and a running action's result is dropped. */
  resetKey?: unknown
  /** The droplet's idle icon. Default: an arrow. */
  icon?: Snippet
  /**
   * Turn the page on a success: the page leans in towards the button while the action runs (a
   * second and a half at the least, `SWEEP.gather`), then a band of colour crosses the screen and
   * the success lands behind it, with whatever `change` did to the page. `true` is the band alone.
   * The button goes in with the page as it leans (`tune: { sink: 0 }` keeps it still).
   * Where no sweep can play (reduced motion, no WebGL, no view transitions) the button behaves as
   * it does without it, and `change` is still called. One per app, not one per button.
   */
  sweep?: boolean | GlassActionSweep
  material?: GlassMaterial
  size?: GlassActionButtonSize
  /** Clear glass: how much tint covers the backdrop (0–1). */
  tint?: number
  disabled?: boolean
  type?: 'button' | 'submit' | 'reset'
  class?: string
  [key: string]: unknown
}

// The droplet is as tall as the button. Apart, the body keeps 1.625 × that free at its end
// (droplet + gap); merged, just the icon's slot (below). The difference is a spacer that springs
// closed (a child, so the glass re-reading the host's colours never cuts its transition).
const sizes = {
  sm: { apart: 52, merged: 30, cap: 32 },
  md: { apart: 65, merged: 36, cap: 40 },
  lg: { apart: 78, merged: 42, cap: 48 },
} as const

// Merged, the icon is no longer a droplet of its own: it sits by the label as an icon in a
// button does. What is drawn of it ends 5/6 of the left padding from the edge (16 → 13,
// 20 → 17, 24 → 20: a round end needs less room beside an icon than beside text) and starts a
// third of the left padding after the label. `merged` is that slot, measured on the icon's box
// (what is drawn sits an eighth of it inside); the icon moves this far in from the droplet's centre.
const MERGED_SHIFT = 3

// Letter by letter: each letter takes 0.25s on a strong ease-out (Emil Kowalski's timing) and
// starts 0.01s after the one before it, whatever the page's tempo.
const LETTER = { duration: 0.25, gap: 0.01 }
// A label in one piece takes 0.25s (glass-in, at the quick tempo the host always has); the check has drawn itself 0.54s in (glass-draw).
const RISE = 0.25
const CHECK = 0.54
// On a success the glass stays swollen until the label and the check are in, and this much longer (seconds).
const SUCCESS_WAIT = 0.6

let {
  children,
  onAction,
  onActionError,
  pendingLabel,
  successLabel,
  errorLabel,
  resetAfter = 0,
  resetKey,
  icon,
  sweep = false,
  material = 'clear',
  size = 'md',
  tint,
  disabled = false,
  type = 'button',
  class: className = '',
  ...rest
}: GlassActionButtonProps = $props()

const s = $derived(sizes[size])
let actionState = $state<GlassActionState>('idle')
// The last action failed: the idle label gives way to `errorLabel` until the next press.
let failed = $state(false)
// Swaps animate only after the first press, never on page load.
let touched = $state(false)
let labelWidth = $state<number | undefined>(undefined)
// Counts the successes: each one makes the glass swell once (GlassLayer's `pulse`).
let landed = $state(0)
let hostEl: HTMLButtonElement | undefined
let sizerEl: HTMLSpanElement | undefined
let alive = true
let runId = 0
let lastKey = untrack(() => resetKey)

const label = $derived(
  actionState === 'pending'
    ? (pendingLabel ?? children)
    : actionState === 'success'
      ? (successLabel ?? children)
      : failed
        ? (errorLabel ?? children)
        : children,
)
const statusLabel = $derived(
  actionState === 'pending'
    ? pendingLabel
    : actionState === 'success'
      ? successLabel
      : failed
        ? errorLabel
        : undefined,
)
const spelled = $derived(typeof label === 'string')
const entrance = $derived(
  !touched
    ? 0
    : spelled
      ? LETTER.duration + LETTER.gap * Math.max(0, Array.from(label as string).length - 1)
      : RISE,
)
const swollen = $derived(Math.max(entrance, touched ? CHECK : 0) + SUCCESS_WAIT)
const classes = $derived(
  `lg-action ${material === 'clear' ? 'lg-glass-fallback' : ''} ${className}`,
)

// The label's width springs to fit the new text (the sizer holds it, unclipped).
$effect(() => {
  const el = sizerEl
  if (!el) return
  const ro = new ResizeObserver(() => {
    labelWidth = el.offsetWidth
  })
  ro.observe(el)
  return () => ro.disconnect()
})

$effect(() => {
  alive = true
  return () => {
    alive = false
  }
})

$effect(() => {
  if (actionState !== 'success' || !resetAfter) return
  const id = setTimeout(() => {
    actionState = 'idle'
  }, resetAfter)
  return () => clearTimeout(id)
})

// A new `resetKey` returns to idle from wherever the button is. The action that was
// running is not cancelled, but its result no longer reaches the button.
$effect(() => {
  const currentKey = resetKey
  if (Object.is(lastKey, currentKey)) return
  lastKey = currentKey
  runId++
  actionState = 'idle'
  failed = false
})

function run() {
  if (actionState !== 'idle' || disabled) return
  const id = ++runId
  const current = () => alive && id === runId
  touched = true
  failed = false
  actionState = 'pending'
  // (An action that throws at once fails as one whose promise rejects does.)
  const work = new Promise<unknown>((done) => done(onAction()))
  const land = () => {
    if (!current()) return
    actionState = 'success'
    landed += 1
  }
  const fail = (error: unknown) => {
    if (current()) {
      actionState = 'idle'
      failed = true
    }
    onActionError?.(error)
  }
  const turn = sweep === true ? {} : sweep || null
  if (!turn || !hostEl) return void work.then(land, fail)
  // The page turns on the success: it lands inside the sweep's change, with the caller's own,
  // so that it is behind the band and not ahead of it. The updates are flushed there and then:
  // the new page has to be there when the change returns.
  const change = () => {
    let turned: unknown
    flushSync(() => {
      land()
      turned = turn.change?.()
    })
    return turned
  }
  // A failed action lets the page go by itself (`sweepPage` does that); the button is told here.
  // Clear glass shows the page, so the ring crosses it as it crosses the page: kept clear of the
  // ring, as a filled button is, it would be a hole of the page's colour in the band.
  const from = sweepFrom(hostEl, turn.from)
  if (material === 'clear') from.under = null
  // The button goes in with the page (`sink`): left at full size while the page leans in around
  // it, it reads as a hole in the page. A caller's `tune` still wins, `sink: 0` included.
  const tune = { sink: 1, ...turn.tune }
  if (sweepPage({ ...from, colors: turn.colors, tune, work, change })) work.catch(fail)
  else work.then(change, fail)
}
</script>

<button
  bind:this={hostEl}
  {type}
  data-glass-host=""
  data-glass-tempo="quick"
  data-material={material}
  data-size={size}
  data-state={actionState}
  aria-busy={actionState === 'pending'}
  aria-disabled={actionState !== 'idle' || undefined}
  {disabled}
  onclick={run}
  style:padding-right={`${s.merged}px`}
  class={classes}
  {...rest}
>
  <GlassLayer
    {material}
    {tint}
    droplet={actionState === 'idle' ? 'apart' : 'merged'}
    pulse={landed}
    pulseHold={swollen}
  />
  <!-- The label's box is 16px larger than the text on every side and fades out over its outer
       8px: a letter's blur has room, and is never cut off at a hard edge. -->
  <span
    aria-hidden="true"
    class="lg-action__label"
    style:width={labelWidth !== undefined ? `${labelWidth}px` : undefined}
    style:scale="var(--glass-bend, 1)"
  >
    <span bind:this={sizerEl} class="lg-action__sizer">
      {#if typeof label === 'string'}
        {label}
      {:else if label}
        {@render label()}
      {/if}
    </span>
    {#key actionState}
      {#if spelled}
        <span>
          {#each Array.from(label as string) as char, i (i)}
            <span data-glass-letter={touched ? '' : undefined} style:--glass-c={i}>{char}</span>
          {/each}
        </span>
      {:else}
        <span data-glass-in={touched ? '' : undefined}>
          {#if typeof label === 'function'}
            {@render label()}
          {/if}
        </span>
      {/if}
    {/key}
  </span>
  <span
    aria-hidden="true"
    class="lg-action__spacer"
    style:width={`${actionState === 'idle' ? s.apart - s.merged : 0}px`}
  ></span>
  <!-- Divider for the plain CSS look; hidden once the glass draws the droplet itself. -->
  {#if actionState === 'idle'}
    <span aria-hidden="true" data-glass-fallback="" class="lg-action__divider" style:right={`${s.cap}px`}></span>
  {/if}
  <span
    aria-hidden="true"
    data-glass-drop=""
    class="lg-action__drop"
    style:scale="var(--glass-bend, 1)"
    style:translate={actionState === 'idle' ? undefined : `${-MERGED_SHIFT}px`}
  >
    {#key actionState}
      <span class="lg-action__icon" data-glass-in={touched ? '' : undefined}>
        {#if actionState === 'pending'}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
            data-glass-spin=""
          >
            <path d="M21 12a9 9 0 1 1-6.22-8.56" />
          </svg>
        {:else if actionState === 'success'}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path data-glass-draw="" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
        {:else if icon}
          {@render icon()}
        {:else}
          <!-- Optically centred: the head carries the weight, so the arrow sits one unit left of the
               box centre and reads as centred in the droplet. -->
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M4 12h14" />
            <path d="m11 5 7 7-7 7" />
          </svg>
        {/if}
      </span>
    {/key}
  </span>
  <span class="lg-sr-only">{@render children?.()}</span>
  <span role="status" class="lg-sr-only">
    {#if statusLabel !== undefined}
      {#if typeof statusLabel === 'string'}
        {statusLabel}
      {:else}
        {@render statusLabel()}
      {/if}
    {/if}
  </span>
</button>

<style>
.lg-action__icon {
  display: flex;
}
@media (prefers-reduced-motion: reduce) {
  .lg-action__label,
  .lg-action__spacer,
  .lg-action__drop {
    transition: none;
  }
}
</style>
