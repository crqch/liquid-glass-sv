// glass-toast-store.svelte.ts — reactive toast queue for GlassToaster.
// Svelte 5 rune-based store ported from bilalgursen/liquid-glass (MIT)
// and @ui-sdk/react/toast semantics.

import type { Snippet } from 'svelte'

export type GlassToastType = 'default' | 'success' | 'error' | 'info' | 'warning' | 'loading' | 'custom'

export type GlassToastPosition =
  | 'top-start'
  | 'top-center'
  | 'top-end'
  | 'bottom-start'
  | 'bottom-center'
  | 'bottom-end'

export type GlassToastSwipeDirection = 'left' | 'right' | 'up' | 'down'

export type GlassToastAction = {
  label: string
  onAction?: () => void | Promise<unknown>
  href?: string
}

export type GlassToastCancel = {
  label: string
  onCancel?: () => void | Promise<unknown>
}

export type GlassToastOptions = {
  id?: string
  description?: string
  type?: GlassToastType
  /** Auto-dismiss duration in ms. Defaults to 5000 (`Infinity` for `'loading'`). */
  duration?: number
  action?: GlassToastAction
  cancel?: GlassToastCancel
  /** Custom icon snippet, or `null` to hide the type icon. */
  icon?: Snippet | null
  /** Custom toast body snippet for `glassToast.custom(...)`. */
  component?: Snippet<[GlassToastItem]>
  data?: unknown
  dismissible?: boolean
  onDismiss?: (id: string) => void
}

export type GlassToastItem = {
  id: string
  title: string
  description?: string
  type: GlassToastType
  duration: number
  action?: GlassToastAction
  cancel?: GlassToastCancel
  icon?: Snippet | null
  component?: Snippet<[GlassToastItem]>
  data?: unknown
  dismissible: boolean
  onDismiss?: (id: string) => void
  createdAt: number
  leaving: boolean
  swipeDirection?: GlassToastSwipeDirection
}

export type GlassToastPromiseResult = string | { title: string; description?: string }

export type GlassToastPromiseMessages<T> = {
  loading: string | { title: string; description?: string }
  success: GlassToastPromiseResult | ((value: T) => GlassToastPromiseResult)
  error: GlassToastPromiseResult | ((reason: unknown) => GlassToastPromiseResult)
}

const DEFAULT_DURATION = 5000
const LEAVE_CLEANUP_MS = 320

type TimerEntry = {
  timerId: number
  startedAt: number
  remaining: number
}

let nextId = 1
function genId(): string {
  return `lg-toast-${nextId++}`
}

function normalizeMessage(
  msg: GlassToastPromiseResult,
): { title: string; description?: string } {
  return typeof msg === 'string' ? { title: msg } : msg
}

class GlassToastStore {
  items = $state<GlassToastItem[]>([])
  private timers = new Map<string, TimerEntry>()
  private paused = false

  private scheduleTimer(id: string, ms: number) {
    this.clearTimer(id)
    if (!Number.isFinite(ms) || ms <= 0) return
    if (this.paused) {
      this.timers.set(id, { timerId: 0, startedAt: 0, remaining: ms })
      return
    }
    const startedAt = Date.now()
    const timerId =
      typeof window !== 'undefined'
        ? window.setTimeout(() => {
            this.timers.delete(id)
            this.dismiss(id)
          }, ms)
        : 0
    this.timers.set(id, { timerId, startedAt, remaining: ms })
  }

  private clearTimer(id: string) {
    const entry = this.timers.get(id)
    if (entry && entry.timerId && typeof window !== 'undefined') {
      window.clearTimeout(entry.timerId)
    }
    this.timers.delete(id)
  }

  pause() {
    if (this.paused) return
    this.paused = true
    const now = Date.now()
    for (const [id, entry] of this.timers) {
      if (entry.timerId && typeof window !== 'undefined') {
        window.clearTimeout(entry.timerId)
      }
      const elapsed = entry.startedAt ? now - entry.startedAt : 0
      this.timers.set(id, {
        timerId: 0,
        startedAt: 0,
        remaining: Math.max(0, entry.remaining - elapsed),
      })
    }
  }

  resume() {
    if (!this.paused) return
    this.paused = false
    for (const [id, entry] of [...this.timers]) {
      const item = this.items.find((t) => t.id === id)
      if (!item || item.leaving) {
        this.timers.delete(id)
        continue
      }
      if (entry.remaining <= 0) {
        this.timers.delete(id)
        this.dismiss(id)
      } else {
        this.scheduleTimer(id, entry.remaining)
      }
    }
  }

  add(title: string, options: GlassToastOptions = {}): string {
    const type: GlassToastType = options.type ?? 'default'
    const duration =
      options.duration ?? (type === 'loading' ? Number.POSITIVE_INFINITY : DEFAULT_DURATION)
    const id = options.id ?? genId()

    const existingIdx = this.items.findIndex((t) => t.id === id && !t.leaving)
    if (existingIdx !== -1) {
      const prev = this.items[existingIdx]
      this.items[existingIdx] = {
        ...prev,
        title,
        description: options.description,
        type,
        duration,
        action: options.action,
        cancel: options.cancel,
        icon: options.icon !== undefined ? options.icon : prev.icon,
        component: options.component ?? prev.component,
        data: options.data !== undefined ? options.data : prev.data,
        dismissible: options.dismissible ?? prev.dismissible,
        onDismiss: options.onDismiss ?? prev.onDismiss,
      }
      if (Number.isFinite(duration) && duration > 0) {
        this.scheduleTimer(id, duration)
      } else {
        this.clearTimer(id)
      }
      return id
    }

    const item: GlassToastItem = {
      id,
      title,
      description: options.description,
      type,
      duration,
      action: options.action,
      cancel: options.cancel,
      icon: options.icon,
      component: options.component,
      data: options.data,
      dismissible: options.dismissible ?? true,
      onDismiss: options.onDismiss,
      createdAt: Date.now(),
      leaving: false,
    }

    // Newest toast stands at index 0 (the front of the stack).
    this.items = [item, ...this.items]

    if (Number.isFinite(duration) && duration > 0) {
      this.scheduleTimer(id, duration)
    }

    return id
  }

  dismiss(id?: string, swipeDirection?: GlassToastSwipeDirection) {
    if (id === undefined) {
      this.dismissAll()
      return
    }
    const target = this.items.find((t) => t.id === id)
    if (!target || target.leaving) return

    this.clearTimer(id)
    target.leaving = true
    target.swipeDirection = swipeDirection
    target.onDismiss?.(id)

    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        this.items = this.items.filter((t) => t.id !== id)
      }, LEAVE_CLEANUP_MS)
    } else {
      this.items = this.items.filter((t) => t.id !== id)
    }
  }

  dismissAll() {
    for (const item of this.items) {
      if (!item.leaving) {
        this.clearTimer(item.id)
        item.leaving = true
        item.onDismiss?.(item.id)
      }
    }
    if (typeof window !== 'undefined') {
      const ids = new Set(this.items.map((t) => t.id))
      window.setTimeout(() => {
        this.items = this.items.filter((t) => !ids.has(t.id))
      }, LEAVE_CLEANUP_MS)
    } else {
      this.items = []
    }
  }
}

export const glassToastStore = new GlassToastStore()

export interface GlassToastFn {
  (title: string, options?: GlassToastOptions): string
  success: (title: string, options?: Omit<GlassToastOptions, 'type'>) => string
  error: (title: string, options?: Omit<GlassToastOptions, 'type'>) => string
  info: (title: string, options?: Omit<GlassToastOptions, 'type'>) => string
  warning: (title: string, options?: Omit<GlassToastOptions, 'type'>) => string
  loading: (title: string, options?: Omit<GlassToastOptions, 'type'>) => string
  custom: (
    component: Snippet<[GlassToastItem]>,
    options?: Omit<GlassToastOptions, 'type' | 'component'>,
  ) => string
  promise: <T>(
    promise: Promise<T>,
    messages: GlassToastPromiseMessages<T>,
    options?: Omit<GlassToastOptions, 'type'>,
  ) => Promise<T>
  dismiss: (id?: string, swipeDirection?: GlassToastSwipeDirection) => void
  dismissAll: () => void
}

function createGlassToast(): GlassToastFn {
  const fn = ((title: string, options?: GlassToastOptions) =>
    glassToastStore.add(title, options)) as GlassToastFn

  fn.success = (title, options) => glassToastStore.add(title, { ...options, type: 'success' })
  fn.error = (title, options) => glassToastStore.add(title, { ...options, type: 'error' })
  fn.info = (title, options) => glassToastStore.add(title, { ...options, type: 'info' })
  fn.warning = (title, options) => glassToastStore.add(title, { ...options, type: 'warning' })
  fn.loading = (title, options) => glassToastStore.add(title, { ...options, type: 'loading' })
  fn.custom = (component, options) =>
    glassToastStore.add('', { ...options, type: 'custom', component })

  fn.promise = <T>(
    promise: Promise<T>,
    messages: GlassToastPromiseMessages<T>,
    options?: Omit<GlassToastOptions, 'type'>,
  ): Promise<T> => {
    const load = normalizeMessage(messages.loading)
    const id = glassToastStore.add(load.title, {
      ...options,
      description: load.description ?? options?.description,
      type: 'loading',
      duration: Number.POSITIVE_INFINITY,
    })

    promise.then(
      (value) => {
        const raw =
          typeof messages.success === 'function' ? messages.success(value) : messages.success
        const msg = normalizeMessage(raw)
        glassToastStore.add(msg.title, {
          ...options,
          id,
          description: msg.description,
          type: 'success',
          duration: options?.duration ?? DEFAULT_DURATION,
        })
      },
      (reason) => {
        const raw =
          typeof messages.error === 'function' ? messages.error(reason) : messages.error
        const msg = normalizeMessage(raw)
        glassToastStore.add(msg.title, {
          ...options,
          id,
          description: msg.description,
          type: 'error',
          duration: options?.duration ?? DEFAULT_DURATION,
        })
      },
    )

    return promise
  }

  fn.dismiss = (id, swipeDirection) => glassToastStore.dismiss(id, swipeDirection)
  fn.dismissAll = () => glassToastStore.dismissAll()

  return fn
}

export const glassToast: GlassToastFn = createGlassToast()
