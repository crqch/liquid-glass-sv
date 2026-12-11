<script module lang="ts">
import type { Snippet } from 'svelte'
import type { GlassMaterial, GlassOptics } from './GlassLayer.svelte'
import type { GlassTempo } from './engine'

export type GlassAccordionVariant = 'basic' | 'tiles'

export type GlassAccordionItem = {
  value: string
  title: string | Snippet
  content: string | Snippet
  disabled?: boolean
  badge?: string | Snippet
  icon?: Snippet
}

export type GlassAccordionProps = {
  items: readonly GlassAccordionItem[]
  value?: string | string[] | null
  onValueChange?: (value: string | string[] | null) => void
  multiple?: boolean
  collapsible?: boolean
  variant?: GlassAccordionVariant
  bounce?: boolean
  tempo?: GlassTempo
  material?: GlassMaterial
  tint?: number
  blur?: number
  optics?: GlassOptics
  disabled?: boolean
  class?: string
  style?: string
  [key: string]: unknown
}
</script>

<script lang="ts">
// GlassAccordion — a list of liquid glass panels or parting tiles.
// Svelte port of bilalgursen/liquid-glass (MIT).

import { onMount, tick } from 'svelte'
import GlassLayer from './GlassLayer.svelte'
import { followGlass } from './follow'
import { getGlassEngine, onGlassTempo, tempoOf } from './engine'

const STIFFNESS = 300
const DAMPING = { bounce: 20, flat: 35 }
const TILES_QUICK = { stiffness: 545, bounce: 35, flat: 47 }
const GAP = 10
const CORNER = 18

const DEFAULT_TINT = 0.6
const DEFAULT_BLUR = 10.25
const BASE_OPTICS: GlassOptics = {
  bendMode: 'radial',
  borderColor: '#000000',
  borderAlpha: 0.08,
  borderWidth: 0.3,
  frostMix: 0.89,
  frostEdge: 1.15,
  saturation: 1.5,
  refraction: 1,
  bendDepth: 0.7,
  bendCurve: 12,
  dispersion: 0,
  magnify: 0,
  light: 0,
  cursorLight: false,
  shadow: 0,
}
const DARK_OPTICS = {
  tintColor: '#000000',
  borderColor: '#ffffff',
  borderAlpha: 0.79,
}
const SLACK = { y: 256 }
const ITEM_SELECTOR = '[data-glass-accordion-item]'

let {
  items,
  value = $bindable<string | string[] | null>(null),
  onValueChange,
  multiple = false,
  collapsible = true,
  variant = 'basic',
  bounce = true,
  tempo,
  material = 'clear',
  tint = DEFAULT_TINT,
  blur = DEFAULT_BLUR,
  optics,
  disabled = false,
  class: className = '',
  style = '',
  ...rest
}: GlassAccordionProps = $props()

const uid = $props.id()

let rootEl = $state<HTMLDivElement | null>(null)
let globalTempo = $state<GlassTempo>(tempoOf())
const isQuick = $derived((tempo ?? globalTempo) === 'quick')

const feel = $derived(
  isQuick
    ? { k: TILES_QUICK.stiffness, c: bounce && variant === 'tiles' ? TILES_QUICK.bounce : TILES_QUICK.flat }
    : { k: STIFFNESS, c: bounce && variant === 'tiles' ? DAMPING.bounce : DAMPING.flat },
)

const mergedOptics = $derived<GlassOptics>({
  ...BASE_OPTICS,
  ...optics,
  dark: {
    ...DARK_OPTICS,
    tint,
    ...(optics?.borderColor ? { borderColor: optics.borderColor } : null),
    ...(optics?.borderAlpha !== undefined ? { borderAlpha: optics.borderAlpha } : null),
    ...optics?.dark,
  },
})

const rootStyle = $derived(
  `--glass-accordion-tint: ${Math.min(1, Math.max(0, tint)) * 100}%;` +
    `--glass-accordion-blur: ${Math.max(0, blur)}px;` +
    (style ? ` ${style}` : ''),
)

function isItemOpen(itemValue: string): boolean {
  if (multiple) {
    return Array.isArray(value) ? value.includes(itemValue) : value === itemValue
  }
  return Array.isArray(value) ? value[0] === itemValue : value === itemValue
}

function toggleItem(item: GlassAccordionItem) {
  if (disabled || item.disabled) return
  let next: string | string[] | null
  if (multiple) {
    const current = Array.isArray(value) ? value : value ? [value] : []
    if (current.includes(item.value)) {
      if (!collapsible && current.length <= 1) return
      next = current.filter((v) => v !== item.value)
    } else {
      next = [...current, item.value]
    }
  } else {
    const currentlyOpen = isItemOpen(item.value)
    if (currentlyOpen) {
      if (!collapsible) return
      next = null
    } else {
      next = item.value
    }
  }
  value = next
  onValueChange?.(next)
}

const triggerEls = new Map<string, HTMLButtonElement>()

function registerTrigger(node: HTMLButtonElement, itemValue: string) {
  triggerEls.set(itemValue, node)
  return {
    update(nextValue: string) {
      if (nextValue !== itemValue) {
        if (triggerEls.get(itemValue) === node) triggerEls.delete(itemValue)
        itemValue = nextValue
        triggerEls.set(itemValue, node)
      }
    },
    destroy() {
      if (triggerEls.get(itemValue) === node) triggerEls.delete(itemValue)
    },
  }
}

function handleTriggerKeyDown(event: KeyboardEvent, currentItem: GlassAccordionItem) {
  if (disabled) return
  const enabled = items.filter((i) => !i.disabled)
  if (!enabled.length) return

  let target: GlassAccordionItem | undefined
  if (event.key === 'ArrowDown') {
    const idx = enabled.findIndex((i) => i.value === currentItem.value)
    target = enabled[(idx + 1) % enabled.length]
  } else if (event.key === 'ArrowUp') {
    const idx = enabled.findIndex((i) => i.value === currentItem.value)
    target = enabled[(idx - 1 + enabled.length) % enabled.length]
  } else if (event.key === 'Home') {
    target = enabled[0]
  } else if (event.key === 'End') {
    target = enabled[enabled.length - 1]
  }

  if (target) {
    event.preventDefault()
    triggerEls.get(target.value)?.focus()
  }
}

// ── Spring motion for panels & tiles ──

type SpringState = { x: number; v: number; to: number }
type ItemMotion = {
  height: SpringState
  settled: boolean
  open: boolean
  marginTop: SpringState
  marginBottom: SpringState
  top: SpringState
  bottom: SpringState
}

const px = (n: number) => `${n.toFixed(2)}px`
const makeSpring = (x: number): SpringState => ({ x, v: 0, to: x })

function stepSpringValue(s: SpringState, stiffness: number, damping: number, dt: number): boolean {
  if (s.x === s.to && s.v === 0) return false
  const slices = Math.max(1, Math.ceil(dt / 0.00025))
  const h = dt / slices
  for (let i = 0; i < slices; i++) {
    s.v += (-stiffness * (s.x - s.to) - damping * s.v) * h
    s.x += s.v * h
  }
  if (Math.abs(s.x - s.to) < 0.05 && Math.abs(s.v) < 0.5) {
    s.x = s.to
    s.v = 0
    return false
  }
  return true
}

const itemMotions = new WeakMap<HTMLElement, ItemMotion>()
const placedBoxes = new WeakMap<HTMLElement, string>()
let animRunning = false
let engineRelease: (() => void) | null = null
let rafId = 0
let lastTime = 0

function followHosts(hosts: HTMLElement[], own: Set<HTMLElement>) {
  for (const host of hosts) {
    const box = host.getBoundingClientRect()
    const at = `${box.left.toFixed(2)}|${box.top.toFixed(2)}|${box.width.toFixed(2)}|${box.height.toFixed(2)}`
    if (!own.has(host) && at === placedBoxes.get(host)) continue
    placedBoxes.set(host, at)
    host.dispatchEvent(new Event('glass-measure'))
  }
}

function getHosts(): HTMLElement[] {
  if (!rootEl) return []
  return ([...rootEl.children] as HTMLElement[]).filter((el) => el.hasAttribute('data-glass-accordion-item'))
}

function getPanel(host: HTMLElement): HTMLElement | undefined {
  return ([...host.children] as HTMLElement[]).find((el) => el.hasAttribute('data-glass-accordion-panel'))
}

function writeMotion(host: HTMLElement, motion: ItemMotion) {
  if (variant === 'tiles') {
    const s = host.style
    const edges =
      motion.marginTop.x !== motion.marginTop.to ||
      motion.marginBottom.x !== motion.marginBottom.to ||
      motion.top.x !== motion.top.to ||
      motion.bottom.x !== motion.bottom.to
    if (edges) {
      const top = px(Math.max(0, motion.top.x))
      const bottom = px(Math.max(0, motion.bottom.x))
      s.marginTop = px(motion.marginTop.x)
      s.marginBottom = px(motion.marginBottom.x)
      s.borderTopLeftRadius = s.borderTopRightRadius = top
      s.borderBottomLeftRadius = s.borderBottomRightRadius = bottom
    } else {
      s.marginTop =
        s.marginBottom =
        s.borderTopLeftRadius =
        s.borderTopRightRadius =
        s.borderBottomLeftRadius =
        s.borderBottomRightRadius =
          ''
    }
  } else {
    host.style.marginTop = ''
    host.style.marginBottom = ''
    host.style.borderTopLeftRadius = ''
    host.style.borderTopRightRadius = ''
    host.style.borderBottomLeftRadius = ''
    host.style.borderBottomRightRadius = ''
  }

  const panel = getPanel(host)
  if (panel) {
    panel.style.height = motion.settled ? '' : px(Math.max(0, motion.height.x))
    panel.style.marginBottom = motion.settled || motion.height.x >= 0 ? '' : px(motion.height.x)
  }
}

function advanceFrames(dt: number): boolean {
  const { k, c } = feel
  const hosts = getHosts()
  const own = new Set<HTMLElement>()
  let moving = false

  for (const host of hosts) {
    const motion = itemMotions.get(host)
    if (!motion) continue
    const springs = [motion.height, motion.marginTop, motion.marginBottom, motion.top, motion.bottom]
    const was = springs.map((s) => s.x)
    const heightMoving = stepSpringValue(motion.height, k, c, dt)
    const edgesMoving =
      variant === 'tiles'
        ? [motion.marginTop, motion.marginBottom, motion.top, motion.bottom]
            .map((s) => stepSpringValue(s, k, c, dt))
            .some(Boolean)
        : false

    const settles = !heightMoving && motion.height.to > 0 && !motion.settled
    if (settles) motion.settled = true
    writeMotion(host, motion)

    if (settles || springs.some((s, i) => s.x !== was[i])) own.add(host)
    moving ||= heightMoving || edgesMoving
  }

  followHosts(hosts, own)
  animRunning = moving
  return moving
}

function startFrames() {
  if (animRunning) return
  animRunning = true
  const engine = getGlassEngine()
  if (engine) {
    engineRelease?.()
    engineRelease = engine.drive((dt) => advanceFrames(dt))
  } else {
    lastTime = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.064, Math.max(0, (now - lastTime) / 1000))
      lastTime = now
      if (advanceFrames(dt)) {
        rafId = requestAnimationFrame(tick)
      } else {
        rafId = 0
      }
    }
    rafId = requestAnimationFrame(tick)
  }
}

function stopFrames() {
  animRunning = false
  engineRelease?.()
  engineRelease = null
  if (rafId) {
    cancelAnimationFrame(rafId)
    rafId = 0
  }
}

function aimAll(still: boolean) {
  if (!rootEl) return
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const hosts = getHosts()
  const openFlags = hosts.map((h) => h.hasAttribute('data-open'))
  const own = new Set<HTMLElement>()
  let moving = false

  hosts.forEach((host, i) => {
    const above = i > 0 && openFlags[i - 1]
    const below = i < hosts.length - 1 && openFlags[i + 1]
    const rest =
      variant === 'tiles'
        ? {
            marginTop: openFlags[i] ? GAP : i === 0 || above ? 0 : -1,
            marginBottom: openFlags[i] ? GAP : 0,
            top: openFlags[i] || i === 0 || above ? CORNER : 0,
            bottom: openFlags[i] || i === hosts.length - 1 || below ? CORNER : 0,
          }
        : { marginTop: 0, marginBottom: 0, top: 0, bottom: 0 }

    const panel = getPanel(host)
    let motion = itemMotions.get(host)
    if (!motion) {
      motion = {
        height: makeSpring(0),
        settled: openFlags[i],
        open: openFlags[i],
        marginTop: makeSpring(rest.marginTop),
        marginBottom: makeSpring(rest.marginBottom),
        top: makeSpring(rest.top),
        bottom: makeSpring(rest.bottom),
      }
      itemMotions.set(host, motion)
      writeMotion(host, motion)
      return
    }

    motion.open = openFlags[i]
    motion.marginTop.to = rest.marginTop
    motion.marginBottom.to = rest.marginBottom
    motion.top.to = rest.top
    motion.bottom.to = rest.bottom

    if (openFlags[i]) {
      if (!motion.settled) {
        motion.height.to = (panel?.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0
      }
    } else {
      if (motion.settled) {
        motion.height.x = panel?.offsetHeight ?? 0
        motion.height.v = 0
        motion.settled = false
      }
      motion.height.to = 0
    }

    const springs = [motion.height, motion.marginTop, motion.marginBottom, motion.top, motion.bottom]
    const jumps = still || reduced
    if (jumps) {
      for (const s of springs) {
        s.x = s.to
        s.v = 0
      }
      if (openFlags[i]) motion.settled = true
    }

    const turned = springs.some((s) => s.x !== s.to || s.v !== 0)
    writeMotion(host, motion)
    if (turned || jumps) own.add(host)
    moving ||= turned
  })

  followHosts(hosts, own)
  if (moving) {
    startFrames()
    followGlass(rootEl, isQuick ? 320 : 700)
  }
}

let mounted = false

onMount(() => {
  const stopTempo = onGlassTempo(() => {
    globalTempo = tempoOf()
  })
  aimAll(true)
  mounted = true
  return () => {
    stopTempo()
    stopFrames()
  }
})

$effect(() => {
  // Re-aim whenever value, variant, or items change after mount.
  void value
  void variant
  void items.length
  if (!mounted) return
  tick().then(() => {
    aimAll(false)
  })
})
</script>

<div
  bind:this={rootEl}
  data-glass-accordion=""
  data-variant={variant}
  class="lg-accordion lg-accordion--{variant} {className}"
  style={rootStyle}
  {...rest}
>
  {#each items as item (item.value)}
    {@const open = isItemOpen(item.value)}
    {@const itemDisabled = disabled || Boolean(item.disabled)}
    {@const triggerId = `${uid}-trigger-${item.value}`}
    {@const panelId = `${uid}-panel-${item.value}`}
    <div
      data-glass-host=""
      data-glass-accordion-item={item.value}
      data-material={material}
      data-open={open ? '' : undefined}
      data-closed={open ? undefined : ''}
      data-disabled={itemDisabled ? '' : undefined}
      class="lg-accordion-item"
    >
      <!-- GlassLayer must be the host's first child. -->
      <GlassLayer
        {material}
        {tint}
        {blur}
        swell={false}
        slack={SLACK}
        except={ITEM_SELECTOR}
        optics={mergedOptics}
      />
      <span aria-hidden="true" class="lg-accordion-shadow"></span>

      <h3 class="lg-accordion-heading">
        <button
          type="button"
          id={triggerId}
          aria-expanded={open}
          aria-controls={panelId}
          disabled={itemDisabled}
          data-disabled={itemDisabled ? '' : undefined}
          class="lg-accordion-trigger"
          use:registerTrigger={item.value}
          onclick={() => toggleItem(item)}
          onkeydown={(e) => handleTriggerKeyDown(e, item)}
        >
          <span class="lg-accordion-trigger-main">
            {#if item.icon}
              <span class="lg-accordion-icon" aria-hidden="true">
                {@render item.icon()}
              </span>
            {/if}
            <span class="lg-accordion-title">
              {#if typeof item.title === 'string'}
                {item.title}
              {:else}
                {@render item.title()}
              {/if}
            </span>
          </span>

          <span class="lg-accordion-trigger-meta">
            {#if item.badge !== undefined}
              <span class="lg-accordion-badge">
                {#if typeof item.badge === 'string'}
                  {item.badge}
                {:else}
                  {@render item.badge()}
                {/if}
              </span>
            {/if}
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="lg-accordion-chevron"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </button>
      </h3>

      <div
        id={panelId}
        role="region"
        aria-labelledby={triggerId}
        data-glass-accordion-panel=""
        data-open={open ? '' : undefined}
        data-closed={open ? undefined : ''}
        aria-hidden={!open}
        class="lg-accordion-panel"
        style:--panel-vis-duration={isQuick ? '400ms' : '700ms'}
      >
        <div class="lg-accordion-panel-inner">
          {#if typeof item.content === 'string'}
            {item.content}
          {:else}
            {@render item.content()}
          {/if}
        </div>
      </div>
    </div>
  {/each}
</div>

<style>
  .lg-accordion {
    display: flex;
    flex-direction: column;
    width: 100%;
    position: relative;
    isolation: isolate;
  }

  .lg-accordion--basic {
    gap: 0.5rem;
  }

  .lg-accordion--tiles {
    gap: 0;
  }

  .lg-accordion-item {
    position: relative;
    padding-inline: 1.5rem;
    border: 1px solid rgb(0 0 0 / 0.08);
    background-color: rgb(255 255 255 / var(--glass-accordion-tint, 60%));
    color: #171717;
    -webkit-backdrop-filter: blur(var(--glass-accordion-blur, 10.25px)) saturate(1.5);
    backdrop-filter: blur(var(--glass-accordion-blur, 10.25px)) saturate(1.5);
  }

  .lg-accordion--basic .lg-accordion-item {
    border-radius: 16px;
  }

  .lg-accordion--tiles .lg-accordion-item {
    border-radius: 0;
  }

  .lg-accordion--tiles .lg-accordion-item:first-child {
    border-top-left-radius: 18px;
    border-top-right-radius: 18px;
  }

  .lg-accordion--tiles .lg-accordion-item:last-child {
    border-bottom-left-radius: 18px;
    border-bottom-right-radius: 18px;
  }

  .lg-accordion--tiles .lg-accordion-item[data-open] {
    margin-block: 10px;
    border-radius: 18px;
  }

  .lg-accordion--tiles .lg-accordion-item[data-open] + .lg-accordion-item {
    border-top-left-radius: 18px;
    border-top-right-radius: 18px;
  }

  .lg-accordion--tiles .lg-accordion-item:has(+ .lg-accordion-item[data-open]) {
    border-bottom-left-radius: 18px;
    border-bottom-right-radius: 18px;
  }

  .lg-accordion--tiles .lg-accordion-item[data-closed] + .lg-accordion-item[data-closed] {
    margin-top: -1px;
  }

  .lg-accordion-item:global([data-glass-tone='light']) {
    color: #171717;
  }

  .lg-accordion-item:global([data-glass-tone='dark']) {
    color: #ffffff;
  }

  @media (prefers-color-scheme: dark) {
    :global(:root:not([data-theme='light'])) .lg-accordion-item {
      border-color: rgb(255 255 255 / 0.08);
      background-color: rgb(0 0 0 / var(--glass-accordion-tint, 60%));
      color: #ffffff;
    }
  }

  :global(.dark) .lg-accordion-item,
  :global([data-theme='dark']) .lg-accordion-item {
    border-color: rgb(255 255 255 / 0.08);
    background-color: rgb(0 0 0 / var(--glass-accordion-tint, 60%));
    color: #ffffff;
  }

  .lg-accordion-shadow {
    pointer-events: none;
    position: absolute;
    inset: 0;
    border-radius: inherit;
    box-shadow: 0 1px 2px rgb(0 0 0 / 0.05);
    z-index: -2;
  }

  .lg-accordion-heading {
    margin: 0;
    display: flex;
    font-size: inherit;
    font-weight: inherit;
  }

  .lg-accordion-trigger {
    position: relative;
    z-index: 1;
    display: flex;
    flex: 1 1 auto;
    width: 100%;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding-block: 0.75rem;
    border: 0;
    border-radius: 0.5rem;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 1rem;
    font-weight: 600;
    text-align: left;
    cursor: pointer;
    outline: none;
    -webkit-tap-highlight-color: transparent;
  }

  .lg-accordion-trigger:hover:not(:disabled) .lg-accordion-title {
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .lg-accordion-trigger:focus-visible {
    outline: 2px solid #3291ff;
    outline-offset: 2px;
  }

  .lg-accordion-trigger[data-disabled] {
    cursor: not-allowed;
    opacity: 0.4;
  }

  .lg-accordion-trigger-main {
    display: inline-flex;
    align-items: center;
    gap: 0.625rem;
    min-width: 0;
  }

  .lg-accordion-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    opacity: 0.85;
  }

  .lg-accordion-title {
    line-height: 1.4;
  }

  .lg-accordion-trigger-meta {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    flex-shrink: 0;
  }

  .lg-accordion-badge {
    display: inline-flex;
    align-items: center;
    padding: 0.125rem 0.5rem;
    border-radius: 9999px;
    font-size: 0.75rem;
    font-weight: 500;
    background: rgb(128 128 128 / 0.16);
    color: inherit;
    opacity: 0.85;
  }

  .lg-accordion-chevron {
    pointer-events: none;
    width: 1rem;
    height: 1rem;
    flex-shrink: 0;
    opacity: 0.6;
    transition: transform 200ms ease;
  }

  .lg-accordion-item[data-open] .lg-accordion-chevron {
    transform: rotate(180deg);
  }

  .lg-accordion-panel {
    position: relative;
    z-index: 1;
    overflow: hidden;
    transition: visibility var(--panel-vis-duration, 700ms);
  }

  .lg-accordion-panel[data-closed] {
    visibility: hidden;
  }

  .lg-accordion-panel-inner {
    padding-bottom: 0.75rem;
    font-size: 0.9375rem;
    line-height: 1.625;
    color: color-mix(in srgb, currentColor 74%, transparent);
    transition:
      opacity 300ms cubic-bezier(0.22, 1, 0.36, 1),
      filter 300ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .lg-accordion-panel[data-closed] .lg-accordion-panel-inner {
    opacity: 0;
    filter: blur(2px);
  }

  @media (prefers-reduced-motion: reduce) {
    .lg-accordion-chevron,
    .lg-accordion-panel,
    .lg-accordion-panel-inner {
      transition: none;
    }
    .lg-accordion-panel-inner {
      filter: none;
    }
  }
</style>
