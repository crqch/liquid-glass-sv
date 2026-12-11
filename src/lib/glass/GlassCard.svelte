<script lang="ts">
// GlassCard — a card made of liquid glass. Your content sits on it; its face frosts and
// tints whatever lies behind the card, so the text stays readable, and its rim pulls it
// towards the centre. Svelte port of bilalgursen/liquid-glass (MIT).

import type { Snippet } from 'svelte'
import GlassLayer, { type GlassMaterial, type GlassOptics } from './GlassLayer.svelte'

export type GlassCardProps = {
  children?: Snippet
  /** Glass look. Default `clear`: frosts and bends what is behind. `tinted` takes the card's own background colour. */
  material?: GlassMaterial
  /** Clear glass: how much tint covers the backdrop (0–1). Default: 0.85 of white on a light page, 0.62 of a dark grey on a dark one. */
  tint?: number
  /** Clear glass: how much the backdrop is frosted, in px like CSS `blur()` (default 3). `0` shows it sharp. */
  blur?: number
  /** Repaint the backdrop every frame, for content that moves behind the card. */
  live?: boolean
  /** Fine-tuning of the glass: tint colour, a rim line, frost mix, bend, light and shadow. */
  optics?: GlassOptics
  class?: string
  style?: string
  [key: string]: unknown
}

let {
  children,
  material = 'clear',
  tint,
  blur = 3,
  live = false,
  optics,
  class: className = '',
  style,
  ...rest
}: GlassCardProps = $props()

// The card's own glass: a rim-driven bend, a 3 px frost, 1.5× saturation, no light, CSS shadow.
const CARD_OPTICS: GlassOptics = {
  bendMode: 'radial',
  borderColor: '#000000',
  borderAlpha: 0,
  borderWidth: 0.95,
  outlineColor: '#000000',
  outlineAlpha: 0,
  outlineWidth: 0.1,
  frostMix: 1,
  frostEdge: 1,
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
  tintColor: '#282828',
  tint: 0.62,
  borderColor: '#ffffff',
  borderAlpha: 0.45,
  outlineColor: '#000000',
  outlineAlpha: 0.17,
}

const glass = $derived<GlassOptics>({
  ...CARD_OPTICS,
  ...optics,
  dark: {
    tintColor: DARK.tintColor,
    tint: tint ?? DARK.tint,
    borderColor: optics?.borderColor ?? DARK.borderColor,
    borderAlpha: optics?.borderAlpha ?? DARK.borderAlpha,
    outlineColor: optics?.outlineColor ?? DARK.outlineColor,
    outlineAlpha: optics?.outlineAlpha ?? DARK.outlineAlpha,
    ...optics?.dark,
  },
})

const hasOwnCorners = $derived(/(^|\s)!?rounded-/.test(className))
const look = $derived(
  `--lg-card-tint:${Math.min(1, Math.max(0, tint ?? 0.85))};` +
    `--lg-card-tint-dark:${Math.min(1, Math.max(0, tint ?? DARK.tint))};` +
    `--lg-card-blur:${Math.max(0, blur)}px;` +
    (style ?? ''),
)
</script>

<div
  data-glass-host=""
  data-material={material}
  class="lg-card {material === 'clear' ? 'lg-glass-fallback' : ''} {hasOwnCorners ? '' : 'lg-card--round'} {className}"
  style={look}
  {...rest}
>
  <!-- The glass layer must be the host's first child. -->
  <GlassLayer {material} tint={tint ?? 0.85} {blur} {live} swell={false} optics={glass} />
  <!-- The drop shadow, under the glass: an outer box-shadow never paints inside its own box. -->
  <span aria-hidden="true" class="lg-card__shadow"></span>
  {@render children?.()}
</div>
