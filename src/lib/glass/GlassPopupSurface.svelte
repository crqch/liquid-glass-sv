<script lang="ts">
// GlassPopupSurface — the popup surface's share of the liquid-glass body.
// Can be used either as a wrapper around popup content (`<GlassPopupSurface {popup}>...</GlassPopupSurface>`)
// or as the first child inside a custom `[data-glass-popup]` host (`<GlassPopupSurface {popup} />`).
// Svelte 5 port of bilalgursen/liquid-glass (MIT).

import { untrack, type Snippet } from 'svelte'
import { getPopupContext, type GlassPopup } from './glass-popup-context'

export type GlassPopupSurfaceProps = {
  /** Popup controller from `createGlassPopup(...)`. Falls back to `getPopupContext()` if omitted. */
  popup?: GlassPopup
  /** Keep mounted even when closed (for custom visibility/transition control). */
  forceMount?: boolean
  /** Optional popup content; when provided, renders the positioned `[data-glass-popup]` container. */
  children?: Snippet
  class?: string
  style?: string
  [key: string]: unknown
}

let { popup, forceMount = false, children, class: className = '', style, ...rest }: GlassPopupSurfaceProps = $props()

const ctxPopup = getPopupContext()
const activePopup = $derived(popup ?? ctxPopup)

let canvasEl = $state<HTMLCanvasElement | undefined>()
let holdEl = $state<HTMLSpanElement | undefined>()
let shadowEl = $state<HTMLSpanElement | undefined>()

const shouldMount = $derived(forceMount || (activePopup?.mounted ?? false))

$effect(() => {
  const p = activePopup
  const canvas = canvasEl
  const hold = holdEl
  const shadow = shadowEl
  if (!p || !canvas) return
  return untrack(() => p.setPanel(canvas, hold ?? null, shadow ?? null))
})
</script>

{#if children}
  {#if shouldMount}
    <div
      data-glass-host=""
      data-glass-popup=""
      data-glass-skip=""
      data-open={activePopup?.open ? '' : undefined}
      data-ending-style={activePopup?.ending ? '' : undefined}
      data-side={activePopup?.side}
      class="lg-popup-surface {className}"
      style:left={activePopup ? `${activePopup.x}px` : undefined}
      style:top={activePopup ? `${activePopup.y}px` : undefined}
      {style}
      {...rest}
    >
      <canvas bind:this={canvasEl} aria-hidden="true" class="lg-popup-canvas"></canvas>
      <span bind:this={holdEl} aria-hidden="true" data-glass-hold=""></span>
      <span bind:this={shadowEl} aria-hidden="true" data-glass-card-shadow=""></span>
      {@render children()}
    </div>
  {/if}
{:else}
  <canvas bind:this={canvasEl} aria-hidden="true" class="lg-popup-canvas"></canvas>
  <span bind:this={holdEl} aria-hidden="true" data-glass-hold=""></span>
  <span bind:this={shadowEl} aria-hidden="true" data-glass-card-shadow=""></span>
{/if}

<style>
  @property --glass-ride-x {
    syntax: '*';
    inherits: false;
  }
  @property --glass-ride-y {
    syntax: '*';
    inherits: false;
  }
  @property --glass-zoom {
    syntax: '*';
    inherits: false;
  }
  @property --glass-clip {
    syntax: '*';
    inherits: false;
  }
  @property --glass-soft {
    syntax: '*';
    inherits: false;
  }
  @property --glass-list-lit {
    syntax: '*';
    inherits: false;
  }

  .lg-popup-surface {
    position: fixed;
    z-index: 50;
    border-radius: var(--lg-popup-radius, 1.5rem);
    padding: var(--lg-popup-padding, 0.375rem);
    outline: none;
  }

  .lg-popup-canvas {
    position: absolute;
    z-index: -1;
    max-width: none;
    pointer-events: none;
    width: 0;
    height: 0;
  }

  :global([data-glass-popup]) {
    isolation: isolate;
    overflow: visible !important;
    background: transparent;
  }

  :global([data-glass-popup][data-glass-off]) {
    background: rgb(255 255 255 / 0.86);
    border: 1px solid rgb(0 0 0 / 0.1);
    -webkit-backdrop-filter: blur(16px);
    backdrop-filter: blur(16px);
  }

  :global(:is(.dark, [data-theme='dark']) [data-glass-popup][data-glass-off]) {
    background: rgb(23 23 23 / 0.86);
    border-color: rgb(255 255 255 / 0.14);
  }

  :global([data-glass-popup]:not([data-glass-off]) :is([role='listbox'], [role='menu'], [data-glass-list])) {
    opacity: var(--glass-out, 0);
    translate: var(--glass-ride-x, 0px) var(--glass-ride-y, 0px);
    scale: var(--glass-zoom, 1);
    clip-path: var(--glass-clip, none);
    filter: var(--glass-list-lit, ) var(--glass-soft, );
  }

  :global([data-glass-popup]:not([data-glass-off]) :is([role='option'], [role='menuitem'], [data-glass-item])) {
    --glass-in: clamp(0, calc((var(--glass-items, 0) - var(--glass-i, 0) * var(--glass-gap)) / var(--glass-fade)), 1);
    opacity: calc(var(--glass-base, 1) * var(--glass-in));
    translate: 0 calc((1 - var(--glass-in)) * 6px);
  }

  :global([data-glass-popup] :is([role='option'], [role='menuitem'], [data-glass-item])[data-disabled]) {
    --glass-base: 0.4;
  }

  :global([data-glass-popup][data-glass-arriving] :is([role='listbox'], [role='menu'], [data-glass-list])) {
    overflow: hidden;
  }

  :global([data-glass-popup][data-glass-off] :is([role='listbox'], [role='menu'], [data-glass-list])) {
    transition: opacity 0.16s ease;
  }

  :global([data-glass-popup][data-glass-off]:is([data-starting-style], [data-ending-style]) :is([role='listbox'], [role='menu'], [data-glass-list])) {
    opacity: 0;
  }

  :global([data-glass-hold]) {
    position: absolute;
    width: 0;
    height: 0;
    opacity: 1;
    pointer-events: none;
  }

  :global([data-glass-card-shadow]) {
    position: absolute;
    inset: 0;
    z-index: -2;
    border-radius: inherit;
    pointer-events: none;
    opacity: 0;
    box-shadow: 0 20px 48px oklch(0 0 0 / 0.105), 0 3px 10px oklch(0 0 0 / 0.045);
  }

  :global([data-glass-popup][data-glass-tone='dark'] > [data-glass-card-shadow]) {
    box-shadow: 0 22px 55px oklch(0 0 0 / 0.34);
  }

  :global([data-glass-popup][data-glass-off] > [data-glass-card-shadow]) {
    opacity: 1 !important;
  }

  @keyframes -global-glass-hold {
    to {
      opacity: 0;
    }
  }

  :global([data-glass-popup]:not([data-glass-off])[data-ending-style] > [data-glass-hold]) {
    animation: glass-hold 60s linear forwards;
  }

  @media (prefers-reduced-motion: reduce) {
    :global([data-glass-popup]:not([data-glass-off])[data-ending-style] > [data-glass-hold]) {
      animation: none;
    }
  }
</style>
