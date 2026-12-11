<script lang="ts">
// GlassPopupText — the label of a morphing control, coming back letter by letter the moment
// the surface is back in, with the control's swell. Read aloud as one string.
// Svelte 5 port of bilalgursen/liquid-glass (MIT).

import type { Snippet } from 'svelte'

export type GlassPopupTextProps = {
  /** Text to animate character-by-character. */
  text?: string
  /** Delay before the letter reveal starts, in seconds (default `0`). */
  delay?: number
  class?: string
  style?: string
  children?: Snippet
}

let { text, delay = 0, class: className = '', style, children }: GlassPopupTextProps = $props()

const chars = $derived(text !== undefined ? Array.from(text) : [])
</script>

<span class={className} {style}>
  {#if text !== undefined}
    <span class="lg-sr-only">{text}</span>
    <span aria-hidden="true" style:--glass-at="{delay}s">
      {#each chars as char, i (i)}
        <span data-glass-char="" style:--glass-c={i}>{char}</span>
      {/each}
    </span>
  {:else}
    <span style:--glass-at="{delay}s">
      <span data-glass-char="" style:--glass-c={0}>
        {@render children?.()}
      </span>
    </span>
  {/if}
</span>
