<script lang="ts">
// GlassButtonGroupItem — one action of a GlassButtonGroup: a plain button or link in the group's glass.
// Svelte port of bilalgursen/liquid-glass (MIT).

import type { Snippet } from 'svelte'
import GlassReveal from './GlassReveal.svelte'
import GlassSwap from './GlassSwap.svelte'
import { getGroupContext, getToolbarContext, type GlassButtonGroupSize } from './button-group-context'
import { followGlass } from './follow'

export type GlassButtonGroupItemProps = {
  children?: Snippet
  /**
   * The item's word, for an item that is an icon: under the pointer or with the keyboard's focus
   * on it the word comes in beside the icon, and goes again after; under a finger it stays a
   * moment. It is the item's `aria-label` too, unless you give one. `--glass-open: 1` on the
   * item keeps the word shown.
   */
  reveal?: string
  disabled?: boolean
  type?: 'button' | 'submit' | 'reset'
  href?: string
  class?: string
  style?: string
  onclick?: (event: MouseEvent) => unknown
  onpointerenter?: (event: PointerEvent) => void
  onpointerleave?: (event: PointerEvent) => void
  onfocus?: (event: FocusEvent) => void
  onblur?: (event: FocusEvent) => void
  [key: string]: unknown
}

// An item's padding at each end (px), matching glass.css: an item with `reveal` goes between 0 and this.
const pads: Record<GlassButtonGroupSize, number> = { sm: 12, md: 14, lg: 18 }
// The space between an item's icon and its word (px), matching glass.css.
const gaps: Record<GlassButtonGroupSize, number> = { sm: 6, md: 8, lg: 8 }
// How long a word a finger brought stays after the finger has lifted (ms).
const TOUCH_HOLD = 1200

let {
  children,
  reveal,
  disabled = false,
  type = 'button',
  href,
  class: className = '',
  style,
  onclick,
  onpointerenter,
  onpointerleave,
  onfocus,
  onblur,
  ...rest
}: GlassButtonGroupItemProps = $props()

const group = getGroupContext()
const toolbar = getToolbarContext()

const size = $derived(group?.size ?? 'md')
const isDisabled = $derived((group?.disabled ?? false) || disabled)
const opening = $derived(reveal !== undefined)

let itemEl = $state<HTMLElement | undefined>()
let open = $state(false)
let closing = 0

$effect(() => () => clearTimeout(closing))

$effect(() => {
  const el = itemEl
  if (!el || !toolbar) return
  return toolbar.registerItem(el, () => isDisabled)
})

function turn(el: Element, next: boolean, after = 0) {
  clearTimeout(closing)
  const go = () => {
    open = next
    followGlass(el.closest('[role="toolbar"]') ?? el.closest('[data-glass-host]') ?? el)
  }
  if (after) closing = window.setTimeout(go, after)
  else go()
}

function handlePointerEnter(event: PointerEvent) {
  onpointerenter?.(event)
  if (opening && !isDisabled) {
    turn(event.currentTarget as Element, true)
  }
}

function handlePointerLeave(event: PointerEvent) {
  onpointerleave?.(event)
  if (opening) {
    turn(event.currentTarget as Element, false, event.pointerType === 'touch' ? TOUCH_HOLD : 0)
  }
}

function handleFocus(event: FocusEvent) {
  onfocus?.(event)
  const el = event.currentTarget as HTMLElement
  toolbar?.setActive(el)
  if (opening && !isDisabled && el.matches(':focus-visible')) {
    turn(el, true)
  }
}

function handleBlur(event: FocusEvent) {
  onblur?.(event)
  if (opening) {
    turn(event.currentTarget as Element, false)
  }
}

function handleClick(event: MouseEvent) {
  if (isDisabled) {
    event.preventDefault()
    return
  }
  onclick?.(event)
}

const tabIndex = $derived(toolbar ? toolbar.getTabIndex(itemEl) : undefined)
const itemClasses = $derived(`lg-group__item ${opening ? 'lg-group__item--reveal' : ''} ${className}`.trim())
const itemStyle = $derived(
  opening
    ? `--glass-gap:${gaps[size]}px;padding-inline:calc(${pads[size]}px * max(var(--glass-open, 0), ${open ? 1 : 0}));${style ?? ''}`
    : style,
)
const ariaLabel = $derived(
  (rest['aria-label'] as string | undefined) ?? (opening ? reveal : undefined),
)
</script>

{#snippet face()}
  {#if opening}
    <GlassReveal word={reveal ?? ''} shown={open} keep>
      {@render children?.()}
    </GlassReveal>
  {:else}
    <GlassSwap>{@render children?.()}</GlassSwap>
  {/if}
{/snippet}

{#if href !== undefined}
  <a
    bind:this={itemEl}
    href={isDisabled ? undefined : href}
    class={itemClasses}
    style={itemStyle}
    tabindex={tabIndex}
    aria-disabled={isDisabled || undefined}
    aria-label={ariaLabel}
    onpointerenter={handlePointerEnter}
    onpointerleave={handlePointerLeave}
    onfocus={handleFocus}
    onblur={handleBlur}
    onclick={handleClick}
    {...rest}
  >
    {@render face()}
  </a>
{:else}
  <button
    bind:this={itemEl}
    {type}
    class={itemClasses}
    style={itemStyle}
    tabindex={tabIndex}
    disabled={toolbar ? undefined : isDisabled}
    aria-disabled={toolbar && isDisabled ? 'true' : undefined}
    aria-label={ariaLabel}
    onpointerenter={handlePointerEnter}
    onpointerleave={handlePointerLeave}
    onfocus={handleFocus}
    onblur={handleBlur}
    onclick={handleClick}
    {...rest}
  >
    {@render face()}
  </button>
{/if}

<style>
  .lg-group__item:focus-visible {
    box-shadow: 0 0 0 2px #3291ff;
  }

  .lg-group__item[aria-disabled='true'] {
    cursor: not-allowed;
    opacity: 0.4;
  }

  .lg-group__item--reveal {
    transition: padding 320ms cubic-bezier(0.4, 0, 0.6, 1);
  }

  @media (prefers-reduced-motion: reduce) {
    .lg-group__item--reveal {
      transition: none;
    }
  }
</style>
