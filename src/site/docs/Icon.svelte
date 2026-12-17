<script lang="ts">
  /**
   * The site's small stroke icon set. The kit draws its own icons inside the glass; this is for
   * the plain HTML around the demos, where any inline SVG would do. 24 × 24, 1.7 stroke.
   */
  type IconName =
    | 'play'
    | 'arrow-right'
    | 'arrow-up'
    | 'arrow-left'
    | 'chevron-down'
    | 'chevron-left'
    | 'chevron-right'
    | 'plus'
    | 'minus'
    | 'check'
    | 'close'
    | 'search'
    | 'sun'
    | 'moon'
    | 'mail'
    | 'clock'
    | 'bell'
    | 'bell-off'
    | 'cloud'
    | 'navigation'
    | 'rotate-ccw'
    | 'archive'
    | 'flag'
    | 'more'
    | 'tag'
    | 'trash'
    | 'pencil'
    | 'copy'
    | 'share'
    | 'alarm'
    | 'sunrise'
    | 'notification'
    | 'file'
    | 'external'
    | 'menu'
    | 'layers'
    | 'sparkle'
    | 'volume'
    | 'settings'
    | 'github'
    | 'dots'

  let { name, size = 16, class: className = '', label }: { name: IconName; size?: number; class?: string; label?: string } = $props()

  const paths: Record<IconName, string[]> = {
    play: ['M8 5.5 19 12 8 18.5Z'],
    'arrow-right': ['M4.5 12h14', 'm13 6.5 5.5 5.5-5.5 5.5'],
    'arrow-up': ['M12 19V5', 'm6 11 6-6 6 6'],
    'arrow-left': ['M19.5 12h-14', 'm11 6.5-5.5 5.5 5.5 5.5'],
    'chevron-down': ['m6 9 6 6 6-6'],
    'chevron-left': ['m14.5 6-6 6 6 6'],
    'chevron-right': ['m9.5 6 6 6-6 6'],
    plus: ['M12 5v14', 'M5 12h14'],
    minus: ['M5 12h14'],
    check: ['m5 12.5 4.5 4.5L19 7.5'],
    close: ['M6 6l12 12', 'M18 6 6 18'],
    search: ['M11 4.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Z', 'm16 16 4.5 4.5'],
    sun: ['M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z', 'M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4'],
    moon: ['M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z'],
    mail: ['M3.5 6.5h17v11h-17Z', 'm3.5 7 8.5 6 8.5-6'],
    clock: ['M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Z', 'M12 7.5V12l3 2'],
    bell: ['M18 8.5a6 6 0 1 0-12 0c0 7-3 8.5-3 8.5h18s-3-1.5-3-8.5Z', 'M13.7 20.5a2 2 0 0 1-3.4 0'],
    'bell-off': ['M8.5 4.5A6 6 0 0 1 18 8.5c0 2 .3 3.6.7 4.9M6 6.1c0 .8 0 1.6 0 2.4 0 7-3 8.5-3 8.5h15', 'm3 3 18 18'],
    cloud: ['M7 18h10.5a4 4 0 0 0 .4-8 6 6 0 0 0-11.6 1.4A3.6 3.6 0 0 0 7 18Z'],
    navigation: ['M12 3.5 19 20l-7-4.5L5 20Z'],
    'rotate-ccw': ['M4.5 5.5v5h5', 'M5.2 10.5A7.5 7.5 0 1 1 7 17.3'],
    archive: ['M3.5 5.5h17v4h-17Z', 'M5 9.5v9h14v-9', 'M9.5 13h5'],
    flag: ['M6 21V4', 'M6 4c4-2 8 2 12 0v9c-4 2-8-2-12 0'],
    more: ['M6 12h.01M12 12h.01M18 12h.01'],
    dots: ['M5 12h.01M12 12h.01M19 12h.01'],
    tag: ['m3.5 12.2 8.7-8.7h8.3v8.3l-8.7 8.7Z', 'M15 9h.01'],
    trash: ['M4 7h16', 'M9 7V4.5h6V7', 'M6 7l1 13h10l1-13', 'M10 11v5M14 11v5'],
    pencil: ['M4 20l1-4.5L16 4.5a2.1 2.1 0 0 1 3 3L8 18.5Z', 'm14.5 6 3.5 3.5'],
    copy: ['M9 9h11v11H9Z', 'M15 9V4H4v11h5'],
    share: ['M12 15V3.5', 'm8 7 4-3.5L16 7', 'M5 12v8h14v-8'],
    alarm: ['M12 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z', 'M12 7.5V11l2.5 1.5', 'M4 4 2.5 5.5M20 4l1.5 1.5'],
    sunrise: ['M12 3v4', 'M5.5 9.5 7 11M18.5 9.5 17 11M3 18h18', 'M7 14a5 5 0 0 1 10 0', 'M2.5 21h19'],
    notification: ['M6 8.5a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4s2-1.5 2-6.5Z', 'M10 18.5a2 2 0 0 0 4 0'],
    file: ['M6 3.5h8l4 4v13H6Z', 'M14 3.5v4h4', 'M9 12h6M9 15.5h6'],
    external: ['M14 4h6v6', 'M20 4l-9 9', 'M18 14v5.5H4.5V6H10'],
    menu: ['M4 7h16M4 12h16M4 17h16'],
    layers: ['m12 3.5 9 4.5-9 4.5-9-4.5Z', 'm3 12 9 4.5 9-4.5', 'm3 16.5 9 4.5 9-4.5'],
    sparkle: ['M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7Z'],
    volume: ['M11 5 6 9H2.5v6H6l5 4V5Z', 'M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13'],
    settings: ['M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z', 'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z'],
    github: ['M12 2C6.48 2 2 6.48 2 12.02c0 4.43 2.87 8.18 6.84 9.5.5.09.68-.21.68-.48 0-.24 0-.87-.01-1.7-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.64-1.34-2.22-.25-4.56-1.11-4.56-4.95 0-1.09.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.03A9.56 9.56 0 0 1 12 6.84c.85 0 1.71.11 2.5.34 1.91-1.3 2.75-1.03 2.75-1.03.55 1.38.2 2.4.1 2.65.64.7 1.03 1.6 1.03 2.69 0 3.85-2.34 4.7-4.57 4.95.36.31.68.92.68 1.85 0 1.34-.01 2.42-.01 2.75 0 .27.18.58.69.48A10.02 10.02 0 0 0 22 12.02C22 6.48 17.52 2 12 2Z'],
  }

  const filled = $derived(name === 'play' || name === 'navigation' || name === 'sparkle' || name === 'github')
  const circles: Partial<Record<IconName, [number, number, number][]>> = {
    search: [[11, 11, 6.5]],
    sun: [[12, 12, 3.5]],
    clock: [[12, 12, 8.5]],
    settings: [[12, 12, 3.5]],
    alarm: [[12, 11, 7]],
  }
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill={filled ? 'currentColor' : 'none'}
  stroke={filled ? 'none' : 'currentColor'}
  stroke-width="1.7"
  stroke-linecap="round"
  stroke-linejoin="round"
  class={className}
  aria-hidden={label ? undefined : 'true'}
  role={label ? 'img' : undefined}
  aria-label={label}
>
  {#if circles[name]}
    {#each circles[name] ?? [] as [cx, cy, r]}
      <circle {cx} {cy} {r} />
    {/each}
  {/if}
  {#each paths[name] as d}
    <path {d} />
  {/each}
</svg>
