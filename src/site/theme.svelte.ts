import { flushSync } from 'svelte'
import { glassTempo, setGlassTempo, type GlassTempo } from '../lib/index'

export type ThemeMode = 'light' | 'dark'

const THEME_KEY = 'lg-theme'
const BAR: Record<ThemeMode, string> = {
  light: '#fbfbfc',
  dark: '#08090a',
}

/**
 * Upstream theme sweep settings (bilalgursen/liquid-glass/src/site/theme.ts):
 * the page leans in towards the switch for 620 ms, swaps theme, and a band of colour
 * comes down from the top with the new theme behind it.
 */
const TURN = {
  look: 'band' as const,
  gather: 620,
  hold: 1,
  strike: 1,
  snap: 440,
  release: 220,
  run: 2700,
  tight: 28,
  curve: 0.12,
  alpha: 1.1,
  brightness: 1.15,
  dim: 1.15,
  swell: 0.15,
  tones: 0,
  soft: 1.2,
  dusk: 0.09,
}

const PALETTE = {
  dark: {
    a: [0.6845, 0.4668, 0.5485] as [number, number, number],
    b: [0.3523, 0.3275, 0.4449] as [number, number, number],
    c: [0.5, 0.5, 0.5] as [number, number, number],
    d: [0.8777, 0.2144, 0.525] as [number, number, number],
  },
  light: {
    a: [0.2145, 0.5587, 0.8347] as [number, number, number],
    b: [0.258, 0.2285, 0.173] as [number, number, number],
    c: [0.5, 0.5, 0.5] as [number, number, number],
    d: [0.3511, 0.9302, 0.6401] as [number, number, number],
  },
}

function readInitialTheme(): ThemeMode {
  if (typeof document === 'undefined') return 'light'
  const attr = document.documentElement.getAttribute('data-theme')
  if (attr === 'dark' || attr === 'light') return attr
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {}
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyTheme(next: ThemeMode) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.setAttribute('data-theme', next)
  root.setAttribute('data-glass-tone', next)
  root.style.colorScheme = next
  for (const m of document.querySelectorAll('meta[name="theme-color"]')) {
    m.setAttribute('content', BAR[next])
  }
  try {
    localStorage.setItem(THEME_KEY, next)
  } catch {}
  // Finish CSS transitions started by the swap so theme colors flip crisply behind the band.
  const swap = new ResizeObserver(() => {
    swap.disconnect()
    for (const a of document.getAnimations()) {
      if (a instanceof CSSTransition) a.finish()
    }
  })
  swap.observe(root)
}

const loadSweep = () => import('../lib/glass/glass-sweep')

export const warmTheme = () => {
  void loadSweep().catch(() => {})
}

export function turnTheme(next: ThemeMode, control: Element) {
  loadSweep().then(
    ({ sweepFrom, sweepPage }) => {
      const { at, keep, above } = sweepFrom(control, 'center')
      const played = sweepPage({
        at,
        keep,
        above,
        from: 'top',
        colors: null,
        tune: { ...TURN, palette: PALETTE[next] },
        work: Promise.resolve(),
        change: () => {
          flushSync(() => {
            siteTheme.setTheme(next)
          })
        },
      })
      if (!played) siteTheme.setTheme(next)
    },
    () => siteTheme.setTheme(next),
  )
}

class SiteThemeStore {
  theme = $state<ThemeMode>(readInitialTheme())
  tempo = $state<GlassTempo>(glassTempo())

  setTheme(next: ThemeMode) {
    this.theme = next
    applyTheme(next)
  }

  toggleTheme() {
    this.setTheme(this.theme === 'dark' ? 'light' : 'dark')
  }

  setTempo(next: GlassTempo) {
    this.tempo = next
    setGlassTempo(next)
  }

  toggleTempo() {
    this.setTempo(this.tempo === 'default' ? 'quick' : 'default')
  }
}

export const siteTheme = new SiteThemeStore()
