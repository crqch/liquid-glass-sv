<script lang="ts">
// GlassReveal — an icon that opens into its word, and back.
// Svelte port of bilalgursen/liquid-glass (MIT).
// - `keep`: the icon stays where it is and the word comes in beside it, out of nothing.
//   `--glass-open: 1` on any ancestor keeps the word shown whatever `shown` says.
// - Otherwise the word takes the icon's place: the two lie one over the other at the
//   button's leading edge and fade through each other.

import { untrack, type Snippet } from 'svelte'

export type GlassRevealProps = {
  word: string
  shown: boolean
  keep?: boolean
  children?: Snippet
}

let { word, shown, keep = false, children }: GlassRevealProps = $props()

let textEl = $state<HTMLSpanElement | undefined>()
let markEl = $state<HTMLSpanElement | undefined>()
let wide = $state<{ word: number; icon: number } | undefined>()

$effect(() => {
  void keep
  const a = textEl
  const b = markEl
  if (!a) return

  // Measure the style's width, not getBoundingClientRect: a pressed button is scaled.
  const measure = () => {
    const wordW = parseFloat(getComputedStyle(a).width)
    const iconW = b ? parseFloat(getComputedStyle(b).width) : 0
    if (wordW > 0 && (iconW > 0 || !b)) {
      const prev = untrack(() => wide)
      if (!prev || prev.word !== wordW || prev.icon !== iconW) {
        wide = { word: wordW, icon: iconW }
      }
    }
  }

  measure()
  const watch = new ResizeObserver(measure)
  watch.observe(a)
  if (b) watch.observe(b)
  return () => watch.disconnect()
})

const open = $derived(`max(var(--glass-open, 0), ${shown ? 1 : 0})`)
</script>

{#if keep}
  <span class="lg-reveal-keep">
    {@render children?.()}
    <span
      aria-hidden={!shown}
      class="lg-reveal-keep-wrap lg-reveal-ease"
      style:width={wide ? `calc(${wide.word}px * ${open})` : undefined}
      style:max-width={wide ? undefined : `calc(999px * ${open})`}
      style:opacity={open}
    >
      <span bind:this={textEl} class="lg-reveal-keep-word">
        {word}
      </span>
    </span>
  </span>
{:else}
  <span
    class="lg-reveal-grid lg-reveal-ease"
    style:width={wide ? `${shown ? wide.word : wide.icon}px` : undefined}
  >
    <span
      aria-hidden={!shown}
      class="lg-reveal-slot lg-reveal-ease"
      class:lg-reveal-unseen={!wide && !shown}
      style:opacity={shown ? 1 : 0}
    >
      <span bind:this={textEl} class="lg-reveal-word">
        {word}
      </span>
    </span>
    <span
      bind:this={markEl}
      aria-hidden={shown}
      class="lg-reveal-mark lg-reveal-ease"
      style:opacity={shown ? 0 : 1}
    >
      {@render children?.()}
    </span>
  </span>
{/if}

<style>
  .lg-reveal-ease {
    transition-duration: 320ms;
    transition-timing-function: cubic-bezier(0.4, 0, 0.6, 1);
  }

  @media (prefers-reduced-motion: reduce) {
    .lg-reveal-ease {
      transition: none;
    }
  }

  .lg-reveal-keep {
    display: inline-flex;
    align-items: center;
  }

  .lg-reveal-keep-wrap {
    display: block;
    overflow: hidden;
    interpolate-size: numeric-only;
    transition-property: width, opacity;
  }

  .lg-reveal-keep-word {
    display: block;
    width: max-content;
    padding-inline-start: var(--glass-gap, 0.5em);
    white-space: nowrap;
  }

  .lg-reveal-grid {
    position: relative;
    display: grid;
    align-items: center;
    overflow: hidden;
    interpolate-size: numeric-only;
    transition-property: width;
  }

  .lg-reveal-slot {
    display: block;
    grid-column-start: 1;
    grid-row-start: 1;
    transition-property: opacity;
  }

  .lg-reveal-unseen {
    width: 0;
  }

  .lg-reveal-word {
    display: block;
    width: max-content;
    white-space: nowrap;
  }

  .lg-reveal-mark {
    display: flex;
    width: max-content;
    align-items: center;
    justify-self: start;
    grid-column-start: 1;
    grid-row-start: 1;
    transition-property: opacity;
  }
</style>
