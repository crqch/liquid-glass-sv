<script lang="ts">
// GlassToaster — news that arrives on the page.
// Svelte port of bilalgursen/liquid-glass (MIT).
// The page leans in towards the place the toast is about to stand, the toast comes up out of it,
// and a ripple runs out as the page lets go (glass-gather.ts). Toasts pile up behind the newest
// one. Press the pile and it opens into a list under a header of two glass buttons: one shows
// less, one clears it. Each toast is swiped away, closed from its corner, or leaves by itself.

import { untrack, type Snippet } from 'svelte'
import GlassButton from './GlassButton.svelte'
import GlassLayer, { type GlassOptics } from './GlassLayer.svelte'
import GlassReveal from './GlassReveal.svelte'
import { getGlassEngine } from './engine'
import { GATHER, canGather, gatherPage } from './glass-gather'
import {
  glassToastStore,
  type GlassToastItem,
  type GlassToastPosition,
  type GlassToastSwipeDirection,
} from './glass-toast-store.svelte'

export type GlassToasterProps = {
  /** Stack placement on the screen (default `'top-end'`). */
  position?: GlassToastPosition
  /** Maximum visible toasts when collapsed (default `3`). */
  maxVisible?: number
  /** Keep the stack permanently expanded as a list. */
  expanded?: boolean
  /** The page leans in towards a toast as it arrives, and ripples as it lets go (default `true`). */
  gather?: boolean
  /** Distance from the edges of the screen, in px (default `16`). */
  offset?: number
  /** Optional heading shown in the expanded list header. */
  title?: string | Snippet
  /** Labels for the expanded list header buttons. */
  labels?: { less?: string; clear?: string }
  /** Clear glass tint (0–1, default `0.6`). */
  tint?: number
  /** Clear glass frost blur in px (default `10.25`). */
  blur?: number
  /** Fine-tuning of the toasts' glass, merged over their defaults. */
  optics?: GlassOptics
  /** Accessible label for the toast region. */
  'aria-label'?: string
  /** Optional custom renderer for each toast's inner content. */
  children?: Snippet<[GlassToastItem]>
  class?: string
  style?: string
}

let {
  position = 'top-end',
  maxVisible = 3,
  expanded = false,
  gather = true,
  offset = 16,
  title,
  labels,
  tint = 0.6,
  blur = 10.25,
  optics,
  'aria-label': ariaLabel = 'Notifications',
  children,
  class: className = '',
  style,
}: GlassToasterProps = $props()

const OPTICS: GlassOptics = {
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

const DARK = {
  tintColor: '#000000',
  borderColor: '#ffffff',
  borderAlpha: 0.79,
}

const SLACK = { x: 96, y: 240, fixedWidth: true }
const GAP = 10
const ROW = 44
const HEAD = ROW + 10
const LEAD = 48

const HAZE = { x: 40, top: 50, bottom: 40, rampX: 143, rampTop: 120, rampBottom: 0, layers: 4, peak: 2 }
const ARRIVE = { wait: 0.5, from: 0.8, mass: 1, stiffness: 256, damping: 19.2, haze: 40 }
const LEAVE = { time: 0.15, blur: 10, scale: 1.03 }

function springEasing({ mass, stiffness, damping }: { mass: number; stiffness: number; damping: number }) {
  const omega = Math.sqrt(Math.max(1, stiffness) / Math.max(0.05, mass))
  const zeta = Math.max(0.05, damping / (2 * Math.sqrt(Math.max(1, stiffness) * Math.max(0.05, mass))))
  const time = Math.min(3, Math.max(0.15, Math.log(500) / (Math.min(zeta, 1) * omega)))
  const at = (t: number) => {
    if (zeta < 1) {
      const wd = omega * Math.sqrt(1 - zeta * zeta)
      return 1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t))
    }
    return 1 - Math.exp(-omega * t) * (1 + omega * t)
  }
  const steps = 24
  const points = Array.from({ length: steps + 1 }, (_, i) =>
    i === steps ? 1 : Number(at((time * i) / steps).toFixed(3)),
  )
  return { time, easing: `linear(${points.join(',')})` }
}

function hazeLayers(blurPx: number, cut: { left: number; right: number }) {
  const n = Math.max(1, Math.round(HAZE.layers))
  const squares = (n * (n + 1) * (2 * n + 1)) / 6
  const most = Math.max(0, blurPx * HAZE.peak)
  return Array.from({ length: n }, (_, i) => {
    const at = (length: number, step: number, less = 0) =>
      `${((Math.max(0, length) * step) / n - less).toFixed(1)}px`
    const across = `linear-gradient(to right, transparent ${at(HAZE.rampX, i, cut.left)}, #000 ${at(HAZE.rampX, i + 1, cut.left)}, #000 calc(100% - ${at(HAZE.rampX, i + 1, cut.right)}), transparent calc(100% - ${at(HAZE.rampX, i, cut.right)}))`
    const down = `linear-gradient(to bottom, transparent ${at(HAZE.rampTop, i)}, #000 ${at(HAZE.rampTop, i + 1)}, #000 calc(100% - ${at(HAZE.rampBottom, i + 1)}), transparent calc(100% - ${at(HAZE.rampBottom, i)}))`
    return { blur: `blur(${((most * (i + 1)) / Math.sqrt(squares)).toFixed(2)}px)`, mask: `${across}, ${down}` }
  })
}

const side = $derived<'top' | 'bottom'>(position.startsWith('bottom') ? 'bottom' : 'top')
const align = $derived<'start' | 'center' | 'end'>(
  position.endsWith('start') ? 'start' : position.endsWith('center') ? 'center' : 'end',
)

const glassOptics = $derived<GlassOptics>({
  ...OPTICS,
  ...optics,
  dark: {
    ...DARK,
    ...(optics?.borderColor ? { borderColor: optics.borderColor } : null),
    ...(optics?.borderAlpha !== undefined ? { borderAlpha: optics.borderAlpha } : null),
    ...optics?.dark,
  },
})

// Follow hosts while any toast is moving (stack transition or swipe).
const hosts = new Set<HTMLElement>()
const placed = new WeakMap<HTMLElement, string>()
let followRunning = false
let followStill = 0
let followRelease: (() => void) | null = null

function moved(host: HTMLElement | null) {
  if (host) hosts.add(host)
  followStill = 0
  if (followRunning) return
  const engine = getGlassEngine()
  if (!engine) return
  followRunning = true
  followRelease = engine.drive((dt) => {
    let anyMoved = false
    for (const el of hosts) {
      if (!el.isConnected) {
        hosts.delete(el)
        continue
      }
      const box = el.getBoundingClientRect()
      const at = `${box.left.toFixed(2)}|${box.top.toFixed(2)}|${box.width.toFixed(2)}|${box.height.toFixed(2)}`
      if (at === placed.get(el)) continue
      placed.set(el, at)
      el.dispatchEvent(new Event('glass-measure'))
      anyMoved = true
    }
    followStill = anyMoved ? 0 : followStill + dt
    followRunning = followStill < 0.25
    return followRunning
  })
}

$effect(() => {
  return () => {
    followRelease?.()
  }
})

let regionEl = $state<HTMLElement | undefined>()
let headRowEl = $state<HTMLDivElement | undefined>()
let listed = $state(false)
let clearing = $state(false)
let kept = $state(false)
let downPoint = { x: 0, y: 0 }

const allItems = $derived(glassToastStore.items)
const count = $derived(allItems.length)
const stayingItems = $derived(allItems.filter((t) => !t.leaving))
const staying = $derived(stayingItems.length)
const open = $derived(expanded || (listed && count > 1))
const head = $derived(open && count > 1)
const headed = $derived(head && staying > 1)

$effect(() => {
  if (count < 2) {
    listed = false
  }
})

$effect(() => {
  if (count > 1) {
    kept = true
    return
  }
  const timer = window.setTimeout(() => {
    kept = false
  }, 320)
  return () => clearTimeout(timer)
})

$effect(() => {
  if (!headed) clearing = false
})

// Measured heights per toast id for stack layout.
let heights = $state<Record<string, number>>({})
let heldStack = { stack: 0, count: 1 }

const layoutMetrics = $derived.by(() => {
  let offsetSum = 0
  const offsets: Record<string, number> = {}
  let frontHeight = 0
  let stackHeight = 0

  for (let i = 0; i < allItems.length; i++) {
    const item = allItems[i]
    const h = heights[item.id] ?? 64
    if (i === 0) frontHeight = h
    offsets[item.id] = offsetSum
    if (!item.leaving) {
      offsetSum += h
      stackHeight += h
    }
  }
  if (staying > 1 && stackHeight > 0) {
    heldStack = { stack: stackHeight, count: staying }
  }
  return { offsets, frontHeight, stackHeight }
})

const lift = $derived(
  side === 'bottom'
    ? headed
      ? `calc(-1 * (${layoutMetrics.stackHeight}px + ${Math.max(0, staying - 1) * GAP}px + ${HEAD - ROW}px))`
      : `${-(heldStack.stack + Math.max(0, heldStack.count - 1) * GAP + HEAD - ROW)}px`
    : undefined,
)

// Header haze side cuts against viewport edges.
let cut = $state({ left: 0, right: 0 })
$effect(() => {
  const el = headRowEl
  if (!el) return
  const reach = Math.max(0, HAZE.x)
  const measure = () => {
    const box = el.getBoundingClientRect()
    const left = Math.max(0, Math.ceil(reach - box.left))
    const right = Math.max(0, Math.ceil(reach - (document.documentElement.clientWidth - box.right)))
    const prev = untrack(() => cut)
    if (prev.left !== left || prev.right !== right) {
      cut = { left, right }
    }
  }
  measure()
  window.addEventListener('resize', measure)
  return () => window.removeEventListener('resize', measure)
})

$effect(() => {
  const el = headRowEl
  if (!el) return
  const follow = () => el.querySelectorAll<HTMLElement>('[data-glass-host]').forEach(moved)
  follow()
  el.addEventListener('transitionrun', follow)
  return () => el.removeEventListener('transitionrun', follow)
})

const haze = $derived(hazeLayers(blur, cut))

function handleRegionPointerDown(event: PointerEvent) {
  downPoint = { x: event.clientX, y: event.clientY }
}

function handleRegionClick(event: MouseEvent) {
  if (open || count < 2) return
  if ((event.target as Element).closest('button, a, input, textarea, select')) return
  if (Math.hypot(event.clientX - downPoint.x, event.clientY - downPoint.y) > 6) return
  listed = true
}

function handleRegionFocusIn(event: FocusEvent) {
  glassToastStore.pause()
  if (!open && count > 1 && (event.target as Element)?.matches?.(':focus-visible')) {
    listed = true
  }
}

function handleRegionFocusOut(event: FocusEvent) {
  const next = event.relatedTarget as Node | null
  if (!regionEl || !next || !regionEl.contains(next)) {
    glassToastStore.resume()
  }
}

function handleRegionKeyDown(event: KeyboardEvent) {
  if (event.key === 'Escape' && count > 0) {
    event.preventDefault()
    if (open && !expanded) {
      listed = false
    } else {
      glassToastStore.dismissAll()
    }
  }
}

const edge = $derived(`${Math.max(0, offset)}px`)
const regionStyle = $derived.by(() => {
  const posVars =
    side === 'top'
      ? `top:calc(env(safe-area-inset-top, 0px) + ${edge});`
      : `bottom:calc(var(--keyboard-inset, 0px) + env(safe-area-inset-bottom, 0px) + ${edge});`
  const alignVars =
    align === 'center'
      ? 'left:50%;translate:-50% 0;'
      : align === 'start'
        ? `inset-inline-start:calc(env(safe-area-inset-left, 0px) + ${edge});`
        : `inset-inline-end:calc(env(safe-area-inset-right, 0px) + ${edge});`
  return (
    `inset:auto;${posVars}${alignVars}` +
    `--glass-toast-gap:${GAP}px;` +
    `--glass-toast-open:${open ? 1 : 0};` +
    `--glass-toast-head:${head ? HEAD : 0}px;` +
    `--glass-toast-behind:${open ? 'visible' : 'hidden'};` +
    `--glass-toast-tint:${Math.min(1, Math.max(0, tint)) * 100}%;` +
    `--glass-toast-blur:${Math.max(0, blur)}px;` +
    `--toast-count:${staying};` +
    `--toast-front-height:${layoutMetrics.frontHeight}px;` +
    `--toast-stack-height:${layoutMetrics.stackHeight}px;` +
    (style ?? '')
  )
})

// Per-toast arrival, measurement, and swipe state via Svelte action.
type ToastActionParams = {
  item: GlassToastItem
  index: number
}

function toastNode(host: HTMLElement, params: ToastActionParams) {
  let current = params
  let arriving = true
  let starting = true

  host.setAttribute('data-starting-style', '')
  host.setAttribute('data-arriving', '')

  const spring = springEasing(ARRIVE)
  const met = gather && !!regionEl && current.index === 0 && !current.item.leaving && canGather()
  const wait = met ? LEAD + Math.round(GATHER.in * ARRIVE.wait) : 0

  host.style.setProperty('--glass-toast-wait', `${wait}ms`)
  host.style.setProperty('--glass-toast-from', String(ARRIVE.from))
  host.style.setProperty('--glass-toast-time', `${spring.time.toFixed(3)}s`)
  host.style.setProperty('--glass-toast-spring', spring.easing)
  host.style.setProperty('--glass-toast-leave', `${LEAVE.time}s`)
  host.style.setProperty('--glass-toast-leave-blur', `${LEAVE.blur}px`)
  host.style.setProperty('--glass-toast-leave-scale', String(LEAVE.scale))

  // Measure height via ResizeObserver on inner content
  const innerEl = host.querySelector<HTMLElement>('.lg-toast__inner')
  const measureHeight = () => {
    const target = innerEl ?? host
    const h = Math.ceil(target.scrollHeight)
    if (h > 0 && untrack(() => heights[current.item.id]) !== h) {
      heights = { ...heights, [current.item.id]: h }
    }
  }
  measureHeight()
  const ro = new ResizeObserver(measureHeight)
  ro.observe(innerEl ?? host)

  // Trigger entrance on next frame
  const raf = requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (!starting) return
      starting = false
      host.removeAttribute('data-starting-style')
      moved(host)
    })
  })

  // Gather page ripple for newest toast
  const beginTimer = window.setTimeout(() => {
    if (!met || !regionEl || !host.isConnected || current.item.leaving) return
    const box = regionEl.getBoundingClientRect()
    const height = host.offsetHeight
    const behind = Math.max(0, staying - 1)
    const y =
      side === 'top'
        ? box.top + height / 2
        : open
          ? box.top + HEAD + height / 2
          : box.bottom - behind * 10 - height / 2
    gatherPage({ x: box.left + box.width / 2, y }, { skip: (el) => el === regionEl, haze: ARRIVE.haze })
  }, LEAD)

  const arriveTimer = window.setTimeout(() => {
    arriving = false
    host.removeAttribute('data-arriving')
  }, wait + spring.time * 1000 + 50)

  // Swipe-to-dismiss handling
  let drag: {
    pointerId: number
    startX: number
    startY: number
    startTime: number
    swiping: boolean
    dx: number
    dy: number
    dir?: GlassToastSwipeDirection
  } | null = null

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 || !current.item.dismissible || current.item.leaving) return
    if ((e.target as Element).closest('button, a, input, textarea, select')) return
    drag = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      swiping: false,
      dx: 0,
      dy: 0,
    }
    moved(host)
  }

  const onPointerMove = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.pointerId) return
    const dx = e.clientX - drag.startX
    const dy = e.clientY - drag.startY
    if (!drag.swiping && Math.hypot(dx, dy) > 6) {
      drag.swiping = true
      host.setAttribute('data-swiping', '')
      try {
        host.setPointerCapture(e.pointerId)
      } catch {
        // ignore
      }
    }
    if (!drag.swiping) return

    if (Math.abs(dx) >= Math.abs(dy)) {
      drag.dx = dx
      drag.dy = 0
      drag.dir = dx < 0 ? 'left' : 'right'
    } else {
      drag.dx = 0
      // Dampen resistance when dragging opposite to the dismissal direction
      const allowUp = side === 'top'
      const rawY = allowUp ? (dy > 0 ? dy * 0.2 : dy) : dy < 0 ? dy * 0.2 : dy
      drag.dy = rawY
      drag.dir = dy < 0 ? 'up' : 'down'
    }
    host.style.setProperty('--toast-swipe-x', `${drag.dx}px`)
    host.style.setProperty('--toast-swipe-y', `${drag.dy}px`)
    moved(host)
  }

  const onPointerUp = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.pointerId) return
    const wasSwiping = drag.swiping
    const dx = drag.dx
    const dy = drag.dy
    const dir = drag.dir
    const dt = Math.max(1, performance.now() - drag.startTime)
    const dist = Math.hypot(dx, dy)
    const velocity = dist / dt
    drag = null

    host.removeAttribute('data-swiping')
    if (wasSwiping && dir && (dist > 60 || velocity > 0.4)) {
      host.setAttribute('data-swipe-direction', dir)
      glassToastStore.dismiss(current.item.id, dir)
    } else {
      host.style.setProperty('--toast-swipe-x', '0px')
      host.style.setProperty('--toast-swipe-y', '0px')
      moved(host)
    }
  }

  const onTransitionRun = () => moved(host)

  host.addEventListener('transitionrun', onTransitionRun)
  host.addEventListener('pointerdown', onPointerDown)
  host.addEventListener('pointermove', onPointerMove)
  host.addEventListener('pointerup', onPointerUp)
  host.addEventListener('pointercancel', onPointerUp)

  return {
    update(next: ToastActionParams) {
      current = next
      if (next.item.leaving) {
        if (next.item.swipeDirection) {
          host.setAttribute('data-swipe-direction', next.item.swipeDirection)
        }
        host.setAttribute('data-ending-style', '')
      }
      if (!arriving) {
        host.removeAttribute('data-arriving')
      }
    },
    destroy() {
      cancelAnimationFrame(raf)
      clearTimeout(beginTimer)
      clearTimeout(arriveTimer)
      ro.disconnect()
      host.removeEventListener('transitionrun', onTransitionRun)
      host.removeEventListener('pointerdown', onPointerDown)
      host.removeEventListener('pointermove', onPointerMove)
      host.removeEventListener('pointerup', onPointerUp)
      host.removeEventListener('pointercancel', onPointerUp)
    },
  }
}

let pendingActionIds = $state<Record<string, boolean>>({})

async function handleActionClick(item: GlassToastItem) {
  if (!item.action || pendingActionIds[item.id]) return
  const res = item.action.onAction?.()
  if (res && typeof (res as Promise<unknown>).then === 'function') {
    pendingActionIds = { ...pendingActionIds, [item.id]: true }
    try {
      await res
    } finally {
      const next = { ...pendingActionIds }
      delete next[item.id]
      pendingActionIds = next
    }
  }
  glassToastStore.dismiss(item.id)
}

async function handleCancelClick(item: GlassToastItem) {
  if (pendingActionIds[item.id]) return
  const res = item.cancel?.onCancel?.()
  if (res && typeof (res as Promise<unknown>).then === 'function') {
    pendingActionIds = { ...pendingActionIds, [item.id]: true }
    try {
      await res
    } finally {
      const next = { ...pendingActionIds }
      delete next[item.id]
      pendingActionIds = next
    }
  }
  glassToastStore.dismiss(item.id)
}
</script>

{#if count > 0 || kept}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <section
    bind:this={regionEl}
    aria-label={ariaLabel}
    aria-live="polite"
    data-slot="toast-region"
    data-glass-skip=""
    data-side={side}
    data-listed={open ? '' : undefined}
    class="lg-toaster {className}"
    style={regionStyle}
    onpointerdown={handleRegionPointerDown}
    onpointerenter={() => glassToastStore.pause()}
    onpointerleave={() => glassToastStore.resume()}
    onclick={handleRegionClick}
    onfocusin={handleRegionFocusIn}
    onfocusout={handleRegionFocusOut}
    onkeydown={handleRegionKeyDown}
  >
    <div data-slot="toast-list" class="lg-toaster__list">
      {#each allItems as item, index (item.id)}
        {@const h = heights[item.id] ?? 64}
        {@const offsetPx = layoutMetrics.offsets[item.id] ?? 0}
        {@const beyondMax = !open && index >= maxVisible}
        <div
          use:toastNode={{ item, index }}
          role={item.type === 'error' ? 'alert' : 'status'}
          aria-atomic="true"
          data-glass-host=""
          data-glass-toast=""
          data-type={item.type}
          data-front={index === 0 ? '' : undefined}
          data-ending-style={item.leaving ? '' : undefined}
          data-hidden={beyondMax ? '' : undefined}
          class="lg-toast lg-glass-fallback {side === 'top' ? 'lg-toast--top' : 'lg-toast--bottom'}"
          style:--toast-index={index}
          style:--toast-offset="{offsetPx}px"
          style:--toast-height="{h}px"
        >
          <!-- The glass layer must be the host's first child. -->
          <GlassLayer material="clear" {tint} {blur} swell={false} slack={SLACK} optics={glassOptics} />
          <span aria-hidden="true" class="lg-toast__shadow"></span>

          <div class="lg-toast__inner">
            {#if item.component}
              {@render item.component(item)}
            {:else if children}
              {@render children(item)}
            {:else}
              {#if item.icon !== null}
                {#if item.icon}
                  {@render item.icon()}
                {:else if item.type === 'success'}
                  <svg class="lg-toast__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" opacity="0.35" />
                    <path data-glass-draw="" d="M8 12.5l2.75 2.75L16 9.5" />
                  </svg>
                {:else if item.type === 'info'}
                  <svg class="lg-toast__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" opacity="0.35" />
                    <path d="M12 11v5.5M12 7.75v.01" />
                  </svg>
                {:else if item.type === 'warning'}
                  <svg class="lg-toast__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M12 4.5l8.5 14.5h-17z" opacity="0.35" />
                    <path d="M12 10.5v3.75M12 16.9v.01" />
                  </svg>
                {:else if item.type === 'error'}
                  <svg class="lg-toast__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" opacity="0.35" />
                    <path d="M9 9l6 6M15 9l-6 6" />
                  </svg>
                {:else if item.type === 'loading'}
                  <svg class="lg-toast__icon" data-glass-spin="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" opacity="0.2" />
                    <path d="M21 12a9 9 0 0 0-9-9" />
                  </svg>
                {/if}
              {/if}

              <div class="lg-toast__text">
                {#if item.title}
                  <div class="lg-toast__title">{item.title}</div>
                {/if}
                {#if item.description}
                  <div class="lg-toast__description">{item.description}</div>
                {/if}
              </div>

              {#if item.cancel}
                <button
                  type="button"
                  data-glass-pick=""
                  data-pending={pendingActionIds[item.id] ? '' : undefined}
                  class="lg-toast__btn lg-toast__close"
                  onclick={() => handleCancelClick(item)}
                >
                  {item.cancel.label}
                </button>
              {/if}

              {#if item.action}
                {#if item.action.href}
                  <a
                    href={item.action.href}
                    data-glass-pick=""
                    class="lg-toast__btn lg-toast__action"
                    onclick={() => glassToastStore.dismiss(item.id)}
                  >
                    {item.action.label}
                  </a>
                {:else}
                  <button
                    type="button"
                    data-glass-pick=""
                    data-pending={pendingActionIds[item.id] ? '' : undefined}
                    class="lg-toast__btn lg-toast__action"
                    onclick={() => handleActionClick(item)}
                  >
                    {item.action.label}
                  </button>
                {/if}
              {/if}
            {/if}
          </div>

          {#if item.dismissible}
            <button
              type="button"
              aria-label="Close"
              class="lg-toast__corner"
              onclick={() => glassToastStore.dismiss(item.id)}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          {/if}
        </div>
      {/each}
    </div>

    {#if count > 1 || kept}
      <div
        bind:this={headRowEl}
        inert={!headed}
        class="lg-toast-head"
        class:lg-toast-head--top={side === 'top'}
        class:lg-toast-head--bottom={side === 'bottom'}
        class:lg-toast-head--shown={headed}
        style:translate={lift ? `0 calc(${lift} + ${headed ? 0 : 8}px)` : undefined}
      >
        <span
          aria-hidden="true"
          class="lg-toast-head__haze"
          style:top="{-HAZE.top}px"
          style:bottom="{-HAZE.bottom}px"
          style:left="{cut.left - HAZE.x}px"
          style:right="{cut.right - HAZE.x}px"
        >
          {#each haze as layer, i (i)}
            <span
              class="lg-toast-head__haze-layer"
              class:lg-toast-head__haze-layer--shown={headed}
              style:backdrop-filter={layer.blur}
              style:-webkit-backdrop-filter={layer.blur}
              style:mask-image={layer.mask}
              style:-webkit-mask-image={layer.mask}
              style:mask-composite="intersect"
              style:-webkit-mask-composite="source-in"
            ></span>
          {/each}
        </span>

        <div class="lg-toast-head__bar" class:lg-toast-head__bar--shown={headed}>
          <span class="lg-toast-head__title">
            {#if typeof title === 'string'}
              {title}
            {:else if title}
              {@render title()}
            {/if}
          </span>

          {#if !expanded}
            <GlassButton
              size="sm"
              tint={1}
              pull={false}
              aria-label={labels?.less ?? 'Show less'}
              onclick={() => {
                listed = false
              }}
              class="lg-toast-head__pill {clearing ? 'lg-toast-head__pill--compact' : 'lg-toast-head__pill--wide'}"
            >
              <GlassReveal word={labels?.less ?? 'Show less'} shown={!clearing}>
                <svg class="lg-toast-head__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d={side === 'top' ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} />
                </svg>
              </GlassReveal>
            </GlassButton>
          {/if}

          <GlassButton
            size="sm"
            tint={1}
            pull={false}
            aria-label={labels?.clear ?? 'Clear'}
            onclick={() => glassToastStore.dismissAll()}
            onpointerenter={() => {
              clearing = true
            }}
            onpointerleave={() => {
              clearing = false
            }}
            onfocus={(e: FocusEvent) => {
              if ((e.target as Element)?.matches?.(':focus-visible')) clearing = true
            }}
            onblur={() => {
              clearing = false
            }}
            class="lg-toast-head__pill {clearing ? 'lg-toast-head__pill--wide' : 'lg-toast-head__pill--compact'}"
          >
            <GlassReveal word={labels?.clear ?? 'Clear'} shown={clearing}>
              <svg class="lg-toast-head__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </GlassReveal>
          </GlassButton>
        </div>
      </div>
    {/if}
  </section>
{/if}

<style>
.lg-toaster {
  position: fixed;
  /* Over the page's gather/ripple (2147482999) and turn (2147483000): the stack is not part of
     the page, and a ripple must not draw over toasts that are already standing there. */
  z-index: 2147483001;
  margin: 0;
  width: min(22.5rem, calc(100vw - 2rem));
  height: var(--toast-front-height, 0px);
  overflow: visible;
  border: 0;
  background: transparent;
  padding: 0;
  color: inherit;
  contain: layout;
  -webkit-tap-highlight-color: transparent;
  interpolate-size: numeric-only;
}

.lg-toaster[data-listed] {
  height: calc(
    var(--toast-stack-height, 0px) +
    max(0, var(--toast-count, 1) - 1) * var(--glass-toast-gap, 10px) +
    var(--glass-toast-head, 0px)
  );
}

.lg-toaster__list {
  position: relative;
  width: 100%;
  height: 100%;
}

.lg-toast {
  position: absolute;
  inset-inline: 0;
  border-radius: 22px;
  font-size: 0.875rem;
  outline: none;
  user-select: none;
  transform-origin: bottom center;
  z-index: calc(100 - var(--toast-index, 0));
  height: calc(
    var(--glass-toast-open, 0) * var(--toast-height, 64px) +
    (1 - var(--glass-toast-open, 0)) * var(--toast-front-height, 64px)
  );
  translate: var(--toast-swipe-x, 0px) calc(var(--y, 0px) + var(--toast-swipe-y, 0px));
  scale: calc(1 - (1 - var(--glass-toast-open, 0)) * var(--toast-index, 0) * 0.05);
  transition:
    translate 0.45s cubic-bezier(0.22, 1, 0.36, 1),
    scale 0.45s cubic-bezier(0.22, 1, 0.36, 1),
    height 0.45s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.25s ease-out;
}

.lg-toast[data-front] {
  height: var(--toast-height, auto);
}

.lg-toast--top {
  top: 0;
  --y: calc(
    var(--glass-toast-open, 0) * (var(--toast-offset, 0px) + var(--toast-index, 0) * var(--glass-toast-gap, 10px) + var(--glass-toast-head, 0px)) +
    (1 - var(--glass-toast-open, 0)) * var(--toast-index, 0) * 10px
  );
}

.lg-toast--bottom {
  bottom: 0;
  --glass-toast-after: max(0, var(--toast-count, 1) - 1 - var(--toast-index, 0));
  --y: calc(
    -1 * (
      var(--glass-toast-open, 0) * (var(--toast-stack-height, 0px) - var(--toast-offset, 0px) - var(--toast-height, 0px) + var(--glass-toast-after) * var(--glass-toast-gap, 10px)) +
      (1 - var(--glass-toast-open, 0)) * var(--glass-toast-after) * 10px
    )
  );
}

.lg-toast:global([data-arriving]) {
  transition:
    opacity 0.2s ease-out var(--glass-toast-wait, 0ms),
    scale var(--glass-toast-time, 0.6s) var(--glass-toast-spring, linear(0,0.094,0.303,0.54,0.752,0.914,1.02,1.076,1.094,1.089,1.07,1.048,1.027,1.011,1,0.993,0.991,0.991,0.993,0.995,1)) var(--glass-toast-wait, 0ms),
    translate 0.45s cubic-bezier(0.22, 1, 0.36, 1),
    height 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}

.lg-toast:global([data-starting-style]) {
  opacity: 0;
  transition: none !important;
}

.lg-toast:global([data-starting-style])[data-front] {
  scale: var(--glass-toast-from, 0.8);
}

.lg-toast[data-ending-style] {
  opacity: 0;
  pointer-events: none;
  scale: calc((1 - (1 - var(--glass-toast-open, 0)) * var(--toast-index, 0) * 0.05) * var(--glass-toast-leave-scale, 1.03));
  transition:
    opacity var(--glass-toast-leave, 0.15s) ease-out,
    scale var(--glass-toast-leave, 0.15s) ease-out,
    translate 0.3s cubic-bezier(0.32, 0.72, 0, 1);
}

.lg-toast[data-ending-style]:global([data-swipe-direction='left']) {
  translate: -110% var(--y, 0px);
}

.lg-toast[data-ending-style]:global([data-swipe-direction='right']) {
  translate: 110% var(--y, 0px);
}

.lg-toast[data-ending-style]:global([data-swipe-direction='up']) {
  translate: 0 calc(var(--y, 0px) - 100%);
}

.lg-toast[data-ending-style]:global([data-swipe-direction='down']) {
  translate: 0 calc(var(--y, 0px) + 100%);
}

.lg-toast:global([data-swiping]) {
  transition: none !important;
}

.lg-toast[data-hidden] {
  opacity: 0;
  pointer-events: none;
}

.lg-toast:focus-visible {
  outline: 2px solid #3291ff;
  outline-offset: 2px;
}

.lg-toast.lg-glass-fallback {
  border: 0.3px solid rgb(0 0 0 / 0.08);
  background-color: rgb(255 255 255 / var(--glass-toast-tint, 60%));
  color: #171717;
  backdrop-filter: blur(var(--glass-toast-blur, 10.25px)) saturate(1.5);
  -webkit-backdrop-filter: blur(var(--glass-toast-blur, 10.25px)) saturate(1.5);
}

:global([data-theme='dark']) .lg-toast.lg-glass-fallback {
  border-color: rgb(255 255 255 / 0.08);
  background-color: rgb(0 0 0 / var(--glass-toast-tint, 60%));
  color: #ffffff;
}

@media (prefers-color-scheme: dark) {
  :global(:root:not([data-theme='light'])) .lg-toast.lg-glass-fallback {
    border-color: rgb(255 255 255 / 0.08);
    background-color: rgb(0 0 0 / var(--glass-toast-tint, 60%));
    color: #ffffff;
  }
}

.lg-toast:global([data-glass-tone='dark']) {
  color: #ffffff;
}

.lg-toast:global([data-glass-tone='light']) {
  color: #171717;
}

.lg-toast__shadow {
  pointer-events: none;
  position: absolute;
  inset: 0;
  z-index: -2;
  border-radius: inherit;
  box-shadow: 0 10px 30px rgb(0 0 0 / 0.1);
}

.lg-toast__inner {
  display: flex;
  height: 100%;
  align-items: center;
  gap: 0.75rem;
  overflow: hidden;
  border-radius: inherit;
  padding: 0.75rem 0.75rem 0.75rem 1rem;
  transition: opacity 0.2s;
}

.lg-toast:not([data-front]) .lg-toast__inner {
  opacity: var(--glass-toast-open, 0);
  transition-delay: calc((1 - var(--glass-toast-open, 0)) * 300ms);
}

.lg-toast[data-ending-style] .lg-toast__inner {
  filter: blur(var(--glass-toast-leave-blur, 10px));
  transition: filter var(--glass-toast-leave, 0.15s) linear(0.2, 0.55, 0.8, 0.93, 1);
}

.lg-toast__icon {
  width: 1.25rem;
  height: 1.25rem;
  flex-shrink: 0;
}

.lg-toast__text {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 0.125rem;
  padding: 0.125rem 0;
}

.lg-toast__title {
  font-weight: 600;
  line-height: 1.375;
}

.lg-toast__description {
  line-height: 1.375;
  opacity: 0.7;
}

.lg-toast__btn {
  display: inline-flex;
  height: 2rem;
  flex-shrink: 0;
  cursor: pointer;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 9999px;
  padding: 0 0.875rem;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  text-decoration: none;
  color: inherit;
  outline: none;
  user-select: none;
  transition: background-color 0.15s, scale 0.15s, opacity 0.15s;
}

.lg-toast__btn:focus-visible {
  outline: 2px solid #3291ff;
  outline-offset: 2px;
}

.lg-toast__btn:active {
  scale: 0.97;
}

.lg-toast__btn[data-pending] {
  opacity: 0.6;
}

.lg-toast__action {
  background-color: rgb(128 128 128 / 0.14);
}

.lg-toast__action:hover {
  background-color: rgb(128 128 128 / 0.22);
}

.lg-toast__close {
  margin: 0 -0.375rem;
  padding: 0 0.625rem;
  background: transparent;
  opacity: 0.7;
}

.lg-toast__close:hover {
  opacity: 1;
}

.lg-toast__corner {
  position: absolute;
  top: -0.375rem;
  left: -0.375rem;
  z-index: 1;
  display: grid;
  width: 1.375rem;
  height: 1.375rem;
  cursor: pointer;
  place-items: center;
  border: 0;
  border-radius: 9999px;
  padding: 0;
  background-color: #ffffff;
  color: #525252;
  opacity: 0;
  box-shadow: 0 0 0 0.5px rgb(0 0 0 / 0.12), 0 2px 6px rgb(0 0 0 / 0.12);
  outline: none;
  transition: opacity 0.15s, scale 0.15s, color 0.15s;
}

.lg-toast__corner svg {
  pointer-events: none;
  width: 0.625rem;
  height: 0.625rem;
}

.lg-toast:hover .lg-toast__corner,
.lg-toast:focus-visible .lg-toast__corner,
.lg-toast:has(:focus-visible) .lg-toast__corner {
  opacity: 1;
}

@media (hover: none) {
  .lg-toast__corner {
    opacity: 1;
  }
}

.lg-toast__corner:hover {
  color: #171717;
}

.lg-toast__corner:focus-visible {
  outline: 2px solid #3291ff;
  outline-offset: 2px;
}

.lg-toast__corner:active {
  scale: 0.92;
}

.lg-toast:not([data-front]) .lg-toast__corner {
  visibility: var(--glass-toast-behind, hidden);
}

.lg-toast[data-ending-style] .lg-toast__corner {
  visibility: hidden !important;
}

.lg-toast:global([data-glass-tone='dark']) .lg-toast__corner {
  background-color: #262626;
  color: #d4d4d4;
  box-shadow: 0 0 0 0.5px rgb(255 255 255 / 0.2), 0 2px 6px rgb(0 0 0 / 0.3);
}

.lg-toast:global([data-glass-tone='dark']) .lg-toast__corner:hover {
  color: #ffffff;
}

/* Expanded list header */
.lg-toast-head {
  position: absolute;
  inset-inline: 0;
  height: 2.75rem;
  transition: translate 0.3s ease-out;
}

.lg-toast-head--top {
  top: 0;
}

.lg-toast-head--bottom {
  bottom: 0;
}

.lg-toast-head:not(.lg-toast-head--shown) {
  pointer-events: none;
}

.lg-toast-head--top:not(.lg-toast-head--shown) {
  translate: 0 0.5rem;
}

.lg-toast-head__haze {
  pointer-events: none;
  position: absolute;
}

.lg-toast-head__haze-layer {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 0.3s ease-out;
}

.lg-toast-head__haze-layer--shown {
  opacity: 1;
}

.lg-toast-head__bar {
  position: relative;
  display: flex;
  height: 100%;
  align-items: center;
  gap: 0.5rem;
  padding-right: 0.375rem;
  padding-left: 1rem;
  opacity: 0;
  transition: opacity 0.3s ease-out;
}

.lg-toast-head__bar--shown {
  opacity: 1;
}

.lg-toaster:has([data-glass-toast]:global([data-glass-tone='dark'])) .lg-toast-head__bar {
  color: #ffffff;
}

.lg-toaster:has([data-glass-toast]:global([data-glass-tone='light'])) .lg-toast-head__bar {
  color: #171717;
}

.lg-toast-head__title {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 15px;
  font-weight: 600;
}

:global(.lg-toast-head__pill) {
  gap: 0 !important;
  transition: padding 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}

:global(.lg-toast-head__pill--wide) {
  padding-inline: 0.875rem !important;
}

:global(.lg-toast-head__pill--compact) {
  padding-inline: 0.625rem !important;
}

.lg-toast-head__icon {
  pointer-events: none;
  width: 0.75rem;
  height: 0.75rem;
}

@media (prefers-reduced-motion: reduce) {
  .lg-toast,
  .lg-toast:global([data-arriving]),
  .lg-toast[data-ending-style],
  .lg-toast-head,
  .lg-toast-head__haze-layer,
  .lg-toast-head__bar,
  .lg-toast__btn,
  .lg-toast__corner {
    transition-property: opacity !important;
    transition-delay: 0s !important;
  }

  .lg-toast[data-ending-style] {
    scale: calc(1 - (1 - var(--glass-toast-open, 0)) * var(--toast-index, 0) * 0.05) !important;
  }

  .lg-toast[data-ending-style] .lg-toast__inner {
    filter: none !important;
  }

  .lg-toast__btn:active,
  .lg-toast__corner:active {
    scale: 1 !important;
  }
}
</style>
