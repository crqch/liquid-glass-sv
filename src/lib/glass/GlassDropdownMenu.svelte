<script lang="ts">
// GlassDropdownMenu — a menu of actions that is one body of liquid glass with the control that
// opens it: the list swells out of the control, holds on by a neck that thins and snaps, and
// closes by the same motion played backwards. Svelte 5 port of bilalgursen/liquid-glass (MIT).

import { tick, untrack, type Snippet } from 'svelte'
import type { GlassTempo } from './engine'
import type { GlassMaterial } from './GlassLayer.svelte'
import GlassPopupAnchor from './GlassPopupAnchor.svelte'
import GlassPopupSurface from './GlassPopupSurface.svelte'
import GlassPopupText from './GlassPopupText.svelte'
import {
  createGlassPopup,
  type GlassPopupAlign,
  type GlassPopupFrom,
  type GlassPopupOpening,
  type GlassPopupSide,
} from './glass-popup-context'

export type GlassDropdownMenuItem = {
  id?: string
  label: string
  icon?: Snippet | string
  shortcut?: string
  disabled?: boolean
  destructive?: boolean
  onSelect?: () => void
}

export type GlassDropdownMenuGroup = {
  id?: string
  label?: string
  items: GlassDropdownMenuItem[]
}

export type GlassDropdownMenuEntry =
  | (GlassDropdownMenuItem & { type?: 'item'; separator?: false })
  | { type: 'separator'; separator?: true; id?: string }
  | { type: 'label'; label: string; id?: string }
  | { type: 'group'; label?: string; items: GlassDropdownMenuItem[]; id?: string }

export type GlassDropdownMenuProps = {
  /** Flat list of items, separators, labels, or inline groups. */
  items?: GlassDropdownMenuEntry[]
  /** Optional grouped items list. */
  groups?: GlassDropdownMenuGroup[]
  /** Controlled or bindable open state. */
  open?: boolean
  /** Called when open state changes. */
  onOpenChange?: (open: boolean) => void
  /** How the surface opens from the anchor (default `'stretch'`). */
  opening?: GlassPopupOpening
  /** With `opening: 'morph'`, which way the menu comes into place (default `'top'`). */
  from?: GlassPopupFrom
  /** Preferred side relative to the anchor (default `'bottom'`). */
  side?: GlassPopupSide
  /** Alignment along the cross-axis (default `'center'`). */
  align?: GlassPopupAlign
  /** Distance from the anchor in px (default `0` for `'morph'`, `12` otherwise). */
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
  /** Optional custom menu body; receives `{ close }`. */
  children?: Snippet<[{ close: () => void }]>
  class?: string
  triggerClass?: string
  style?: string
}

let {
  items = [],
  groups = [],
  open = $bindable(false),
  onOpenChange,
  opening = 'stretch',
  from = 'top',
  side = 'bottom',
  align = 'center',
  sideOffset,
  alignOffset = 0,
  tempo,
  material = 'clear',
  tint,
  triggerLabel = 'Options',
  disabled = false,
  'aria-label': ariaLabel,
  trigger,
  children,
  class: className = '',
  triggerClass = '',
  style,
}: GlassDropdownMenuProps = $props()

const uid = $props.id()
const menuId = `lg-dropdown-${uid}`

const resolvedSideOffset = $derived(sideOffset ?? (opening === 'morph' ? 0 : 12))

let triggerEl = $state<HTMLButtonElement | undefined>()
let menuEl = $state<HTMLDivElement | undefined>()
let highlightedIndex = $state(-1)

type RenderRow =
  | { kind: 'item'; key: string; stagger: number; itemIndex: number; item: GlassDropdownMenuItem }
  | { kind: 'separator'; key: string; stagger: number }
  | { kind: 'label'; key: string; stagger: number; label: string; id?: string }
  | { kind: 'group-start'; key: string; labelId?: string }
  | { kind: 'group-end'; key: string }

const compiled = $derived.by(() => {
  const rows: RenderRow[] = []
  const flatItems: GlassDropdownMenuItem[] = []
  let stagger = 0

  for (let i = 0; i < items.length; i++) {
    const entry = items[i]
    if (entry.type === 'separator' || ('separator' in entry && entry.separator)) {
      rows.push({ kind: 'separator', key: entry.id ?? `sep-${i}`, stagger: stagger++ })
    } else if (entry.type === 'label') {
      rows.push({ kind: 'label', key: entry.id ?? `lbl-${i}`, stagger: stagger++, label: entry.label })
    } else if (entry.type === 'group') {
      const lblId = entry.label ? `${menuId}-grp-${i}` : undefined
      rows.push({ kind: 'group-start', key: entry.id ?? `grp-s-${i}`, labelId: lblId })
      if (entry.label) {
        rows.push({ kind: 'label', key: `${entry.id ?? i}-lbl`, stagger: stagger++, label: entry.label, id: lblId })
      }
      for (let j = 0; j < entry.items.length; j++) {
        const sub = entry.items[j]
        const itemIndex = flatItems.length
        flatItems.push(sub)
        rows.push({
          kind: 'item',
          key: sub.id ?? `grp-${i}-it-${j}`,
          stagger: stagger++,
          itemIndex,
          item: sub,
        })
      }
      rows.push({ kind: 'group-end', key: `grp-e-${i}` })
    } else {
      const itemIndex = flatItems.length
      flatItems.push(entry)
      rows.push({
        kind: 'item',
        key: entry.id ?? `it-${i}`,
        stagger: stagger++,
        itemIndex,
        item: entry,
      })
    }
  }

  for (let g = 0; g < groups.length; g++) {
    const grp = groups[g]
    if (g > 0 || items.length > 0) {
      rows.push({ kind: 'separator', key: `gsep-${g}`, stagger: stagger++ })
    }
    const lblId = grp.label ? `${menuId}-g-${g}` : undefined
    rows.push({ kind: 'group-start', key: grp.id ?? `gs-${g}`, labelId: lblId })
    if (grp.label) {
      rows.push({ kind: 'label', key: `gl-${g}`, stagger: stagger++, label: grp.label, id: lblId })
    }
    for (let j = 0; j < grp.items.length; j++) {
      const sub = grp.items[j]
      const itemIndex = flatItems.length
      flatItems.push(sub)
      rows.push({
        kind: 'item',
        key: sub.id ?? `g-${g}-it-${j}`,
        stagger: stagger++,
        itemIndex,
        item: sub,
      })
    }
    rows.push({ kind: 'group-end', key: `ge-${g}` })
  }

  return { rows, flatItems }
})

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

function findNextEnabled(start: number, delta: 1 | -1): number {
  const list = compiled.flatItems
  if (list.length === 0) return -1
  let idx = start
  for (let i = 0; i < list.length; i++) {
    idx = (idx + delta + list.length) % list.length
    if (!list[idx].disabled) return idx
  }
  return -1
}

function findFirstEnabled(): number {
  return compiled.flatItems.findIndex((it) => !it.disabled)
}

function findLastEnabled(): number {
  const list = compiled.flatItems
  for (let i = list.length - 1; i >= 0; i--) {
    if (!list[i].disabled) return i
  }
  return -1
}

function focusItemAt(itemIdx: number) {
  if (itemIdx < 0 || !menuEl) return
  const el = menuEl.querySelector<HTMLElement>(`[data-item-index="${itemIdx}"]`)
  el?.focus()
}

async function openDropdown(focusTarget: 'first' | 'last' = 'first') {
  if (disabled) return
  popup.openPopup()
  await tick()
  const idx = focusTarget === 'first' ? findFirstEnabled() : findLastEnabled()
  highlightedIndex = idx
  if (idx >= 0) focusItemAt(idx)
  else menuEl?.focus()
}

function closeDropdown(restoreFocus = false) {
  popup.close()
  highlightedIndex = -1
  if (restoreFocus) triggerEl?.focus()
}

function activateItem(item: GlassDropdownMenuItem) {
  if (item.disabled) return
  item.onSelect?.()
  closeDropdown(true)
}

function handleTriggerKeyDown(ev: KeyboardEvent) {
  if (disabled) return
  if (ev.key === 'ArrowDown' || ev.key === 'Enter' || ev.key === ' ') {
    ev.preventDefault()
    void openDropdown('first')
  } else if (ev.key === 'ArrowUp') {
    ev.preventDefault()
    void openDropdown('last')
  }
}

function handleMenuKeyDown(ev: KeyboardEvent) {
  const list = compiled.flatItems
  switch (ev.key) {
    case 'ArrowDown': {
      ev.preventDefault()
      const next = highlightedIndex < 0 ? findFirstEnabled() : findNextEnabled(highlightedIndex, 1)
      if (next >= 0) {
        highlightedIndex = next
        focusItemAt(next)
      }
      break
    }
    case 'ArrowUp': {
      ev.preventDefault()
      const prev = highlightedIndex < 0 ? findLastEnabled() : findNextEnabled(highlightedIndex, -1)
      if (prev >= 0) {
        highlightedIndex = prev
        focusItemAt(prev)
      }
      break
    }
    case 'Home': {
      ev.preventDefault()
      const first = findFirstEnabled()
      if (first >= 0) {
        highlightedIndex = first
        focusItemAt(first)
      }
      break
    }
    case 'End': {
      ev.preventDefault()
      const last = findLastEnabled()
      if (last >= 0) {
        highlightedIndex = last
        focusItemAt(last)
      }
      break
    }
    case 'Enter':
    case ' ': {
      if (highlightedIndex >= 0 && list[highlightedIndex]) {
        ev.preventDefault()
        activateItem(list[highlightedIndex])
      }
      break
    }
    case 'Tab': {
      closeDropdown(false)
      break
    }
    default: {
      if (ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        const ch = ev.key.toLowerCase()
        const start = highlightedIndex >= 0 ? highlightedIndex : -1
        for (let offset = 1; offset <= list.length; offset++) {
          const idx = (start + offset) % list.length
          const it = list[idx]
          if (!it.disabled && it.label.toLowerCase().startsWith(ch)) {
            ev.preventDefault()
            highlightedIndex = idx
            focusItemAt(idx)
            break
          }
        }
      }
    }
  }
}

const triggerStyle = $derived(
  tint !== undefined ? `--lg-popup-tint:${Math.min(1, Math.max(0, tint))};` : undefined,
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
      open: () => void openDropdown('first'),
      close: () => closeDropdown(false),
      toggle: () => (popup.open ? closeDropdown(false) : void openDropdown('first')),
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
    class="lg-dropdown-trigger {triggerClass}"
    style={triggerStyle}
    {disabled}
    aria-haspopup="menu"
    aria-expanded={popup.open}
    aria-controls={menuId}
    onclick={() => (popup.open ? closeDropdown(false) : void openDropdown('first'))}
    onkeydown={handleTriggerKeyDown}
  >
    <GlassPopupAnchor {popup} />
    <span class="lg-dropdown-trigger__label">
      {#if opening === 'morph'}
        <GlassPopupText text={triggerLabel} />
      {:else}
        {triggerLabel}
      {/if}
    </span>
  </button>
{/if}

<GlassPopupSurface {popup} data-material={material} class="lg-dropdown-surface {className}" {style}>
  <div
    bind:this={menuEl}
    id={menuId}
    role="menu"
    tabindex={-1}
    aria-label={ariaLabel ?? triggerLabel}
    class="lg-dropdown-list"
    onkeydown={handleMenuKeyDown}
  >
    {#each compiled.rows as row (row.key)}
      {#if row.kind === 'separator'}
        <div role="separator" data-glass-item="" style:--glass-i={row.stagger} class="lg-dropdown-separator"></div>
      {:else if row.kind === 'label'}
        <div
          id={row.id}
          role="presentation"
          data-glass-item=""
          style:--glass-i={row.stagger}
          class="lg-dropdown-label"
        >
          {row.label}
        </div>
      {:else if row.kind === 'item'}
        {@const it = row.item}
        <button
          type="button"
          role="menuitem"
          data-glass-item=""
          data-item-index={row.itemIndex}
          data-disabled={it.disabled ? '' : undefined}
          data-destructive={it.destructive ? '' : undefined}
          data-highlighted={highlightedIndex === row.itemIndex ? '' : undefined}
          aria-disabled={it.disabled || undefined}
          disabled={it.disabled}
          style:--glass-i={row.stagger}
          class="lg-dropdown-item"
          onpointerenter={() => {
            if (!it.disabled) highlightedIndex = row.itemIndex
          }}
          onfocus={() => {
            if (!it.disabled) highlightedIndex = row.itemIndex
          }}
          onclick={() => activateItem(it)}
        >
          {#if it.icon}
            <span class="lg-dropdown-item__icon" aria-hidden="true">
              {#if typeof it.icon === 'string'}
                {it.icon}
              {:else}
                {@render it.icon()}
              {/if}
            </span>
          {/if}
          <span class="lg-dropdown-item__label">{it.label}</span>
          {#if it.shortcut}
            <span class="lg-dropdown-item__shortcut">{it.shortcut}</span>
          {/if}
        </button>
      {/if}
    {/each}
    {@render children?.({ close: () => closeDropdown(true) })}
  </div>
</GlassPopupSurface>

<style>
  .lg-dropdown-trigger {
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

  .lg-dropdown-trigger:focus-visible {
    box-shadow: 0 0 0 2px #fff, 0 0 0 4px #3291ff;
  }

  .lg-dropdown-trigger:disabled {
    cursor: not-allowed;
    opacity: 0.4;
  }

  :global(.lg-dropdown-trigger[data-glass-tone='dark']) {
    color: #fff;
  }

  :global(.lg-dropdown-trigger[data-glass-tone='light']) {
    color: #171717;
  }

  :global(:is(.dark, [data-theme='dark'])) .lg-dropdown-trigger {
    border-color: rgb(255 255 255 / 0.15);
    background: rgb(255 255 255 / 0.1);
    color: #fff;
  }

  .lg-dropdown-trigger__label {
    display: inline-flex;
    align-items: center;
    gap: inherit;
  }

  :global(.lg-dropdown-surface) {
    min-width: 11rem;
    border-radius: 1.5rem;
    padding: 0.375rem;
    font-size: 0.9375rem;
    color: #171717;
  }

  :global(.lg-dropdown-surface[data-glass-tone='dark']) {
    color: #fff;
  }

  :global(.lg-dropdown-surface[data-glass-tone='light']) {
    color: #171717;
  }

  .lg-dropdown-list {
    display: flex;
    flex-direction: column;
    outline: none;
  }

  .lg-dropdown-label {
    padding: 0.5rem 0.875rem 0.25rem;
    font-size: 0.75rem;
    font-weight: 500;
    opacity: 0.55;
    user-select: none;
  }

  .lg-dropdown-item {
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

  .lg-dropdown-item:hover:not(:disabled),
  .lg-dropdown-item[data-highlighted]:not(:disabled),
  .lg-dropdown-item:focus-visible:not(:disabled) {
    background: rgb(0 0 0 / 0.08);
  }

  :global([data-glass-tone='dark']) .lg-dropdown-item:hover:not(:disabled),
  :global([data-glass-tone='dark']) .lg-dropdown-item[data-highlighted]:not(:disabled),
  :global([data-glass-tone='dark']) .lg-dropdown-item:focus-visible:not(:disabled),
  :global(:is(.dark, [data-theme='dark'])) .lg-dropdown-item:hover:not(:disabled),
  :global(:is(.dark, [data-theme='dark'])) .lg-dropdown-item[data-highlighted]:not(:disabled),
  :global(:is(.dark, [data-theme='dark'])) .lg-dropdown-item:focus-visible:not(:disabled) {
    background: rgb(255 255 255 / 0.12);
  }

  .lg-dropdown-item:disabled,
  .lg-dropdown-item[data-disabled] {
    cursor: not-allowed;
    opacity: 0.4;
  }

  .lg-dropdown-item[data-destructive] {
    color: #dc2626;
  }

  :global([data-glass-tone='dark']) .lg-dropdown-item[data-destructive],
  :global(:is(.dark, [data-theme='dark'])) .lg-dropdown-item[data-destructive] {
    color: #f87171;
  }

  .lg-dropdown-item__icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1rem;
    height: 1rem;
    flex-shrink: 0;
  }

  .lg-dropdown-item__label {
    flex: 1 1 auto;
    min-width: 0;
  }

  .lg-dropdown-item__shortcut {
    margin-left: auto;
    padding-left: 1.5rem;
    font-size: 0.8125rem;
    font-weight: 400;
    letter-spacing: 0.025em;
    opacity: 0.5;
  }

  .lg-dropdown-separator {
    height: 1px;
    flex-shrink: 0;
    margin: 0.25rem 0.875rem;
    background: currentColor;
    opacity: 0.15;
  }
</style>
