const active = new WeakMap<Element, { end: number; raf: number }>()

/**
 * Glass that CSS moves (e.g. a button that grows and pushes siblings beside it) is not notified
 * automatically by ResizeObserver on the siblings. For `durationMs`, dispatches `glass-measure` on
 * every `[data-glass-host]` descendant of `root` (and `root` itself if it matches) on each
 * animation frame so each glass layer re-measures and draws at its current position.
 */
export function followGlass(root: Element | null, durationMs = 350): void {
  if (!root || typeof requestAnimationFrame === 'undefined') return

  const end = performance.now() + Math.max(0, durationMs)
  const existing = active.get(root)
  if (existing) {
    existing.end = Math.max(existing.end, end)
    return
  }

  const state = { end, raf: 0 }
  active.set(root, state)

  const tick = () => {
    if (!root.isConnected) {
      active.delete(root)
      return
    }

    const hosts = root.querySelectorAll('[data-glass-host]')
    const targets = root.matches('[data-glass-host]') ? [root, ...hosts] : hosts
    for (const el of targets) {
      el.dispatchEvent(new Event('glass-measure'))
    }

    if (performance.now() < state.end) {
      state.raf = requestAnimationFrame(tick)
    } else {
      active.delete(root)
    }
  }

  state.raf = requestAnimationFrame(tick)
}
