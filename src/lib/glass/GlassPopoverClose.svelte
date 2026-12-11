<script lang="ts">
// GlassPopoverClose — a choice in a GlassPopover. It closes the popover when pressed (the
// click also runs), and takes the surface's own tone: `quiet` is a soft translucent pill,
// `solid` the main action. Not glass: a glass inside the popover's glass would draw the same
// surface twice (upstream React makes the same distinction for its compact buttons).
// Svelte 5 port of bilalgursen/liquid-glass (MIT).

import type { Snippet } from 'svelte'
import { getGlassPopover } from './glass-popover-context'

export type GlassPopoverCloseProps = {
  /** `quiet`: a soft pill in the popover's own tone. `solid`: the main action. */
  variant?: 'quiet' | 'solid'
  children?: Snippet
  onclick?: (event: MouseEvent) => unknown
  disabled?: boolean
  type?: 'button' | 'submit' | 'reset'
  class?: string
  [key: string]: unknown
}

let {
  variant = 'quiet',
  children,
  onclick,
  disabled = false,
  type = 'button',
  class: className = '',
  ...rest
}: GlassPopoverCloseProps = $props()

const popover = getGlassPopover()

function handleClick(event: MouseEvent) {
  onclick?.(event)
  popover?.close()
}
</script>

<button
  {type}
  data-variant={variant}
  data-glass-pick=""
  {disabled}
  onclick={handleClick}
  class="lg-popover-close {className}"
  {...rest}
>
  {@render children?.()}
</button>

<style>
  .lg-popover-close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    height: 2.5rem;
    flex-shrink: 0;
    border: 0;
    border-radius: 9999px;
    padding: 0 1.25rem;
    background: color-mix(in srgb, currentColor 10%, transparent);
    color: inherit;
    font-family: inherit;
    font-size: 0.875rem;
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
    outline: none;
    user-select: none;
    transition:
      background-color 150ms cubic-bezier(0.23, 1, 0.32, 1),
      scale 150ms cubic-bezier(0.23, 1, 0.32, 1);
  }

  .lg-popover-close:hover {
    background: color-mix(in srgb, currentColor 15%, transparent);
  }

  .lg-popover-close:active {
    scale: 0.97;
  }

  .lg-popover-close:focus-visible {
    outline: 2px solid #3291ff;
    outline-offset: 2px;
  }

  .lg-popover-close:disabled {
    cursor: not-allowed;
    opacity: 0.4;
  }

  .lg-popover-close[data-variant='solid'] {
    background: #171717;
    color: #fff;
  }

  .lg-popover-close[data-variant='solid']:hover {
    background: #262626;
  }

  :global(:is(.dark, [data-theme='dark']) .lg-popover-close[data-variant='solid']) {
    background: #fff;
    color: #171717;
  }

  :global(:is(.dark, [data-theme='dark']) .lg-popover-close[data-variant='solid']:hover) {
    background: #e5e5e5;
  }

  :global(.lg-popover-close svg) {
    width: 1rem;
    height: 1rem;
    flex-shrink: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    .lg-popover-close {
      transition: none;
    }

    .lg-popover-close:active {
      scale: 1;
    }
  }
</style>
