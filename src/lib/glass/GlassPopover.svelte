<script lang="ts">
// GlassPopover — a small surface its button unfolds into, right where the button is.
// Svelte 5 port of bilalgursen/liquid-glass (MIT).

import { untrack, type Snippet } from 'svelte'
import type { GlassTempo } from './engine'
import type { GlassMaterial } from './GlassLayer.svelte'
import GlassPopupAnchor from './GlassPopupAnchor.svelte'
import GlassPopupSurface from './GlassPopupSurface.svelte'
import GlassPopupText from './GlassPopupText.svelte'
import { setGlassPopover } from './glass-popover-context'
import {
  createGlassPopup,
  type GlassPopupAlign,
  type GlassPopupFrom,
  type GlassPopupOpening,
  type GlassPopupSide,
} from './glass-popup-context'

export type GlassPopoverProps = {
  /** Controlled or bindable open state. */
  open?: boolean
  /** Called when open state changes. */
  onOpenChange?: (open: boolean) => void
  /** How the surface opens from the anchor (default `'morph'`). */
  opening?: GlassPopupOpening
  /** With `opening: 'morph'`, which way the popover comes into place (default `'bottom'`). */
  from?: GlassPopupFrom
  /** Preferred side relative to the anchor (default `'bottom'`). */
  side?: GlassPopupSide
  /** Alignment along the cross-axis (default `'center'`). */
  align?: GlassPopupAlign
  /** Distance from the anchor in px (default `0` for `'morph'`, `8` otherwise). */
  sideOffset?: number
  /** Cross-axis offset in px (default `0`). */
  alignOffset?: number
  /** Animation tempo (`'default' | 'quick'`). */
  tempo?: GlassTempo
  /** Glass look (default `'clear'`). */
  material?: GlassMaterial
  /** Clear glass: how much tint covers the backdrop (0–1). */
  tint?: number
  /** Title text or snippet rendered as `<h2>`. */
  title?: string | Snippet
  /** Description text or snippet rendered as `<p>`. */
  description?: string | Snippet
  /** Default trigger button label when `trigger` snippet is omitted. */
  triggerLabel?: string
  /** Icon before the default trigger's label. Ignored with a custom `trigger`. */
  triggerIcon?: Snippet
  /** Disable the default trigger button. */
  disabled?: boolean
  /** Accessible label when no `title` is provided. */
  'aria-label'?: string
  /** Custom trigger snippet; receives `{ open, close, toggle, isOpen }`. */
  trigger?: Snippet<[{ open: () => void; close: () => void; toggle: () => void; isOpen: boolean }]>
  /** Popover body content; receives `{ close }`. */
  children?: Snippet<[{ close: () => void }]>
  class?: string
  triggerClass?: string
  style?: string
  [key: string]: unknown
}

let {
  open = $bindable(false),
  onOpenChange,
  opening = 'morph',
  from = 'bottom',
  side = 'bottom',
  align = 'center',
  sideOffset,
  alignOffset = 0,
  tempo,
  material = 'clear',
  tint,
  title,
  description,
  triggerLabel = 'Open',
  triggerIcon,
  disabled = false,
  'aria-label': ariaLabel,
  trigger,
  children,
  class: className = '',
  triggerClass = '',
  style,
  ...rest
}: GlassPopoverProps = $props()

const uid = $props.id()
const panelId = `lg-popover-${uid}`
const titleId = `lg-popover-title-${uid}`
const descId = `lg-popover-desc-${uid}`

const resolvedSideOffset = $derived(sideOffset ?? (opening === 'morph' ? 0 : 8))

const popup = createGlassPopup({
  open: untrack(() => open),
  opening: untrack(() => opening),
  from: untrack(() => from),
  side: untrack(() => side),
  align: untrack(() => align),
  sideOffset: untrack(() => resolvedSideOffset),
  alignOffset: untrack(() => alignOffset),
  tempo: untrack(() => tempo),
  onOpenChange: (next) => {
    open = next
    onOpenChange?.(next)
  },
})

setGlassPopover({ close: popup.close })

$effect(() => {
  const isOpen = open
  untrack(() => {
    if (popup.open !== isOpen) {
      popup.setOpen(isOpen)
    }
  })
})

$effect(() => {
  popup.setPlacement({
    side,
    align,
    sideOffset: resolvedSideOffset,
    alignOffset,
  })
})

$effect(() => {
  popup.setTempo(tempo)
})

const triggerStyle = $derived(
  tint !== undefined ? `--lg-popup-tint:${Math.min(1, Math.max(0, tint))};` : undefined,
)

const surfaceStyle = $derived(
  `--lg-popup-padding: 1rem; --lg-popup-radius: 1.625rem;${
    tint !== undefined ? `--lg-popup-tint:${Math.min(1, Math.max(0, tint))};` : ''
  }${style ?? ''}`,
)
</script>

{#if trigger}
  <GlassPopupAnchor
    {popup}
    data-material={material}
    data-glass-fill={material === 'tinted' ? '' : undefined}
    style={triggerStyle}
  >
    {@render trigger({
      open: popup.openPopup,
      close: popup.close,
      toggle: popup.toggle,
      isOpen: popup.open,
    })}
  </GlassPopupAnchor>
{:else}
  <button
    type="button"
    data-glass-host=""
    data-material={material}
    data-glass-fill={material === 'tinted' ? '' : undefined}
    class="lg-popover-trigger {triggerClass}"
    style={triggerStyle}
    {disabled}
    aria-haspopup="dialog"
    aria-expanded={popup.open}
    aria-controls={panelId}
    onclick={() => popup.toggle()}
  >
    <GlassPopupAnchor {popup} />
    <span class="lg-popover-trigger__label">
      {#if triggerIcon}
        <span class="lg-popover-trigger__icon">{@render triggerIcon()}</span>
      {/if}
      {#if opening === 'morph'}
        <GlassPopupText text={triggerLabel} />
      {:else}
        {triggerLabel}
      {/if}
    </span>
  </button>
{/if}

<GlassPopupSurface
  {popup}
  id={panelId}
  role="dialog"
  aria-modal="false"
  aria-labelledby={title ? titleId : undefined}
  aria-describedby={description ? descId : undefined}
  aria-label={!title ? ariaLabel : undefined}
  tabindex={-1}
  data-material={material}
  class="lg-popover-surface {className}"
  style={surfaceStyle}
  {...rest}
>
  <div data-glass-list="" class="lg-popover-body">
    {#if title}
      <h2 id={titleId} class="lg-popover-title">
        {#if typeof title === 'string'}
          {title}
        {:else}
          {@render title()}
        {/if}
      </h2>
    {/if}
    {#if description}
      <p id={descId} class="lg-popover-description">
        {#if typeof description === 'string'}
          {description}
        {:else}
          {@render description()}
        {/if}
      </p>
    {/if}
    {@render children?.({ close: popup.close })}
  </div>
</GlassPopupSurface>

<style>
  .lg-popover-trigger {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    height: 3rem;
    flex-shrink: 0;
    padding: 0 1.25rem;
    border-radius: 9999px;
    border: 1px solid rgb(0 0 0 / 0.1);
    background: rgb(255 255 255 / 0.6);
    color: #171717;
    font-size: 0.9375rem;
    font-weight: 500;
    white-space: nowrap;
    cursor: pointer;
    outline: none;
    user-select: none;
  }

  .lg-popover-trigger:focus-visible {
    box-shadow: 0 0 0 2px #fff, 0 0 0 4px #3291ff;
  }

  .lg-popover-trigger:disabled {
    cursor: not-allowed;
    opacity: 0.4;
  }

  :global(.lg-popover-trigger[data-glass-tone='dark']) {
    color: #fff;
  }

  :global(.lg-popover-trigger[data-glass-tone='light']) {
    color: #171717;
  }

  .lg-popover-trigger__label {
    display: inline-flex;
    align-items: center;
    gap: inherit;
  }

  .lg-popover-trigger__icon {
    display: inline-flex;
    flex-shrink: 0;
  }

  :global(.lg-popover-trigger__icon svg) {
    width: 1rem;
    height: 1rem;
  }

  :global(:is(.dark, [data-theme='dark'])) .lg-popover-trigger {
    border-color: rgb(255 255 255 / 0.15);
    background: rgb(255 255 255 / 0.1);
    color: #fff;
  }

  :global(.lg-popover-surface) {
    width: 18rem;
    max-width: calc(100vw - 1rem);
    border-radius: 1.625rem;
    padding: 1rem;
    font-size: 0.9375rem;
    color: #171717;
  }

  :global(.lg-popover-surface[data-glass-tone='dark']) {
    color: #fff;
  }

  :global(.lg-popover-surface[data-glass-tone='light']) {
    color: #171717;
  }

  .lg-popover-body {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .lg-popover-title {
    margin: 0;
    padding: 0 0.25rem;
    font-size: 1rem;
    font-weight: 600;
    letter-spacing: -0.015em;
    line-height: 1.3;
  }

  .lg-popover-description {
    margin: -0.375rem 0 0;
    padding: 0 0.25rem;
    font-size: 0.875rem;
    line-height: 1.5;
    opacity: 0.7;
  }
</style>
