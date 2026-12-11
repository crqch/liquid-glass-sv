<script lang="ts">
// GlassSwap — the one way a label or an icon changes inside glass: it rises in out of a soft
// blur. (The original React kit splits plain text into letters; with Svelte snippets the
// content is opaque, so the whole block animates.)

import type { Snippet } from 'svelte'

let { children }: { children?: Snippet } = $props()

let host: HTMLSpanElement | undefined
let last = ''

$effect(() => {
  const el = host
  if (!el) return
  last = el.textContent ?? ''
  const mo = new MutationObserver(() => {
    const text = el.textContent ?? ''
    if (text === last) return
    last = text
    el.removeAttribute('data-glass-in')
    // Reflow, so the animation can start again.
    void el.offsetWidth
    el.setAttribute('data-glass-in', '')
  })
  mo.observe(el, { childList: true, characterData: true, subtree: true })
  return () => mo.disconnect()
})
</script>

<span bind:this={host} class="lg-swap" style="display:inline-flex;align-items:center">
  {@render children?.()}
</span>
