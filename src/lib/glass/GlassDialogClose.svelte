<script lang="ts">
// GlassDialogClose — an action in a GlassDialog. It closes the dialog when pressed (unless it
// submits the form it sits in, which closes through the form), and takes the pane's tone:
// `quiet` (Cancel), `solid` (the main action, Apple's blue) or `destructive` (red words on the
// soft button). Not glass: the pane is the glass; a glass button inside it would sample the
// dialog's own surface and change colour with whatever lies under the pane.
// Svelte 5 port of bilalgursen/liquid-glass (MIT).

import type { Snippet } from 'svelte'
import { getGlassDialog } from './glass-dialog-context'

export type GlassDialogCloseProps = {
  variant?: 'quiet' | 'solid' | 'destructive'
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
}: GlassDialogCloseProps = $props()

const dialog = getGlassDialog()

function handleClick(event: MouseEvent) {
  onclick?.(event)
  // A submit button closes through its form, so an invalid form keeps the dialog open.
  if (type !== 'submit') dialog?.close()
}
</script>

<button
  {type}
  data-variant={variant}
  {disabled}
  onclick={handleClick}
  class="lg-dialog-close {className}"
  {...rest}
>
  {@render children?.()}
</button>

<style>
  .lg-dialog-close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    height: 3rem;
    flex-shrink: 0;
    border: 0;
    border-radius: 9999px;
    padding: 0 1.25rem;
    background: color-mix(in srgb, currentColor 10%, transparent);
    color: inherit;
    font-family: inherit;
    font-size: 0.9375rem;
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
    outline: none;
    user-select: none;
    transition:
      background-color 150ms cubic-bezier(0.23, 1, 0.32, 1),
      scale 150ms cubic-bezier(0.23, 1, 0.32, 1);
  }

  .lg-dialog-close:hover {
    background: color-mix(in srgb, currentColor 15%, transparent);
  }

  .lg-dialog-close:active {
    scale: 0.97;
  }

  .lg-dialog-close:focus-visible {
    outline: 2px solid #3291ff;
    outline-offset: 2px;
  }

  .lg-dialog-close:disabled {
    cursor: not-allowed;
    opacity: 0.4;
  }

  .lg-dialog-close[data-variant='solid'] {
    background: #0088ff;
    color: #fff;
  }

  .lg-dialog-close[data-variant='solid']:hover {
    background: #0088ff;
    filter: brightness(0.95);
  }

  .lg-dialog-close[data-variant='destructive'] {
    background: rgb(23 23 23 / 0.1);
    color: #ff383c;
  }

  .lg-dialog-close[data-variant='destructive']:hover {
    background: rgb(23 23 23 / 0.15);
  }

  :global(:is(.dark, [data-theme='dark']) .lg-dialog-close[data-variant='solid']) {
    background: #0091ff;
  }

  :global(:is(.dark, [data-theme='dark']) .lg-dialog-close[data-variant='destructive']) {
    background: rgb(255 255 255 / 0.1);
    color: #ff4245;
  }

  :global(:is(.dark, [data-theme='dark']) .lg-dialog-close[data-variant='destructive']:hover) {
    background: rgb(255 255 255 / 0.15);
  }

  :global(.lg-dialog-close svg) {
    width: 1rem;
    height: 1rem;
    flex-shrink: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    .lg-dialog-close {
      transition: none;
    }

    .lg-dialog-close:active {
      scale: 1;
    }
  }
</style>
