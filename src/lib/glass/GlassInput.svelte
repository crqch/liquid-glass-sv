<script module lang="ts">
import type { Snippet } from 'svelte'
import type { HTMLInputAttributes } from 'svelte/elements'
import type { GlassMaterial, GlassOptics } from './GlassLayer.svelte'

export type GlassInputSize = 'sm' | 'md' | 'lg'

export type GlassInputProps = {
  /** Current input value (supports `bind:value`). */
  value?: string
  /** Called whenever the value changes (typing or clearing). */
  onValueChange?: (value: string) => void
  /** Native input type. Default `'text'`. */
  type?: HTMLInputAttributes['type']
  placeholder?: string
  disabled?: boolean
  readonly?: boolean
  /** A clear button that pinches off the field's end as a droplet while there is text. Default `true`. */
  clearable?: boolean
  /** Accessible name for the clear button. Default `'Clear'`. */
  clearLabel?: string
  /** 32, 40 or 48 px tall. Default `'md'`. */
  size?: GlassInputSize
  /** Glass look. Default `'clear'`. */
  material?: GlassMaterial
  /** Clear glass: how much tint covers the backdrop (0–1, default 0.74). */
  tint?: number
  /** Clear glass: how much the backdrop is frosted, in px (default 3.5). */
  blur?: number
  /** Fine-tuning of the glass (see GlassOptics). */
  optics?: GlassOptics
  /** Inside the glass, before the text (an icon or prefix). */
  leading?: Snippet
  /** Inside the glass, after the text (before the clear droplet). */
  trailing?: Snippet
  /** Error state or message. A non-empty string also displays a floating error pill. */
  error?: string | boolean
  /** Marks the field invalid (triggers `aria-invalid` and shake). */
  invalid?: boolean
  /** Shake from side to side when the value fails its check. Default `true`. */
  shake?: boolean
  /** Reference to the underlying `<input>` element. */
  ref?: HTMLInputElement
  /** Class applied to the outer glass host. */
  class?: string
  /** Class applied to the native `<input>`. */
  inputClass?: string
  [key: string]: unknown
}

/**
 * The shake of a value that fails its check: these steps of `translateX` (px) in this long (ms),
 * each step on this curve (motion's easeIn). Lué Studio's numbers.
 */
export const INPUT_SHAKE = { x: [0, -2, 2, -2, 2, 0], ms: 200, ease: 'cubic-bezier(.42,0,1,1)' }

/**
 * Error pill timing constants (Lué Studio's numbers).
 */
export const INPUT_ERROR = {
  from: { y: 20, scale: 0.9, blur: 4 },
  spring: { bounce: 0.2, visualDuration: 0.2 },
  hideAfter: 2000,
  leave: { y: -20, scale: 1.4, blur: 12, ms: 300, ease: 'cubic-bezier(0,0,.58,1)' },
}
</script>

<script lang="ts">
// GlassInput — a text field of liquid glass whose clear button is a droplet of it.
// Svelte port of bilalgursen/liquid-glass (MIT).

import { untrack } from 'svelte'
import GlassLayer, { type GlassOptics as LayerOptics } from './GlassLayer.svelte'

let {
  value = $bindable(''),
  onValueChange,
  type = 'text',
  placeholder,
  disabled = false,
  readonly = false,
  clearable = true,
  clearLabel = 'Clear',
  size = 'md',
  material = 'clear',
  tint = 0.74,
  blur = 3.5,
  optics,
  leading,
  trailing,
  error,
  invalid = false,
  shake = true,
  ref = $bindable<HTMLInputElement | undefined>(undefined),
  class: className = '',
  inputClass = '',
  ...rest
}: GlassInputProps = $props()

const sizes: Record<GlassInputSize, { h: number; pad: number }> = {
  sm: { h: 32, pad: 12 },
  md: { h: 40, pad: 16 },
  lg: { h: 48, pad: 18 },
}

// Apart, the body ends this far from the host's end (× its height): the droplet + DROPLET_GAP (0.25).
const APART = 1.25

// Search's field glass: Button's glass with a frosted face that takes a quarter of the kit's
// light, a hairline of dark on its very edge, vivid colour through it and Card's shadow.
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

const s = $derived(sizes[size])
const glassOptics = $derived<LayerOptics>({
  ...OPTICS,
  ...optics,
  dark: { ...OPTICS.dark, ...optics?.dark },
})

const filled = $derived((value ?? '') !== '')
const out = $derived(clearable && filled && !disabled && !readonly)
const isInvalid = $derived(Boolean(invalid || error))
const errorMessage = $derived(typeof error === 'string' && error.length > 0 ? error : '')

let hostEl = $state<HTMLDivElement | undefined>()
let focusPulse = $state(0)
let focused = $state(false)
let activeShake: Animation | undefined

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

function playShake() {
  if (!shake || reduced()) return
  const target = hostEl?.closest<HTMLElement>('[data-slot="field"]') ?? hostEl
  if (!target) return
  if (activeShake?.playState === 'running' && Number(activeShake.currentTime ?? 0) < 60) return
  activeShake?.cancel()
  const anim = target.animate(
    INPUT_SHAKE.x.map((x) => ({ transform: `translateX(${x}px)`, easing: INPUT_SHAKE.ease })),
    { duration: INPUT_SHAKE.ms },
  )
  const time = document.timeline?.currentTime
  if (time !== null && time !== undefined) anim.startTime = time
  activeShake = anim
}

let wasInvalid = untrack(() => isInvalid)
$effect(() => {
  const nowInvalid = isInvalid
  if (nowInvalid && !wasInvalid) {
    playShake()
  }
  wasInvalid = nowInvalid
})

$effect(() => {
  const input = ref
  if (!input || !shake) return
  const onInvalid = () => playShake()
  input.addEventListener('invalid', onInvalid)
  return () => {
    input.removeEventListener('invalid', onInvalid)
    activeShake?.cancel()
  }
})

function handleInput(e: Event) {
  const next = (e.currentTarget as HTMLInputElement).value
  value = next
  onValueChange?.(next)
}

function handleClear(e: MouseEvent) {
  e.stopPropagation()
  if (disabled || readonly) return
  value = ''
  onValueChange?.('')
  ref?.focus()
}

function handleHostPointerDown(e: PointerEvent) {
  if (e.target instanceof Element && e.target.closest('button, input')) return
  if (disabled) return
  e.preventDefault()
  ref?.focus()
}

function handleFocus(e: FocusEvent) {
  if (!focused) {
    focused = true
    focusPulse += 1
  }
  const userOnFocus = rest.onfocus as ((ev: FocusEvent) => void) | undefined
  userOnFocus?.(e)
}

function handleBlur(e: FocusEvent) {
  focused = false
  const userOnBlur = rest.onblur as ((ev: FocusEvent) => void) | undefined
  userOnBlur?.(e)
}

const spacerWidth = $derived(out ? Math.max(0, s.h * APART - s.pad / 2) : 0)
</script>

<div class="lg-input-wrap {className}">
  <div
    bind:this={hostEl}
    role="group"
    data-glass-host=""
    data-size={size}
    data-material={material}
    data-focused={focused ? '' : undefined}
    data-invalid={isInvalid ? '' : undefined}
    data-disabled={disabled ? '' : undefined}
    class="lg-input {material === 'clear' ? 'lg-glass-fallback' : ''}"
    style:height={`${s.h}px`}
    style:padding-left={`${s.pad}px`}
    style:padding-right={`${s.pad}px`}
    onpointerdown={handleHostPointerDown}
  >
    <GlassLayer
      {material}
      {tint}
      {blur}
      swell={false}
      pulse={focusPulse}
      droplet={clearable ? (out ? 'apart' : 'merged') : 'none'}
      optics={glassOptics}
    />

    {#if leading}
      <span class="lg-input__adornment lg-input__adornment--leading">
        {@render leading()}
      </span>
    {/if}

    <input
      {...rest}
      bind:this={ref}
      {type}
      {value}
      {placeholder}
      {disabled}
      {readonly}
      aria-invalid={isInvalid || undefined}
      class="lg-input__field {inputClass}"
      oninput={handleInput}
      onfocus={handleFocus}
      onblur={handleBlur}
    />

    {#if trailing}
      <span class="lg-input__adornment lg-input__adornment--trailing">
        {@render trailing()}
      </span>
    {/if}

    {#if clearable}
      <span aria-hidden="true" class="lg-input__spacer" style:width={`${spacerWidth}px`}></span>
      <button
        type="button"
        data-glass-drop=""
        aria-label={clearLabel}
        aria-hidden={!out || undefined}
        tabindex={out ? 0 : -1}
        class="lg-input__clear"
        class:lg-input__clear--out={out}
        class:lg-input__clear--clear-mat={material === 'clear'}
        style:width={`${s.h}px`}
        style:height={`${s.h}px`}
        onclick={handleClear}
      >
        <span aria-hidden="true" class="lg-input__clear-icon" class:lg-input__clear-icon--out={out}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round">
            <path d="M7 7l10 10M17 7 7 17" />
          </svg>
        </span>
      </button>
    {/if}
  </div>

  {#if errorMessage}
    <div role="alert" class="lg-input__error-wrap">
      <span class="lg-input__error-pill">{errorMessage}</span>
    </div>
  {/if}
</div>

<style>
.lg-input-wrap {
  position: relative;
  display: inline-flex;
  flex-direction: column;
  width: 18rem;
  max-width: 100%;
  flex-shrink: 0;
}

.lg-input {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  border-radius: 9999px;
  cursor: text;
  font-size: 16px;
  box-sizing: border-box;
}

@media (min-width: 640px) {
  .lg-input[data-size='sm'] {
    font-size: 13px;
  }
  .lg-input[data-size='md'] {
    font-size: 14px;
  }
}

.lg-input[data-disabled] {
  cursor: not-allowed;
  opacity: 0.4;
}

.lg-input[data-focused]:not([data-glass-ready]) {
  outline: 2px solid rgba(50, 145, 255, 0.45);
  outline-offset: 1px;
}

.lg-input__adornment {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  white-space: nowrap;
  opacity: 0.6;
  user-select: none;
}

.lg-input__adornment :global(svg) {
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
}

.lg-input[data-size='sm'] .lg-input__adornment :global(svg) {
  width: 0.875rem;
  height: 0.875rem;
}

.lg-input[data-size='lg'] .lg-input__adornment :global(svg) {
  width: 1.125rem;
  height: 1.125rem;
}

.lg-input__field {
  flex: 1 1 0%;
  min-width: 0;
  height: 100%;
  border: 0;
  padding: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 500;
  outline: none;
}

.lg-input__field::placeholder {
  font-weight: 400;
  color: currentColor;
  opacity: 0.5;
}

.lg-input__field:disabled {
  cursor: not-allowed;
}

.lg-input__spacer {
  margin-left: -0.5rem;
  flex-shrink: 0;
  transition: width 300ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.lg-input__clear {
  position: absolute;
  top: 50%;
  right: 0;
  transform: translateY(-50%);
  display: grid;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 9999px;
  background: transparent;
  color: inherit;
  cursor: pointer;
  outline: none;
  pointer-events: none;
}

.lg-input__clear--clear-mat {
  right: -1px;
}

.lg-input__clear--out {
  pointer-events: auto;
}

.lg-input__clear:focus-visible {
  outline: 2px solid #3291ff;
  outline-offset: 2px;
}

.lg-input__clear-icon {
  display: grid;
  place-items: center;
  transform: scale(0.4);
  opacity: 0;
  filter: blur(6px);
  transition:
    opacity 150ms cubic-bezier(0.2, 0.8, 0.2, 1),
    transform 150ms cubic-bezier(0.2, 0.8, 0.2, 1),
    filter 150ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.lg-input__clear-icon--out {
  transform: scale(1);
  opacity: 0.7;
  filter: blur(0px);
  transition-duration: 300ms;
  transition-delay: 150ms;
}

.lg-input__clear-icon svg {
  width: 1rem;
  height: 1rem;
}

.lg-input[data-size='sm'] .lg-input__clear-icon svg {
  width: 0.875rem;
  height: 0.875rem;
}

.lg-input[data-size='lg'] .lg-input__clear-icon svg {
  width: 1.125rem;
  height: 1.125rem;
}

.lg-input__error-wrap {
  position: relative;
  height: 0;
  display: grid;
  justify-items: center;
  pointer-events: none;
}

.lg-input__error-pill {
  margin-top: 0.25rem;
  border-radius: 9999px;
  background: rgba(206, 44, 60, 0.12);
  color: #a12d39;
  padding: 0.375rem 0.875rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
  letter-spacing: 0.02em;
  white-space: nowrap;
  -webkit-backdrop-filter: blur(3px);
  backdrop-filter: blur(3px);
  z-index: 10;
  animation: lg-input-error-in 260ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
}

:global([data-theme='dark']) .lg-input__error-pill {
  background: rgba(255, 92, 108, 0.16);
  color: #ffa3ac;
}

@media (prefers-color-scheme: dark) {
  :global(:root:not([data-theme='light'])) .lg-input__error-pill {
    background: rgba(255, 92, 108, 0.16);
    color: #ffa3ac;
  }
}

@keyframes lg-input-error-in {
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.92);
    filter: blur(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
    filter: blur(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .lg-input__spacer,
  .lg-input__clear-icon {
    transition: none;
  }
  .lg-input__clear-icon--out {
    transform: scale(1);
    filter: none;
  }
  .lg-input__error-pill {
    animation: none;
  }
}
</style>
