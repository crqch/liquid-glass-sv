<script lang="ts">
// GlassSelect — a select whose list is one body of liquid glass with its trigger: it swells out
// of the whole button, holds on by a neck that thins and snaps, and closes by the same motion
// played backwards. Svelte 5 port of bilalgursen/liquid-glass (MIT).

import { tick, untrack } from 'svelte'
import type { GlassTempo } from './engine'
import type { GlassMaterial } from './GlassLayer.svelte'
import GlassPopupAnchor from './GlassPopupAnchor.svelte'
import GlassPopupSurface from './GlassPopupSurface.svelte'
import {
  createGlassPopup,
  type GlassPopupAlign,
  type GlassPopupOpening,
  type GlassPopupSide,
} from './glass-popup-context'

export type GlassSelectOption = {
  value: string
  label: string
  disabled?: boolean
}

export type GlassSelectProps = {
  /** Selectable options. */
  options: GlassSelectOption[]
  /** Controlled or bindable selected value. */
  value?: string | null
  /** Called when the selected value changes. */
  onValueChange?: (value: string | null) => void
  /** Optional field label rendered above the trigger. */
  label?: string
  /** Placeholder text when no option is selected. */
  placeholder?: string
  /** How the surface opens from the anchor (default `'stretch'`). */
  opening?: GlassPopupOpening
  /** Preferred side relative to the anchor (default `'bottom'`). */
  side?: GlassPopupSide
  /** Alignment along the cross-axis (default `'center'`). */
  align?: GlassPopupAlign
  /** Distance from the anchor in px (default `12`). */
  sideOffset?: number
  /** Cross-axis offset in px (default `0`). */
  alignOffset?: number
  /** Animation tempo (`'default' | 'quick'`). */
  tempo?: GlassTempo
  /** Glass look (default `'clear'`). */
  material?: GlassMaterial
  /** Clear glass: how much tint covers the backdrop (0–1). */
  tint?: number
  /** Disable the select control. */
  disabled?: boolean
  /** Optional form field name (renders a hidden input). */
  name?: string
  /** Accessible label when `label` prop is omitted. */
  'aria-label'?: string
  class?: string
  style?: string
}

let {
  options,
  value = $bindable<string | null | undefined>(null),
  onValueChange,
  label,
  placeholder = 'Select…',
  opening = 'stretch',
  side = 'bottom',
  align = 'center',
  sideOffset = 12,
  alignOffset = 0,
  tempo,
  material = 'clear',
  tint,
  disabled = false,
  name,
  'aria-label': ariaLabel,
  class: className = '',
  style,
}: GlassSelectProps = $props()

const uid = $props.id()
const labelId = `lg-select-label-${uid}`
const listboxId = `lg-select-listbox-${uid}`
const optionId = (index: number) => `lg-select-opt-${uid}-${index}`

let triggerEl = $state<HTMLButtonElement | undefined>()
let listboxEl = $state<HTMLDivElement | undefined>()
let highlightedIndex = $state(-1)

let typeaheadBuffer = ''
let typeaheadTimer: ReturnType<typeof setTimeout> | undefined

const selectedOption = $derived(options.find((o) => o.value === value) ?? null)

const popup = createGlassPopup({
  opening: untrack(() => opening),
  matchWidth: true,
  side: untrack(() => side),
  align: untrack(() => align),
  sideOffset: untrack(() => sideOffset),
  alignOffset: untrack(() => alignOffset),
  tempo: untrack(() => tempo),
})

$effect(() => {
  popup.setPlacement({
    side,
    align,
    sideOffset,
    alignOffset,
    matchWidth: true,
  })
})

$effect(() => {
  popup.setTempo(tempo)
})

function findNextEnabled(start: number, delta: 1 | -1): number {
  if (options.length === 0) return -1
  let idx = start
  for (let i = 0; i < options.length; i++) {
    idx = (idx + delta + options.length) % options.length
    if (!options[idx].disabled) return idx
  }
  return -1
}

function findFirstEnabled(): number {
  return options.findIndex((o) => !o.disabled)
}

function findLastEnabled(): number {
  for (let i = options.length - 1; i >= 0; i--) {
    if (!options[i].disabled) return i
  }
  return -1
}

function scrollOptionIntoView(idx: number) {
  if (idx < 0 || !listboxEl) return
  const el = listboxEl.querySelector<HTMLElement>(`#${CSS.escape(optionId(idx))}`)
  el?.scrollIntoView({ block: 'nearest' })
}

async function openSelect(initialIndex?: number) {
  if (disabled) return
  const selectedIdx = options.findIndex((o) => o.value === value && !o.disabled)
  highlightedIndex =
    initialIndex !== undefined && initialIndex >= 0
      ? initialIndex
      : selectedIdx >= 0
        ? selectedIdx
        : findFirstEnabled()
  popup.openPopup()
  await tick()
  scrollOptionIntoView(highlightedIndex)
}

function closeSelect(restoreFocus = false) {
  popup.close()
  highlightedIndex = -1
  if (restoreFocus) triggerEl?.focus()
}

function selectOption(idx: number) {
  const opt = options[idx]
  if (!opt || opt.disabled) return
  value = opt.value
  onValueChange?.(opt.value)
  closeSelect(true)
}

function handleTypeahead(key: string) {
  clearTimeout(typeaheadTimer)
  typeaheadBuffer += key.toLowerCase()
  typeaheadTimer = setTimeout(() => {
    typeaheadBuffer = ''
  }, 500)

  const start = highlightedIndex >= 0 ? highlightedIndex : -1
  for (let offset = 1; offset <= options.length; offset++) {
    const idx = (start + offset) % options.length
    const opt = options[idx]
    if (!opt.disabled && opt.label.toLowerCase().startsWith(typeaheadBuffer)) {
      if (!popup.open) {
        value = opt.value
        onValueChange?.(opt.value)
      } else {
        highlightedIndex = idx
        scrollOptionIntoView(idx)
      }
      return
    }
  }
}

function handleTriggerKeyDown(ev: KeyboardEvent) {
  if (disabled) return

  if (!popup.open) {
    if (ev.key === 'ArrowDown' || ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault()
      void openSelect()
      return
    }
    if (ev.key === 'ArrowUp') {
      ev.preventDefault()
      const selectedIdx = options.findIndex((o) => o.value === value && !o.disabled)
      void openSelect(selectedIdx >= 0 ? selectedIdx : findLastEnabled())
      return
    }
    if (ev.key === 'Home') {
      ev.preventDefault()
      void openSelect(findFirstEnabled())
      return
    }
    if (ev.key === 'End') {
      ev.preventDefault()
      void openSelect(findLastEnabled())
      return
    }
    if (ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      ev.preventDefault()
      handleTypeahead(ev.key)
    }
    return
  }

  switch (ev.key) {
    case 'ArrowDown': {
      ev.preventDefault()
      const next = highlightedIndex < 0 ? findFirstEnabled() : findNextEnabled(highlightedIndex, 1)
      if (next >= 0) {
        highlightedIndex = next
        scrollOptionIntoView(next)
      }
      break
    }
    case 'ArrowUp': {
      ev.preventDefault()
      const prev = highlightedIndex < 0 ? findLastEnabled() : findNextEnabled(highlightedIndex, -1)
      if (prev >= 0) {
        highlightedIndex = prev
        scrollOptionIntoView(prev)
      }
      break
    }
    case 'Home': {
      ev.preventDefault()
      const first = findFirstEnabled()
      if (first >= 0) {
        highlightedIndex = first
        scrollOptionIntoView(first)
      }
      break
    }
    case 'End': {
      ev.preventDefault()
      const last = findLastEnabled()
      if (last >= 0) {
        highlightedIndex = last
        scrollOptionIntoView(last)
      }
      break
    }
    case 'Enter':
    case ' ': {
      ev.preventDefault()
      if (highlightedIndex >= 0) {
        selectOption(highlightedIndex)
      } else {
        closeSelect(true)
      }
      break
    }
    case 'Tab': {
      closeSelect(false)
      break
    }
    default: {
      if (ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        ev.preventDefault()
        handleTypeahead(ev.key)
      }
    }
  }
}

const triggerStyle = $derived(
  tint !== undefined ? `--lg-popup-tint:${Math.min(1, Math.max(0, tint))};` : undefined,
)
</script>

<div class="lg-select {className}" {style}>
  {#if label}
    <span id={labelId} class="lg-select__label">{label}</span>
  {/if}

  {#if name}
    <input type="hidden" {name} value={value ?? ''} />
  {/if}

  <button
    bind:this={triggerEl}
    type="button"
    role="combobox"
    data-glass-host=""
    data-material={material}
    data-glass-fill={material === 'tinted' ? '' : undefined}
    class="lg-select__trigger"
    style={triggerStyle}
    {disabled}
    aria-haspopup="listbox"
    aria-expanded={popup.open}
    aria-controls={listboxId}
    aria-activedescendant={popup.open && highlightedIndex >= 0 ? optionId(highlightedIndex) : undefined}
    aria-labelledby={label ? labelId : undefined}
    aria-label={!label ? ariaLabel : undefined}
    onclick={() => (popup.open ? closeSelect(false) : openSelect())}
    onkeydown={handleTriggerKeyDown}
  >
    <GlassPopupAnchor {popup} />
    <span class="lg-select__value" class:is-placeholder={!selectedOption}>
      {selectedOption ? selectedOption.label : placeholder}
    </span>
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      class="lg-select__chevron"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  </button>

  <GlassPopupSurface {popup} data-material={material} class="lg-select__surface">
    <div
      bind:this={listboxEl}
      id={listboxId}
      role="listbox"
      tabindex={-1}
      aria-labelledby={label ? labelId : undefined}
      aria-label={!label ? ariaLabel : undefined}
      class="lg-select__list"
    >
      {#each options as opt, i (opt.value)}
        {@const isSelected = opt.value === value}
        {@const isHighlighted = highlightedIndex === i}
        <div
          id={optionId(i)}
          role="option"
          tabindex={opt.disabled ? undefined : -1}
          aria-selected={isSelected}
          aria-disabled={opt.disabled || undefined}
          data-disabled={opt.disabled ? '' : undefined}
          data-selected={isSelected ? '' : undefined}
          data-highlighted={isHighlighted ? '' : undefined}
          style:--glass-i={i}
          class="lg-select__option"
          onpointerenter={() => {
            if (!opt.disabled) highlightedIndex = i
          }}
          onclick={() => selectOption(i)}
          onkeydown={(ev) => {
            if (ev.key === 'Enter' || ev.key === ' ') {
              ev.preventDefault()
              selectOption(i)
            }
          }}
        >
          <span class="lg-select__option-label">{opt.label}</span>
          {#if isSelected}
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.4"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="lg-select__check"
            >
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          {/if}
        </div>
      {/each}
    </div>
  </GlassPopupSurface>
</div>

<style>
  .lg-select {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    width: 16rem;
  }

  .lg-select__label {
    font-size: 0.875rem;
    font-weight: 500;
    color: #171717;
  }

  :global(:is(.dark, [data-theme='dark'])) .lg-select__label {
    color: #fff;
  }

  .lg-select__trigger {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    width: 100%;
    height: 3rem;
    padding: 0 1rem 0 1.25rem;
    border-radius: 9999px;
    border: 1px solid rgb(0 0 0 / 0.1);
    background: rgb(255 255 255 / 0.6);
    color: #171717;
    font-size: 0.9375rem;
    font-weight: 500;
    text-align: left;
    cursor: pointer;
    outline: none;
    user-select: none;
  }

  .lg-select__trigger:focus-visible {
    box-shadow: 0 0 0 2px #fff, 0 0 0 4px #3291ff;
  }

  .lg-select__trigger:disabled {
    cursor: not-allowed;
    opacity: 0.4;
  }

  :global(.lg-select__trigger[data-glass-tone='dark']) {
    color: #fff;
  }

  :global(.lg-select__trigger[data-glass-tone='light']) {
    color: #171717;
  }

  :global(:is(.dark, [data-theme='dark'])) .lg-select__trigger {
    border-color: rgb(255 255 255 / 0.15);
    background: rgb(255 255 255 / 0.1);
    color: #fff;
  }

  .lg-select__value {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .lg-select__value.is-placeholder {
    opacity: 0.55;
  }

  .lg-select__chevron {
    width: 1rem;
    height: 1rem;
    flex-shrink: 0;
    opacity: 0.6;
  }

  :global(.lg-select__surface) {
    border-radius: 1.5rem;
    padding: 0.375rem;
    font-size: 0.9375rem;
    color: #171717;
  }

  :global(.lg-select__surface[data-glass-tone='dark']) {
    color: #fff;
  }

  :global(.lg-select__surface[data-glass-tone='light']) {
    color: #171717;
  }

  .lg-select__list {
    max-height: 18rem;
    overflow-y: auto;
    border-radius: 1.125rem;
    outline: none;
  }

  .lg-select__option {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    height: 2.5rem;
    padding: 0 0.875rem;
    border-radius: 1rem;
    font-weight: 500;
    cursor: pointer;
    outline: none;
    user-select: none;
  }

  .lg-select__option[data-disabled] {
    cursor: not-allowed;
    opacity: 0.4;
  }

  .lg-select__option[data-highlighted] {
    background: rgb(0 0 0 / 0.08);
  }

  :global(.lg-select__surface[data-glass-tone='dark']) .lg-select__option[data-highlighted],
  :global(:is(.dark, [data-theme='dark'])) .lg-select__option[data-highlighted] {
    background: rgb(255 255 255 / 0.12);
  }

  .lg-select__option[data-selected] {
    font-weight: 600;
  }

  .lg-select__option-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .lg-select__check {
    width: 1rem;
    height: 1rem;
    flex-shrink: 0;
    opacity: 0.75;
  }
</style>
