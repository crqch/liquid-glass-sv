<script lang="ts">
// GlassButton — a button made of liquid glass. It swells under the pointer and grows when
// pressed. A pointer that holds it and drags away pulls it after itself, stretched like gel.
// Svelte port of bilalgursen/liquid-glass (MIT).
//
//   <GlassButton>Get started</GlassButton>
//   <GlassButton material="tinted" class="bg-sky-500 text-white">Save</GlassButton>
//   <GlassButton href="/docs">Read the docs</GlassButton>

import type { Snippet } from 'svelte'
import GlassLayer, { type GlassMaterial } from './GlassLayer.svelte'
import GlassSwap from './GlassSwap.svelte'

export type GlassButtonSize = 'sm' | 'md' | 'lg' | 'xl'

export type GlassButtonProps = {
  children?: Snippet
  /** Glass look. Default `clear`. */
  material?: GlassMaterial
  size?: GlassButtonSize
  /** An icon element, e.g. a snippet with an SVG. */
  icon?: Snippet
  iconPosition?: 'start' | 'end'
  /** Clear glass: how much tint covers the backdrop (0–1). */
  tint?: number
  /** Hold and drag: the button follows the pointer a little way and swings back. Default `true`. */
  pull?: boolean
  /** `quick`: changed labels come in over 250 ms instead of about 400. */
  tempo?: 'default' | 'quick'
  /** Render a link instead of a button. */
  href?: string
  disabled?: boolean
  type?: 'button' | 'submit' | 'reset'
  class?: string
  /** Return a promise to stay pending (and announced) until it settles. */
  onclick?: (event: MouseEvent) => unknown
  [key: string]: unknown
}

let {
  children,
  material = 'clear',
  size = 'md',
  icon,
  iconPosition = 'end',
  tint,
  pull = true,
  tempo,
  href,
  disabled = false,
  type = 'button',
  class: className = '',
  onclick,
  ...rest
}: GlassButtonProps = $props()

let pending = $state(false)
const hasOwnCorners = $derived(/(^|\s)!?rounded-/.test(className))
const classes = $derived(
  `lg-btn ${hasOwnCorners ? '' : 'lg-btn--pill'} ${material === 'clear' ? 'lg-glass-fallback' : ''} ${className}`,
)

async function handleClick(event: MouseEvent) {
  if (pending || disabled) {
    event.preventDefault()
    return
  }
  const result = onclick?.(event)
  if (result && typeof (result as Promise<unknown>).then === 'function') {
    pending = true
    try {
      await result
    } finally {
      pending = false
    }
  }
}
</script>

{#snippet content()}
  <GlassLayer {material} {tint} {pull} />
  {#if icon && iconPosition === 'start'}
    <span class="lg-icon"><GlassSwap>{@render icon()}</GlassSwap></span>
  {/if}
  <GlassSwap>{@render children?.()}</GlassSwap>
  {#if icon && iconPosition === 'end'}
    <span class="lg-icon"><GlassSwap>{@render icon()}</GlassSwap></span>
  {/if}
{/snippet}

{#if href}
  <a
    data-glass-host=""
    data-material={material}
    data-size={size}
    data-glass-tempo={tempo}
    {href}
    class={classes}
    aria-disabled={disabled || pending || undefined}
    aria-busy={pending || undefined}
    onclick={handleClick}
    {...rest}
  >
    {@render content()}
  </a>
{:else}
  <button
    data-glass-host=""
    data-material={material}
    data-size={size}
    data-glass-tempo={tempo}
    {type}
    {disabled}
    class={classes}
    aria-disabled={pending || undefined}
    aria-busy={pending || undefined}
    onclick={handleClick}
    {...rest}
  >
    {@render content()}
  </button>
{/if}
