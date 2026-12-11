<script lang="ts">
// GlassPopupAnchor — the anchor's share of the liquid-glass popup.
// Put it as the first child of a `[data-glass-host]` control, or wrap children directly.
// Svelte 5 port of bilalgursen/liquid-glass (MIT).

import { untrack, type Snippet } from 'svelte'
import { getPopupContext, type GlassPopup } from './glass-popup-context'

export type GlassPopupAnchorProps = {
  /** Popup controller from `createGlassPopup(...)`. Falls back to `getPopupContext()` if omitted. */
  popup?: GlassPopup
  /** Optional children; when provided, renders a `[data-glass-host][data-glass-anchor]` wrapper. */
  children?: Snippet
  class?: string
  style?: string
  [key: string]: unknown
}

let { popup, children, class: className = '', style, ...rest }: GlassPopupAnchorProps = $props()

const ctxPopup = getPopupContext()
const activePopup = $derived(popup ?? ctxPopup)

let canvasEl = $state<HTMLCanvasElement | undefined>()
let wrapperEl = $state<HTMLSpanElement | undefined>()

$effect(() => {
  const p = activePopup
  const canvas = canvasEl
  const wrapper = wrapperEl
  if (!p || !canvas) return
  return untrack(() => p.setTrigger(canvas, wrapper ?? null))
})
</script>

{#if children}
  <span bind:this={wrapperEl} data-glass-host="" data-glass-anchor="" class="lg-popup-anchor {className}" {style} {...rest}>
    <canvas bind:this={canvasEl} aria-hidden="true" class="lg-popup-canvas"></canvas>
    {@render children()}
  </span>
{:else}
  <canvas bind:this={canvasEl} aria-hidden="true" class="lg-popup-canvas"></canvas>
{/if}

<style>
  .lg-popup-anchor {
    display: inline-flex;
    position: relative;
    isolation: isolate;
  }

  .lg-popup-canvas {
    position: absolute;
    z-index: -1;
    max-width: none;
    pointer-events: none;
    width: 0;
    height: 0;
  }

  :global([data-glass-anchor] > :not(canvas)) {
    translate: 0 var(--glass-sway-y, 0px);
    scale: var(--glass-sway-sx, 1) var(--glass-sway-sy, 1);
    filter: var(--glass-lit, none);
  }

  :global([data-glass-anchor][data-glass-morphing] > :not(canvas)) {
    filter: var(--glass-lit, ) blur(var(--glass-label-blur, 0px)) opacity(var(--glass-label, 1));
  }

  :global([data-glass-anchor][data-glass-label='in'] :is([data-glass-char], svg)) {
    animation: glass-char var(--glass-letter-time, 0.4s) var(--glass-letter-ease, ease-out) both;
    animation-delay: calc(var(--glass-at, 0s) + var(--glass-c, 0) * 0.01s);
  }

  :global([data-glass-anchor][data-glass-morphing] :is([data-glass-char], svg)) {
    opacity: 0;
  }

  @keyframes -global-glass-char {
    from {
      opacity: 0;
      filter: blur(10px) brightness(0);
    }
    to {
      opacity: 1;
      filter: blur(0) brightness(1);
    }
  }

  @keyframes -global-glass-char-fade {
    from {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    :global([data-glass-anchor]:not([data-glass-label='in']) :is([data-glass-char], svg)) {
      opacity: 1 !important;
      animation: none !important;
    }

    :global([data-glass-anchor][data-glass-label='in'] :is([data-glass-char], svg)) {
      animation: glass-char-fade 0.15s ease-out both !important;
    }
  }
</style>
