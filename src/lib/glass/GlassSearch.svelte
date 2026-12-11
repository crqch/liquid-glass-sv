<script module lang="ts">
import type { Snippet } from 'svelte'
import type { GlassMaterial, GlassOptics } from './GlassLayer.svelte'
import type { GlassTempo } from './engine'

export type GlassSearchItem = {
  /** Identifies the result inside its layer. */
  value: string
  /** The text shown, and what typing is matched against. */
  label: string
  /** A second, quieter line under the label. */
  description?: string
  /** Default: its layer's icon. */
  icon?: Snippet
  /** More words typing matches. */
  keywords?: string[]
  disabled?: boolean
}

export type GlassSearchOption = GlassSearchItem

export type GlassSearchLayer = {
  value: string
  /** Names the layer: its droplet's and its chip's accessible name, and the chip's text. */
  label: string
  icon?: Snippet
  /** Results known up front. Typing ranks them. */
  items?: GlassSearchItem[]
  /**
   * Results that take a while: called with what was typed, and aborted when it changes.
   * What it resolves with joins the list when it arrives.
   */
  search?: (query: string, signal: AbortSignal) => Promise<GlassSearchItem[]>
}

export type GlassSearchProps = {
  /** Current search query (supports `bind:value`). */
  value?: string
  /** Called whenever the query changes. */
  onValueChange?: (value: string) => void
  /** Async search callback for single-layer usage. */
  onSearch?: (query: string, signal: AbortSignal) => Promise<GlassSearchItem[]> | GlassSearchItem[] | void
  /** Called when a result is chosen (Enter or click). */
  onSelect?: (item: GlassSearchItem, layer?: GlassSearchLayer) => unknown
  /** Alias for `onSelect` matching upstream `GlassSearch`. */
  onAction?: (item: GlassSearchItem, layer: GlassSearchLayer) => unknown
  /** Flat list of options for single-layer search. */
  options?: GlassSearchOption[]
  /** Alias for `options`. */
  items?: GlassSearchItem[]
  /** Multi-layer search sources with budding droplets and filter chips. */
  layers?: GlassSearchLayer[]
  /** Custom results content rendered inside the expanding glass body. */
  children?: Snippet<[{ query: string; close: () => void }]>
  /** Accessible name of the search field. Default `'Search'`. */
  label?: string
  placeholder?: string
  /** The layer the field looks in alone at first (its `value`). Default: every layer. */
  defaultLayer?: string | null
  onLayerChange?: (layer: string | null) => void
  /** How long the empty field waits, under focus or pointer, before its layers bud off, in ms. Default 2000. */
  layersAfter?: number
  /** Play the field's arrival when it mounts (out of a blur, a little large). Default `false`. */
  arrive?: boolean
  /** Shown when nothing matches. Default `'No results'`. */
  empty?: string | Snippet
  /** The most results listed at once. Default 50. */
  limit?: number
  /** Show a clear button while there is text. Default `true`. */
  clearable?: boolean
  /** Accessible name for the clear button. Default `'Clear'`. */
  clearLabel?: string
  /** Glass look. Default `'clear'`. */
  material?: GlassMaterial
  /** Clear glass: how much tint covers the backdrop (0–1, default 0.74). */
  tint?: number
  /** Clear glass: how much the backdrop is frosted, in px (default 3.5). */
  blur?: number
  /** Fine-tuning of the glass (see GlassOptics). */
  optics?: GlassOptics
  /** `quick`: expands in 250 ms and shuts in 200 ms. */
  tempo?: GlassTempo
  class?: string
  [key: string]: unknown
}

export const SEARCH_QUICK = {
  opening: { mass: 1, stiffness: 545, damping: 47 },
  closing: { mass: 1, stiffness: 841, damping: 58 },
  rowMs: 250,
  rowBackMs: 200,
}

export const SEARCH = {
  gap: 8,
  bodyMin: 120,
  opening: { mass: 7, stiffness: 586, damping: 132 },
  closing: { mass: 4, stiffness: 307, damping: 132 },
  meltMs: 91,
  rowMs: 500,
  rowBackMs: 248,
  iconFrom: 0.7,
  iconTo: 0.99,
  iconScale: 0.4,
  iconBlur: 7,
  flowSpeed: 44,
  flowGap: 40,
  arriveMs: 149,
  arriveScale: 1.1,
}
</script>

<script lang="ts">
// GlassSearch — a search field that looks in one or several layers at once and opens into its
// results, one body of liquid glass throughout. Svelte port of bilalgursen/liquid-glass (MIT).

import { untrack } from 'svelte'
import GlassLayer, { type GlassOptics as LayerOptics } from './GlassLayer.svelte'
import { getGlassEngine, onGlassTempo, stepSpring, tempoOf, type Spring } from './engine'

const HEIGHT = 48
const DROPLETS = 4
const FLOW_FADE = 'linear-gradient(to right,transparent,#000 14px,#000 calc(100% - 14px),transparent)'

const OPTICS: LayerOptics = {
  outlineColor: '#000000',
  outlineAlpha: 0.13,
  outlineWidth: 0.85,
  inner: 0.25,
  reflection: 0.25,
  caustic: 0.25,
  rim: 0.75,
  mirror: 0.25,
  saturation: 2,
  shadow: 1.74,
  shadowSoftness: 4.17,
  shadowOffset: 1.82,
  shadowFlush: true,
}

const fold = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .toLowerCase()

function rank(item: GlassSearchItem, typed: string) {
  if (!typed) return 1
  const text = fold(item.label)
  if (text.startsWith(typed)) return 5
  if (text.split(/[\s\-_./]+/).some((word) => word.startsWith(typed))) return 4
  if (text.includes(typed)) return 3
  if (item.keywords?.some((word) => fold(word).includes(typed))) return 2
  return 0
}

type Row = { key: string; item: GlassSearchItem; layer: GlassSearchLayer; score: number }

let {
  value = $bindable(''),
  onValueChange,
  onSearch,
  onSelect,
  onAction,
  options,
  items,
  layers: layersProp,
  children,
  label = 'Search',
  placeholder = 'Search',
  defaultLayer = null,
  onLayerChange,
  layersAfter = 2000,
  arrive = false,
  empty = 'No results',
  limit = 50,
  clearable = true,
  clearLabel = 'Clear',
  material = 'clear',
  tint = 0.74,
  blur = 3.5,
  optics,
  tempo,
  class: className = '',
  ...rest
}: GlassSearchProps = $props()

const uid = $props.id()
const listboxId = `${uid}-listbox`
const rowDomId = (index: number) => `${uid}-opt-${index}`

let pageTempo = $state(tempoOf(untrack(() => tempo)))
$effect(() => {
  pageTempo = tempoOf(tempo)
  return onGlassTempo(() => {
    pageTempo = tempoOf(tempo)
  })
})

const quick = $derived(pageTempo === 'quick')
const time = $derived(quick ? SEARCH_QUICK : SEARCH)
const glassOptics = $derived<LayerOptics>({
  ...OPTICS,
  ...optics,
  dark: { ...OPTICS.dark, ...optics?.dark },
})

const activeLayers = $derived.by<GlassSearchLayer[]>(() => {
  if (layersProp && layersProp.length > 0) return layersProp
  const flatItems = options ?? items ?? []
  return [
    {
      value: '__default__',
      label: '',
      items: flatItems,
      search: onSearch
        ? async (q: string, signal: AbortSignal) => {
            const res = await onSearch(q, signal)
            return Array.isArray(res) ? res : []
          }
        : undefined,
    },
  ]
})

let layer = $state<string | null>(untrack(() => defaultLayer))
const chosen = $derived(activeLayers.find((l) => l.value === layer) ?? null)
const active = $derived((value ?? '') !== '' || chosen !== null)

function setValue(next: string) {
  value = next
  onValueChange?.(next)
}

function pick(next: string | null) {
  layer = next
  onLayerChange?.(next)
  inputEl?.focus()
}

function close() {
  setValue('')
  if (chosen) pick(null)
}

// Remote / async layer searches
let remote = $state<Record<string, GlassSearchItem[]>>({})
let waiting = $state(0)

$effect(() => {
  const q = value ?? ''
  const curLayer = layer
  const isActive = active
  const currentLayers = activeLayers

  if (!isActive) {
    remote = {}
    waiting = 0
    return
  }

  const asked = currentLayers.filter((l) => l.search && (!curLayer || l.value === curLayer))
  if (!asked.length) {
    waiting = 0
    return
  }

  const abort = new AbortController()
  let live = true
  waiting = asked.length

  for (const l of asked) {
    Promise.resolve()
      .then(() => l.search!(q, abort.signal))
      .then(
        (res) => {
          if (live && Array.isArray(res)) {
            remote = { ...remote, [l.value]: res }
          }
        },
        () => {},
      )
      .finally(() => {
        if (live) waiting = Math.max(0, waiting - 1)
      })
  }

  return () => {
    live = false
    abort.abort()
    waiting = 0
  }
})

const ranked = $derived.by<{ rows: Row[]; answered: Set<GlassSearchLayer> }>(() => {
  if (!active || children) return { rows: [], answered: new Set() }
  const typed = fold((value ?? '').trim())
  const seen = new Set<string>()
  const found: Row[] = []

  for (const l of activeLayers) {
    if (chosen && l !== chosen) continue
    const own = (l.items ?? []).map((item) => ({ item, score: rank(item, typed) }))
    const sent = (remote[l.value] ?? []).map((item) => ({ item, score: Math.max(1, rank(item, typed)) }))
    for (const { item, score } of [...own, ...sent]) {
      const key = `${l.value}:${item.value}`
      if (score <= 0 || seen.has(key)) continue
      seen.add(key)
      found.push({ key, item, layer: l, score })
    }
  }

  const sorted = found.sort((a, b) => b.score - a.score).slice(0, Math.max(1, limit))
  return { rows: sorted, answered: new Set(found.map((r) => r.layer)) }
})

const rows = $derived(ranked.rows)
const chips = $derived(chosen ? [] : activeLayers.filter((l) => ranked.answered.has(l)))
const top = $derived(rows[0])
const completion = $derived.by(() => {
  const q = value ?? ''
  if (!top || !q || q.length >= 32) return ''
  if (top.item.label.length <= q.length) return ''
  return fold(top.item.label.slice(0, q.length)) === fold(q) ? top.item.label.slice(q.length) : ''
})

const loading = $derived(waiting > 0)
const open = $derived(children ? active : active && (rows.length > 0 || !loading))

// Keep closing snapshot until spring shuts
let leaving = $state(false)
let snapshot = $state<{ rows: Row[]; chips: GlassSearchLayer[]; root: boolean }>({
  rows: [],
  chips: [],
  root: true,
})

let wasOpen = untrack(() => open)
$effect(() => {
  const isOpen = open
  if (isOpen) {
    snapshot = { rows, chips, root: !chosen && activeLayers.length > 1 }
    leaving = false
  } else if (wasOpen) {
    leaving = true
  }
  wasOpen = isOpen
})

const shown = $derived(open ? { rows, chips, root: !chosen && activeLayers.length > 1 } : snapshot)

// Keyboard highlight index
let highlightedIndex = $state(-1)
$effect(() => {
  if (!open || rows.length === 0) {
    highlightedIndex = -1
    return
  }
  const firstEnabled = rows.findIndex((r) => !r.item.disabled)
  highlightedIndex = firstEnabled
})

function moveHighlight(delta: 1 | -1) {
  if (!rows.length) return
  const len = rows.length
  let idx = highlightedIndex < 0 ? (delta === 1 ? 0 : len - 1) : (highlightedIndex + delta + len) % len
  for (let steps = 0; steps < len; steps++) {
    if (!rows[idx].item.disabled) {
      highlightedIndex = idx
      const el = document.getElementById(rowDomId(idx))
      el?.scrollIntoView({ block: 'nearest' })
      return
    }
    idx = (idx + delta + len) % len
  }
}

let pendingKey = $state<string | null>(null)

function selectRow(row: Row) {
  if (row.item.disabled) return
  const handler = onSelect ?? onAction
  const result = handler?.(row.item, row.layer)
  if (result && typeof (result as Promise<unknown>).then === 'function') {
    pendingKey = row.key
    Promise.resolve(result).then(
      () => {
        pendingKey = null
        setValue('')
      },
      () => {
        pendingKey = null
      },
    )
  } else {
    setValue('')
  }
}

// DOM refs & sizing
let inputEl = $state<HTMLInputElement | undefined>()
let hostEl = $state<HTMLDivElement | undefined>()
let clipEl = $state<HTMLDivElement | undefined>()
let bodyEl = $state<HTMLDivElement | undefined>()
let roomEl = $state<HTMLDivElement | undefined>()
let sizerEl = $state<HTMLSpanElement | undefined>()

let bodyHeight = $state(0)
let hostWidth = $state(0)
let flowWidth = $state(0)

$effect(() => {
  const el = bodyEl
  const host = hostEl
  if (!el || !host) return
  const ro = new ResizeObserver(() => {
    bodyHeight = el.offsetHeight
    hostWidth = host.offsetWidth
  })
  ro.observe(el)
  ro.observe(host)
  return () => ro.disconnect()
})

$effect(() => {
  const box = roomEl
  const text = sizerEl
  if (!box || !text) return
  const measure = () => {
    flowWidth = text.offsetWidth > box.clientWidth + 0.5 ? text.offsetWidth : 0
  }
  const ro = new ResizeObserver(measure)
  ro.observe(box)
  ro.observe(text)
  return () => ro.disconnect()
})

// Budding droplets when empty & rested
let focused = $state(false)
let hovered = $state(false)
let rested = $state(false)

const fit = $derived(Math.min(DROPLETS, Math.floor((hostWidth - SEARCH.bodyMin) / (HEIGHT + SEARCH.gap))))
const droplets = $derived(activeLayers.length > 1 && fit > 1 ? activeLayers.slice(0, fit) : [])
const waitable = $derived((focused || hovered) && !active && droplets.length > 0)

$effect(() => {
  if (!waitable) {
    rested = false
    return
  }
  const id = setTimeout(() => {
    rested = true
  }, Math.max(0, layersAfter))
  return () => clearTimeout(id)
})

const apart = $derived(waitable && rested)
const room = $derived(droplets.length * (HEIGHT + SEARCH.gap))
const focusExpr = `(var(--glass-drop-out, 1) - ${SEARCH.iconFrom}) / ${Math.max(0.01, SEARCH.iconTo - SEARCH.iconFrom)}`

let melting = $state(false)
let wasApart = untrack(() => apart)
$effect(() => {
  const isApart = apart
  if (wasApart !== isApart) {
    wasApart = isApart
    melting = !isApart
  }
})
$effect(() => {
  if (!melting) return
  const id = setTimeout(() => {
    melting = false
  }, SEARCH.meltMs)
  return () => clearTimeout(id)
})

// Spring-driven height expansion
const tall: Spring = { x: HEIGHT, v: 0 }
const goal = $derived(HEIGHT + (open && !melting ? bodyHeight : 0))

$effect(() => {
  const el = hostEl
  const inside = clipEl
  const targetGoal = goal
  const isOpen = open
  const timing = time
  if (!el || !inside) return

  const land = () => {
    tall.x = targetGoal
    tall.v = 0
    el.style.height = inside.style.height = `${targetGoal}px`
    el.dispatchEvent(new Event('glass-measure'))
    if (!isOpen) leaving = false
  }

  if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) {
    land()
    return
  }

  const growing = Math.abs(tall.v) > 0.5
  if (isOpen && !growing && tall.x > HEIGHT + 0.5) {
    land()
    return
  }

  const advance = (dt: number) => {
    const { mass, stiffness, damping } = isOpen ? timing.opening : timing.closing
    const m = Math.max(0.05, mass)
    const k = Math.max(1, stiffness)
    const moving = stepSpring(
      tall,
      targetGoal,
      { omega: Math.sqrt(k / m), zeta: Math.max(0.05, damping) / (2 * Math.sqrt(k * m)) },
      Math.min(dt, 1 / 30),
    )
    inside.style.height = el.style.height
    el.style.height = `${Math.max(HEIGHT * 0.85, tall.x).toFixed(2)}px`
    el.dispatchEvent(new Event('glass-measure'))
    if (!moving) land()
    return moving
  }

  let done = false
  const engine = getGlassEngine()
  if (engine) {
    const release = engine.drive((dt) => !done && advance(dt))
    return () => {
      done = true
      release()
    }
  }

  let raf = 0
  let last = 0
  const tick = (now: number) => {
    const dt = last ? (now - last) / 1000 : 1 / 60
    last = now
    if (advance(dt)) raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(raf)
})

function handleInput(e: Event) {
  setValue((e.currentTarget as HTMLInputElement).value)
}

function handleKeyDown(e: KeyboardEvent) {
  const input = e.currentTarget as HTMLInputElement
  const q = value ?? ''
  const atEnd = input.selectionStart === q.length && input.selectionEnd === q.length

  if (e.key === 'ArrowDown') {
    if (open && rows.length > 0) {
      e.preventDefault()
      moveHighlight(1)
    }
  } else if (e.key === 'ArrowUp') {
    if (open && rows.length > 0) {
      e.preventDefault()
      moveHighlight(-1)
    }
  } else if (e.key === 'Enter') {
    if (open && highlightedIndex >= 0 && rows[highlightedIndex]) {
      e.preventDefault()
      selectRow(rows[highlightedIndex])
    }
  } else if (completion && top && ((e.key === 'Tab' && !e.shiftKey) || (e.key === 'ArrowRight' && atEnd))) {
    e.preventDefault()
    setValue(top.item.label)
  } else if (e.key === 'Backspace' && !q && chosen) {
    e.preventDefault()
    pick(null)
  } else if (e.key === 'Escape') {
    if (q || chosen) {
      e.preventDefault()
      if (q) setValue('')
      else pick(null)
    } else {
      input.blur()
    }
  }
}

function handlePointerDown(e: PointerEvent) {
  if (e.target instanceof Element && e.target.closest('button, input, [role="option"]')) return
  e.preventDefault()
  inputEl?.focus()
}

function handleRootFocusOut(e: FocusEvent) {
  const root = e.currentTarget as HTMLElement
  if (!root.contains(e.relatedTarget as Node | null)) {
    focused = false
  }
}

function handleClear(e: MouseEvent) {
  e.stopPropagation()
  setValue('')
  inputEl?.focus()
}
</script>

<div
  role="search"
  class="lg-search {open || leaving ? 'lg-search--raised' : ''} {className}"
  data-glass-arrive={arrive ? '' : undefined}
  style:--glass-search-from={arrive ? SEARCH.arriveScale : undefined}
  style:--glass-search-ms={arrive ? `${SEARCH.arriveMs}ms` : undefined}
  onfocusin={() => (focused = true)}
  onfocusout={handleRootFocusOut}
  onpointerenter={(e) => {
    if (e.pointerType === 'mouse') hovered = true
  }}
  onpointerleave={() => (hovered = false)}
>
  <div
    bind:this={hostEl}
    role="group"
    data-glass-host=""
    data-state={open ? 'open' : 'closed'}
    class="lg-search__host {material === 'clear' ? 'lg-glass-fallback' : ''}"
    onpointerdown={handlePointerDown}
  >
    <GlassLayer
      {material}
      {tint}
      {blur}
      swell={false}
      droplet={apart ? 'apart' : 'merged'}
      restHeight={HEIGHT}
      optics={glassOptics}
    />

    <div bind:this={clipEl} class="lg-search__clip">
      <div
        class="lg-search__bar"
        style:padding-right={`${apart ? room + 8 : 14}px`}
        style:transition-duration={`${apart ? time.rowMs : time.rowBackMs}ms`}
      >
        <svg
          class="lg-search__lens"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>

        {#if chosen}
          <button
            type="button"
            class="lg-search__chip lg-search__chip--active"
            aria-label={chosen.label}
            aria-pressed="true"
            onclick={() => pick(null)}
          >
            {#if chosen.icon}
              {@render chosen.icon()}
            {/if}
            <span>{chosen.label}</span>
          </button>
        {/if}

        <div bind:this={roomEl} class="lg-search__field-wrap">
          <input
            {...rest}
            bind:this={inputEl}
            type="text"
            role="combobox"
            aria-label={label}
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-activedescendant={open && highlightedIndex >= 0 ? rowDomId(highlightedIndex) : undefined}
            autocomplete="off"
            autocorrect="off"
            spellcheck={false}
            enterkeyhint="search"
            {value}
            {placeholder}
            class="lg-search__input"
            oninput={handleInput}
            onkeydown={handleKeyDown}
          />

          {#if placeholder}
            <span
              aria-hidden="true"
              class="lg-search__placeholder"
              style:mask-image={flowWidth && !value ? FLOW_FADE : undefined}
              style:-webkit-mask-image={flowWidth && !value ? FLOW_FADE : undefined}
            >
              <span bind:this={sizerEl} class="lg-search__sizer">{placeholder}</span>
              {#if !value}
                {#if flowWidth}
                  <span
                    data-glass-marquee=""
                    class="lg-search__marquee"
                    style:--glass-marquee-duration={`${((flowWidth + SEARCH.flowGap) / Math.max(1, SEARCH.flowSpeed)).toFixed(2)}s`}
                  >
                    <span style:padding-right={`${SEARCH.flowGap}px`}>{placeholder}</span>
                    <span style:padding-right={`${SEARCH.flowGap}px`}>{placeholder}</span>
                  </span>
                {:else}
                  {placeholder}
                {/if}
              {/if}
            </span>
          {/if}

          {#if completion && top}
            <span aria-hidden="true" class="lg-search__completion">
              <span class="lg-search__completion-typed">{value}</span>
              <span class="lg-search__completion-rest">{completion}</span>
              {#if top.layer.label}
                <span class="lg-search__completion-layer"> — {top.layer.label}</span>
              {/if}
            </span>
          {/if}
        </div>

        {#if clearable && value !== ''}
          <button
            type="button"
            class="lg-search__clear"
            aria-label={clearLabel}
            onclick={handleClear}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" aria-hidden="true">
              <path d="M7 7l10 10M17 7 7 17" />
            </svg>
          </button>
        {:else if open && top && !melting && (top.item.icon || top.layer.icon)}
          <span aria-hidden="true" class="lg-search__top-icon">
            {#if top.item.icon}
              {@render top.item.icon()}
            {:else if top.layer.icon}
              {@render top.layer.icon()}
            {/if}
          </span>
        {/if}
      </div>

      <div bind:this={bodyEl} class="lg-search__body">
        {#if open || leaving}
          <div aria-hidden="true" class="lg-search__divider"></div>
        {/if}

        {#if children}
          {#if open}
            <div class="lg-search__custom">
              {@render children({ query: value, close })}
            </div>
          {/if}
        {:else}
          {#if (open || leaving) && shown.chips.length > 1}
            <div class="lg-search__chips">
              {#each shown.chips as l (l.value)}
                <button
                  type="button"
                  data-glass-pick=""
                  aria-pressed="false"
                  tabindex={open ? 0 : -1}
                  class="lg-search__chip"
                  onclick={() => pick(l.value)}
                >
                  {#if l.icon}
                    {@render l.icon()}
                  {/if}
                  <span>{l.label}</span>
                </button>
              {/each}
            </div>
          {/if}

          <div
            id={listboxId}
            role="listbox"
            class="lg-search__list"
            class:lg-search__list--padded={open && rows.length > 0}
          >
            {#if open}
              {#each rows as row, i (row.key)}
                <div
                  id={rowDomId(i)}
                  role="option"
                  tabindex="-1"
                  aria-selected={i === highlightedIndex}
                  aria-disabled={row.item.disabled || undefined}
                  data-glass-item=""
                  data-highlighted={i === highlightedIndex ? '' : undefined}
                  data-disabled={row.item.disabled ? '' : undefined}
                  data-pending={pendingKey === row.key ? '' : undefined}
                  class="lg-search__row"
                  onpointermove={() => {
                    if (!row.item.disabled && highlightedIndex !== i) highlightedIndex = i
                  }}
                  onclick={() => selectRow(row)}
                  onkeydown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      selectRow(row)
                    }
                  }}
                >
                  {#if row.item.icon || row.layer.icon}
                    <span aria-hidden="true" class="lg-search__row-icon">
                      {#if row.item.icon}
                        {@render row.item.icon()}
                      {:else if row.layer.icon}
                        {@render row.layer.icon()}
                      {/if}
                    </span>
                  {/if}
                  <span class="lg-search__row-text">
                    <span class="lg-search__row-label">{row.item.label}</span>
                    {#if row.item.description}
                      <span class="lg-search__row-desc">{row.item.description}</span>
                    {/if}
                  </span>
                  {#if shown.root && row.layer.label}
                    <span class="lg-search__row-layer">{row.layer.label}</span>
                  {/if}
                </div>
              {/each}
            {/if}
          </div>

          {#if leaving && shown.rows.length > 0}
            <div aria-hidden="true" class="lg-search__list lg-search__list--padded lg-search__list--leaving">
              {#each shown.rows as row, i (row.key)}
                <div
                  data-highlighted={i === 0 ? '' : undefined}
                  class="lg-search__row"
                >
                  {#if row.item.icon || row.layer.icon}
                    <span aria-hidden="true" class="lg-search__row-icon">
                      {#if row.item.icon}
                        {@render row.item.icon()}
                      {:else if row.layer.icon}
                        {@render row.layer.icon()}
                      {/if}
                    </span>
                  {/if}
                  <span class="lg-search__row-text">
                    <span class="lg-search__row-label">{row.item.label}</span>
                    {#if row.item.description}
                      <span class="lg-search__row-desc">{row.item.description}</span>
                    {/if}
                  </span>
                  {#if shown.root && row.layer.label}
                    <span class="lg-search__row-layer">{row.layer.label}</span>
                  {/if}
                </div>
              {/each}
            </div>
          {/if}

          {#if open && !loading && rows.length === 0}
            <div class="lg-search__empty">
              {#if typeof empty === 'string'}
                {empty}
              {:else}
                {@render empty()}
              {/if}
            </div>
          {/if}
        {/if}
      </div>
    </div>

    {#each droplets as l, i (l.value)}
      <button
        type="button"
        data-glass-drop=""
        aria-label={l.label}
        title={l.label}
        aria-pressed="false"
        aria-hidden={!apart || undefined}
        tabindex={apart ? 0 : -1}
        class="lg-search__droplet"
        class:lg-search__droplet--hidden={!apart}
        style:right={`${(droplets.length - 1 - i) * (HEIGHT + SEARCH.gap)}px`}
        onclick={() => pick(l.value)}
      >
        <span aria-hidden="true" data-glass-fallback="" class="lg-search__droplet-fallback"></span>
        <span
          aria-hidden="true"
          class="lg-search__droplet-icon"
          style:opacity={`clamp(0, ${focusExpr}, 1)`}
          style:scale={`calc(${SEARCH.iconScale} + ${1 - SEARCH.iconScale} * clamp(0, ${focusExpr}, 1))`}
          style:filter={`blur(calc((1 - clamp(0, ${focusExpr}, 1)) * ${SEARCH.iconBlur}px))`}
        >
          {#if l.icon}
            {@render l.icon()}
          {/if}
        </span>
      </button>
    {/each}
  </div>
</div>

<style>
@keyframes lg-search-in {
  from {
    opacity: 0;
    scale: var(--glass-search-from, 1.1);
    filter: blur(4px);
  }
}

@keyframes lg-search-fade {
  from {
    opacity: 0;
  }
}

.lg-search[data-glass-arrive] {
  animation: lg-search-in var(--glass-search-ms, 149ms) cubic-bezier(0.2, 0.9, 0.3, 1.12);
}

.lg-search {
  position: relative;
  height: 48px;
  width: 20rem;
  max-width: 100%;
}

.lg-search--raised {
  z-index: 20;
}

.lg-search__host {
  position: absolute;
  inset-inline: 0;
  top: 0;
  height: 48px;
  border-radius: 24px;
  font-size: 16px;
  cursor: text;
  box-sizing: border-box;
}

.lg-search__clip {
  position: absolute;
  inset-inline: 0;
  top: 0;
  height: 48px;
  overflow: hidden;
  border-radius: inherit;
}

.lg-search__bar {
  display: flex;
  height: 48px;
  align-items: center;
  gap: 0.625rem;
  padding-left: 1rem;
  box-sizing: border-box;
  transition: padding 250ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.lg-search__lens {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  opacity: 0.6;
}

.lg-search__field-wrap {
  position: relative;
  height: 100%;
  min-width: 0;
  flex: 1 1 0%;
}

.lg-search__input {
  position: relative;
  width: 100%;
  height: 100%;
  border: 0;
  padding: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 500;
  outline: none;
}

.lg-search__input::placeholder {
  color: transparent;
}

.lg-search__placeholder {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  overflow: hidden;
  white-space: pre;
  pointer-events: none;
  color: currentColor;
  opacity: 0.5;
}

.lg-search__sizer {
  position: absolute;
  visibility: hidden;
}

.lg-search__marquee {
  display: flex;
  width: max-content;
}

.lg-search__completion {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  overflow: hidden;
  white-space: pre;
  font-weight: 500;
  pointer-events: none;
}

.lg-search__completion-typed {
  visibility: hidden;
}

.lg-search__completion-rest {
  border-radius: 5px;
  background: color-mix(in srgb, currentColor 15%, transparent);
}

.lg-search__completion-layer {
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 400;
  opacity: 0.5;
}

.lg-search__clear {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: 9999px;
  flex-shrink: 0;
  background: color-mix(in srgb, currentColor 10%, transparent);
  color: inherit;
  opacity: 0.75;
  cursor: pointer;
  outline: none;
  transition:
    opacity 150ms ease,
    background-color 150ms ease;
}

.lg-search__clear:hover {
  opacity: 1;
  background: color-mix(in srgb, currentColor 18%, transparent);
}

.lg-search__clear:focus-visible {
  outline: 2px solid #3291ff;
  outline-offset: 2px;
}

.lg-search__clear svg {
  width: 14px;
  height: 14px;
}

.lg-search__top-icon {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  flex-shrink: 0;
}

.lg-search__top-icon :global(svg) {
  width: 20px;
  height: 20px;
}

.lg-search__divider {
  margin-inline: 1rem;
  height: 1px;
  background: color-mix(in srgb, currentColor 10%, transparent);
}

.lg-search__chips {
  display: flex;
  gap: 0.375rem;
  overflow-x: auto;
  padding: 0.625rem 0.75rem 0;
  scrollbar-width: none;
}

.lg-search__chips::-webkit-scrollbar {
  display: none;
}

.lg-search__chip {
  display: inline-flex;
  height: 28px;
  flex-shrink: 0;
  align-items: center;
  gap: 0.375rem;
  border: 0;
  border-radius: 9999px;
  padding: 0 0.625rem 0 0.5rem;
  background: color-mix(in srgb, currentColor 10%, transparent);
  color: inherit;
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  outline: none;
  user-select: none;
}

.lg-search__chip:hover {
  background: color-mix(in srgb, currentColor 15%, transparent);
}

.lg-search__chip:focus-visible {
  outline: 2px solid #3291ff;
  outline-offset: 2px;
}

.lg-search__chip :global(svg) {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}

.lg-search__list {
  max-height: min(20rem, 60vh);
  overflow-y: auto;
  overscroll-behavior: contain;
  outline: none;
}

.lg-search__list--padded {
  padding: 0.375rem;
}

.lg-search__list--leaving {
  overflow: hidden;
}

.lg-search__row {
  display: flex;
  min-height: 44px;
  align-items: center;
  gap: 0.75rem;
  border-radius: 1rem;
  padding: 0.375rem 0.625rem;
  cursor: pointer;
  outline: none;
  user-select: none;
  box-sizing: border-box;
}

.lg-search__row[data-highlighted] {
  background: color-mix(in srgb, currentColor 10%, transparent);
}

.lg-search__row[data-disabled] {
  cursor: not-allowed;
  opacity: 0.4;
}

.lg-search__row[data-pending] {
  opacity: 0.6;
}

.lg-search__row-icon {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  flex-shrink: 0;
}

.lg-search__row-icon :global(svg) {
  width: 20px;
  height: 20px;
}

.lg-search__row-text {
  min-width: 0;
  flex: 1 1 0%;
}

.lg-search__row-label {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 15px;
  line-height: 1.25rem;
  font-weight: 500;
}

.lg-search__row-desc {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  line-height: 1rem;
  opacity: 0.6;
}

.lg-search__row-layer {
  flex-shrink: 0;
  padding-right: 0.25rem;
  font-size: 12px;
  opacity: 0.5;
}

.lg-search__empty {
  padding: 1.5rem 1rem;
  text-align: center;
  font-size: 14px;
  opacity: 0.6;
}

.lg-search__custom {
  max-height: min(20rem, 60vh);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0.375rem;
}

.lg-search__droplet {
  position: absolute;
  top: 0;
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  padding: 0;
  border: 0;
  border-radius: 9999px;
  background: transparent;
  color: inherit;
  cursor: pointer;
  outline: none;
  translate: var(--glass-drop-x, 0px) 0;
  scale: var(--glass-drop-size, 1);
}

.lg-search__droplet:focus-visible {
  outline: 2px solid #3291ff;
  outline-offset: 2px;
}

.lg-search__droplet--hidden {
  pointer-events: none;
}

:global([data-glass-host]:not([data-glass-ready])) .lg-search__droplet--hidden {
  opacity: 0;
}

.lg-search__droplet-fallback {
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: 9999px;
  border: 1px solid rgba(0, 0, 0, 0.1);
  background: rgba(255, 255, 255, 0.7);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
}

:global([data-theme='dark']) .lg-search__droplet-fallback {
  border-color: rgba(255, 255, 255, 0.15);
  background: rgba(23, 23, 23, 0.7);
}

@media (prefers-color-scheme: dark) {
  :global(:root:not([data-theme='light'])) .lg-search__droplet-fallback {
    border-color: rgba(255, 255, 255, 0.15);
    background: rgba(23, 23, 23, 0.7);
  }
}

.lg-search__droplet-icon {
  display: grid;
  place-items: center;
}

.lg-search__droplet-icon :global(svg) {
  width: 20px;
  height: 20px;
}

@media (prefers-reduced-motion: reduce) {
  .lg-search[data-glass-arrive] {
    animation: lg-search-fade 0.15s ease-out;
  }
  .lg-search__bar {
    transition: none;
  }
}
</style>
