<script lang="ts">
// GlassMenu — a menu its button grows into, or a standalone glass menu.
// Svelte 5 port of bilalgursen/liquid-glass (MIT).

import { tick, untrack, type Snippet } from 'svelte'
import type { GlassTempo } from './engine'
import GlassLayer, { type GlassMaterial } from './GlassLayer.svelte'
import GlassPopupAnchor from './GlassPopupAnchor.svelte'
import GlassPopupSurface from './GlassPopupSurface.svelte'
import {
  createGlassPopup,
  SURFACE_CARD,
  type GlassPopupAlign,
  type GlassPopupOpening,
  type GlassPopupSide,
} from './glass-popup-context'

export type GlassMenuItem = {
  id?: string
  label?: string
  icon?: Snippet | string
  shortcut?: string
  disabled?: boolean
  destructive?: boolean
  separator?: boolean
  onSelect?: () => void
}

export type GlassMenuProps = {
  /** Menu items array. */
  items?: GlassMenuItem[]
  /** Optional custom menu content; receives `{ close }`. */
  children?: Snippet<[{ close: () => void }]>
  /** Controlled or bindable open state (popup mode). */
  open?: boolean
  /** Called when open state changes. */
  onOpenChange?: (open: boolean) => void
  /** Render as a standalone glass menu without a trigger/popup wrapper. */
  standalone?: boolean
  /** How the surface opens from the anchor (default `'grow'`). */
  opening?: GlassPopupOpening
  /** Preferred side relative to the anchor (default `'bottom'`). */
  side?: GlassPopupSide
  /** Alignment along the cross-axis (default `'start'`). */
  align?: GlassPopupAlign
  /** Distance from the anchor in px (default `8`). */
  sideOffset?: number
  /** Cross-axis offset in px (default `0`). */
  alignOffset?: number
  /** Animation tempo (`'default' | 'quick'`). */
  tempo?: GlassTempo
  /** Glass look (default `'clear'`). */
  material?: GlassMaterial
  /** Clear glass: how much tint covers the backdrop (0–1). */
  tint?: number
  /** Default trigger button label when `trigger` snippet is omitted. */
  triggerLabel?: string
  /** Disable the trigger button. */
  disabled?: boolean
  /** Accessible label for the menu. */
  'aria-label'?: string
  /** Custom trigger snippet; receives `{ open, close, toggle, isOpen }`. */
  trigger?: Snippet<[{ open: () => void; close: () => void; toggle: () => void; isOpen: boolean }]>
  class?: string
  triggerClass?: string
  style?: string
}

let {
  items = [],
  children,
  open = $bindable(false),
  onOpenChange,
  standalone = false,
  opening = 'grow',
  side = 'bottom',
  align = 'start',
  sideOffset = 8,
  alignOffset = 0,
  tempo,
  material = 'clear',
  tint,
  triggerLabel = 'Menu',
  disabled = false,
  'aria-label': ariaLabel,
  trigger,
  class: className = '',
  triggerClass = '',
  style,
}: GlassMenuProps = $props()

const uid = $props.id()
const menuId = `lg-menu-${uid}`

let triggerEl = $state<HTMLButtonElement | undefined>()
let menuEl = $state<HTMLDivElement | undefined>()
let highlightedIndex = $state(-1)

const popup = createGlassPopup({
  open: untrack(() => open),
  opening: untrack(() => opening),
  side: untrack(() => side),
  align: untrack(() => align),
  sideOffset: untrack(() => sideOffset),
  alignOffset: untrack(() => alignOffset),
  tempo: untrack(() => tempo),
  onOpenChange: (next) => {
    open = next
    onOpenChange?.(next)
  },
})

$effect(() => {
  if (standalone) return
  const isOpen = open
  untrack(() => {
    if (popup.open !== isOpen) {
      popup.setOpen(isOpen)
    }
  })
})

$effect(() => {
  popup.setPlacement({ side, align, sideOffset, alignOffset })
})

$effect(() => {
  popup.setTempo(tempo)
})

function isItemEnabled(item: GlassMenuItem): boolean {
  return !item.separator && !item.disabled
}

function getMenuItemElements(): HTMLElement[] {
  if (!menuEl) return []
  return Array.from(
    menuEl.querySelectorAll<HTMLElement>(
      '[role="menuitem"]:not([disabled]):not([data-disabled]):not([aria-disabled="true"])',
    ),
  )
}

function focusItemElement(el: HTMLElement | undefined) {
  el?.focus()
}

function findNextEnabledIndex(start: number, delta: 1 | -1): number {
  if (items.length === 0) return -1
  let idx = start
  for (let i = 0; i < items.length; i++) {
    idx = (idx + delta + items.length) % items.length
    if (isItemEnabled(items[idx])) return idx
  }
  return -1
}

function findFirstEnabledIndex(): number {
  return items.findIndex(isItemEnabled)
}

function findLastEnabledIndex(): number {
  for (let i = items.length - 1; i >= 0; i--) {
    if (isItemEnabled(items[i])) return i
  }
  return -1
}

async function openMenu(focusTarget: 'first' | 'last' = 'first') {
  if (disabled) return
  popup.openPopup()
  await tick()
  if (items.length > 0) {
    const idx = focusTarget === 'first' ? findFirstEnabledIndex() : findLastEnabledIndex()
    highlightedIndex = idx
    if (idx >= 0) {
      const el = menuEl?.querySelectorAll<HTMLElement>('[role="menuitem"]')[
        items.slice(0, idx + 1).filter((it) => !it.separator).length - 1
      ]
      focusItemElement(el)
    } else {
      menuEl?.focus()
    }
  } else {
    const els = getMenuItemElements()
    focusItemElement(focusTarget === 'first' ? els[0] : els[els.length - 1])
  }
}

function closeMenu(restoreFocus = false) {
  if (standalone) return
  popup.close()
  highlightedIndex = -1
  if (restoreFocus) triggerEl?.focus()
}

function activateItem(item: GlassMenuItem) {
  if (!isItemEnabled(item)) return
  item.onSelect?.()
  closeMenu(true)
}

function handleTriggerKeyDown(ev: KeyboardEvent) {
  if (disabled) return
  if (ev.key === 'ArrowDown' || ev.key === 'Enter' || ev.key === ' ') {
    ev.preventDefault()
    void openMenu('first')
  } else if (ev.key === 'ArrowUp') {
    ev.preventDefault()
    void openMenu('last')
  }
}

function handleMenuKeyDown(ev: KeyboardEvent) {
  if (items.length > 0) {
    switch (ev.key) {
      case 'ArrowDown': {
        ev.preventDefault()
        const next = highlightedIndex < 0 ? findFirstEnabledIndex() : findNextEnabledIndex(highlightedIndex, 1)
        if (next >= 0) {
          highlightedIndex = next
          const domIdx = items.slice(0, next + 1).filter((it) => !it.separator).length - 1
          focusItemElement(menuEl?.querySelectorAll<HTMLElement>('[role="menuitem"]')[domIdx])
        }
        return
      }
      case 'ArrowUp': {
        ev.preventDefault()
        const prev = highlightedIndex < 0 ? findLastEnabledIndex() : findNextEnabledIndex(highlightedIndex, -1)
        if (prev >= 0) {
          highlightedIndex = prev
          const domIdx = items.slice(0, prev + 1).filter((it) => !it.separator).length - 1
          focusItemElement(menuEl?.querySelectorAll<HTMLElement>('[role="menuitem"]')[domIdx])
        }
        return
      }
      case 'Home': {
        ev.preventDefault()
        const first = findFirstEnabledIndex()
        if (first >= 0) {
          highlightedIndex = first
          const domIdx = items.slice(0, first + 1).filter((it) => !it.separator).length - 1
          focusItemElement(menuEl?.querySelectorAll<HTMLElement>('[role="menuitem"]')[domIdx])
        }
        return
      }
      case 'End': {
        ev.preventDefault()
        const last = findLastEnabledIndex()
        if (last >= 0) {
          highlightedIndex = last
          const domIdx = items.slice(0, last + 1).filter((it) => !it.separator).length - 1
          focusItemElement(menuEl?.querySelectorAll<HTMLElement>('[role="menuitem"]')[domIdx])
        }
        return
      }
      case 'Enter':
      case ' ': {
        if (highlightedIndex >= 0 && items[highlightedIndex]) {
          ev.preventDefault()
          activateItem(items[highlightedIndex])
        }
        return
      }
      case 'Tab': {
        closeMenu(false)
        return
      }
    }
    return
  }

  // Fallback keyboard navigation for slotted children
  const els = getMenuItemElements()
  if (els.length === 0) return
  const current = els.indexOf(document.activeElement as HTMLElement)
  if (ev.key === 'ArrowDown') {
    ev.preventDefault()
    focusItemElement(els[(current + 1) % els.length])
  } else if (ev.key === 'ArrowUp') {
    ev.preventDefault()
    focusItemElement(els[(current - 1 + els.length) % els.length])
  } else if (ev.key === 'Home') {
    ev.preventDefault()
    focusItemElement(els[0])
  } else if (ev.key === 'End') {
    ev.preventDefault()
    focusItemElement(els[els.length - 1])
  } else if (ev.key === 'Tab') {
    closeMenu(false)
  }
}

const triggerStyle = $derived(
  tint !== undefined ? `--lg-popup-tint:${Math.min(1, Math.max(0, tint))};` : undefined,
)
</script>

{#snippet menuContent()}
  <div
    bind:this={menuEl}
    id={menuId}
    role="menu"
    tabindex={-1}
    aria-label={ariaLabel ?? triggerLabel}
    class="lg-menu-list"
    onkeydown={handleMenuKeyDown}
  >
    {#each items as item, i (item.id ?? i)}
      {#if item.separator}
        <div role="separator" data-glass-item="" style:--glass-i={i} class="lg-menu-separator"></div>
      {:else}
        <button
          type="button"
          role="menuitem"
          data-glass-item=""
          data-disabled={item.disabled ? '' : undefined}
          data-destructive={item.destructive ? '' : undefined}
          data-highlighted={highlightedIndex === i ? '' : undefined}
          aria-disabled={item.disabled || undefined}
          disabled={item.disabled}
          style:--glass-i={i}
          class="lg-menu-item"
          onpointerenter={() => {
            if (!item.disabled) highlightedIndex = i
          }}
          onfocus={() => {
            if (!item.disabled) highlightedIndex = i
          }}
          onclick={() => activateItem(item)}
        >
          {#if item.icon}
            <span class="lg-menu-item__icon" aria-hidden="true">
              {#if typeof item.icon === 'string'}
                {item.icon}
              {:else}
                {@render item.icon()}
              {/if}
            </span>
          {/if}
          <span class="lg-menu-item__label">{item.label ?? ''}</span>
          {#if item.shortcut}
            <span class="lg-menu-item__shortcut">{item.shortcut}</span>
          {/if}
        </button>
      {/if}
    {/each}
    {@render children?.({ close: () => closeMenu(true) })}
  </div>
{/snippet}

{#if standalone}
  <div
    data-glass-host=""
    data-material={material}
    class="lg-menu-standalone {material === 'clear' ? 'lg-glass-fallback' : ''} {className}"
    {style}
  >
    <GlassLayer
      {material}
      tint={tint ?? SURFACE_CARD.tint}
      blur={SURFACE_CARD.blur}
      swell={false}
      optics={SURFACE_CARD.optics}
    />
    {@render menuContent()}
  </div>
{:else}
  {#if trigger}
    <GlassPopupAnchor
      {popup}
      data-material={material}
      data-glass-fill={material === 'tinted' ? '' : undefined}
      style={triggerStyle}
    >
      {@render trigger({
        open: () => void openMenu('first'),
        close: () => closeMenu(false),
        toggle: () => (popup.open ? closeMenu(false) : void openMenu('first')),
        isOpen: popup.open,
      })}
    </GlassPopupAnchor>
  {:else}
    <button
      bind:this={triggerEl}
      type="button"
      data-glass-host=""
      data-material={material}
      data-glass-fill={material === 'tinted' ? '' : undefined}
      class="lg-menu-trigger {triggerClass}"
      style={triggerStyle}
      {disabled}
      aria-haspopup="menu"
      aria-expanded={popup.open}
      aria-controls={menuId}
      onclick={() => (popup.open ? closeMenu(false) : void openMenu('first'))}
      onkeydown={handleTriggerKeyDown}
    >
      <GlassPopupAnchor {popup} />
      <span class="lg-menu-trigger__label">{triggerLabel}</span>
    </button>
  {/if}

  <GlassPopupSurface {popup} data-material={material} class="lg-menu-surface {className}" {style}>
    {@render menuContent()}
  </GlassPopupSurface>
{/if}

<style>
  .lg-menu-trigger {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    height: 2.5rem;
    flex-shrink: 0;
    padding: 0 1.25rem;
    border-radius: 9999px;
    border: 1px solid rgb(0 0 0 / 0.1);
    background: rgb(255 255 255 / 0.6);
    color: #171717;
    font-size: 0.875rem;
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
    outline: none;
    user-select: none;
  }

  .lg-menu-trigger:focus-visible {
    box-shadow: 0 0 0 2px #fff, 0 0 0 4px #3291ff;
  }

  .lg-menu-trigger:disabled {
    cursor: not-allowed;
    opacity: 0.4;
  }

  :global(.lg-menu-trigger[data-glass-tone='dark']) {
    color: #fff;
  }

  :global(.lg-menu-trigger[data-glass-tone='light']) {
    color: #171717;
  }

  :global(:is(.dark, [data-theme='dark'])) .lg-menu-trigger {
    border-color: rgb(255 255 255 / 0.15);
    background: rgb(255 255 255 / 0.1);
    color: #fff;
  }

  .lg-menu-trigger__label {
    display: inline-flex;
    align-items: center;
    gap: inherit;
  }

  .lg-menu-standalone {
    position: relative;
    display: inline-flex;
    flex-direction: column;
    min-width: 11rem;
    border-radius: 1.5rem;
    padding: 0.375rem;
    color: #171717;
    isolation: isolate;
  }

  :global(:is(.dark, [data-theme='dark'])) .lg-menu-standalone {
    color: #fff;
  }

  :global(.lg-menu-surface) {
    min-width: 11rem;
    border-radius: 1.5rem;
    padding: 0.375rem;
    font-size: 0.9375rem;
    color: #171717;
  }

  :global(.lg-menu-surface[data-glass-tone='dark']) {
    color: #fff;
  }

  :global(.lg-menu-surface[data-glass-tone='light']) {
    color: #171717;
  }

  .lg-menu-list {
    display: flex;
    flex-direction: column;
    outline: none;
  }

  .lg-menu-item {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.625rem;
    width: 100%;
    height: 2.5rem;
    padding: 0 0.875rem;
    border: none;
    border-radius: 1rem;
    background: transparent;
    color: inherit;
    font-family: inherit;
    font-size: 0.9375rem;
    font-weight: 500;
    text-align: left;
    white-space: nowrap;
    cursor: pointer;
    outline: none;
    user-select: none;
  }

  .lg-menu-item:hover:not(:disabled),
  .lg-menu-item[data-highlighted]:not(:disabled),
  .lg-menu-item:focus-visible:not(:disabled) {
    background: rgb(0 0 0 / 0.08);
  }

  :global([data-glass-tone='dark']) .lg-menu-item:hover:not(:disabled),
  :global([data-glass-tone='dark']) .lg-menu-item[data-highlighted]:not(:disabled),
  :global([data-glass-tone='dark']) .lg-menu-item:focus-visible:not(:disabled),
  :global(:is(.dark, [data-theme='dark'])) .lg-menu-item:hover:not(:disabled),
  :global(:is(.dark, [data-theme='dark'])) .lg-menu-item[data-highlighted]:not(:disabled),
  :global(:is(.dark, [data-theme='dark'])) .lg-menu-item:focus-visible:not(:disabled) {
    background: rgb(255 255 255 / 0.12);
  }

  .lg-menu-item:disabled,
  .lg-menu-item[data-disabled] {
    cursor: not-allowed;
    opacity: 0.4;
  }

  .lg-menu-item[data-destructive] {
    color: #dc2626;
  }

  :global([data-glass-tone='dark']) .lg-menu-item[data-destructive],
  :global(:is(.dark, [data-theme='dark'])) .lg-menu-item[data-destructive] {
    color: #f87171;
  }

  .lg-menu-item__icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1rem;
    height: 1rem;
    flex-shrink: 0;
  }

  .lg-menu-item__label {
    flex: 1 1 auto;
    min-width: 0;
  }

  .lg-menu-item__shortcut {
    margin-left: auto;
    padding-left: 1.5rem;
    font-size: 0.8125rem;
    font-weight: 400;
    letter-spacing: 0.025em;
    opacity: 0.5;
  }

  .lg-menu-separator {
    height: 1px;
    flex-shrink: 0;
    margin: 0.25rem 0.875rem;
    background: currentColor;
    opacity: 0.15;
  }
</style>
