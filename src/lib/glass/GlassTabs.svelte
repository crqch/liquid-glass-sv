<script lang="ts" generics="T extends string = string">
// GlassTabs — a segmented control whose selection slides as a liquid glass lens.
// Svelte port of bilalgursen/liquid-glass (MIT).
//
//   let view = $state('week')
//   <GlassTabs
//     aria-label="Range"
//     bind:value={view}
//     options={[
//       { value: 'day', label: 'Day' },
//       { value: 'week', label: 'Week' },
//       { value: 'month', label: 'Month' },
//     ]}
//   />

import type { Snippet } from 'svelte'
import type { GlassMaterial } from './GlassLayer.svelte'
import GlassLens from './GlassLens.svelte'

export type GlassTabOption<V extends string = string> = {
  value: V
  label?: string | Snippet
  icon?: Snippet
  disabled?: boolean
  'aria-label'?: string
}

export type GlassTabsProps<V extends string = string> = {
  options: readonly GlassTabOption<V>[]
  value?: V | null
  onValueChange?: (value: V) => void
  'aria-label'?: string
  /** Side by side (default) or stacked. */
  orientation?: 'horizontal' | 'vertical'
  /** Submits the selected value under this name with the form around it. */
  name?: string
  size?: 'sm' | 'md' | 'lg'
  material?: GlassMaterial
  tint?: number
  disabled?: boolean
  /** Classes of the selected (resting) pill; its background colour is the lens colour. */
  highlightClass?: string
  class?: string
  style?: string
  [key: string]: unknown
}

let {
  options,
  value = $bindable<T | null>(null),
  onValueChange,
  'aria-label': ariaLabel,
  orientation = 'horizontal',
  name,
  size = 'md',
  material = 'clear',
  tint,
  disabled = false,
  highlightClass = '',
  class: className = '',
  style = '',
  ...rest
}: GlassTabsProps<T> = $props()

const vertical = $derived(orientation === 'vertical')
const hasOwnCorners = $derived(/(^|\s)!?rounded-/.test(className))

const tabStopValue = $derived.by(() => {
  if (disabled) return null
  const current = options.find((o) => o.value === value && !o.disabled)
  if (current) return current.value
  return options.find((o) => !o.disabled)?.value ?? null
})

const mergedStyle = $derived(
  tint !== undefined ? `--lg-tabs-tint: ${tint};${style ? ` ${style}` : ''}` : style || undefined,
)

const tabEls = new Map<T, HTMLButtonElement>()

function registerTab(node: HTMLButtonElement, val: T) {
  tabEls.set(val, node)
  return {
    update(nextVal: T) {
      if (nextVal !== val) {
        if (tabEls.get(val) === node) tabEls.delete(val)
        val = nextVal
        tabEls.set(val, node)
      }
    },
    destroy() {
      if (tabEls.get(val) === node) tabEls.delete(val)
    },
  }
}

function selectOption(option: GlassTabOption<T>) {
  if (disabled || option.disabled) return
  if (value !== option.value) {
    value = option.value
    onValueChange?.(option.value)
  }
}

function handleKeyDown(event: KeyboardEvent, current: GlassTabOption<T>) {
  if (disabled) return
  const enabled = options.filter((o) => !o.disabled)
  if (!enabled.length) return

  const prevKey = vertical ? 'ArrowUp' : 'ArrowLeft'
  const nextKey = vertical ? 'ArrowDown' : 'ArrowRight'

  let target: GlassTabOption<T> | undefined
  if (event.key === nextKey) {
    const idx = enabled.findIndex((o) => o.value === current.value)
    target = enabled[(idx + 1) % enabled.length]
  } else if (event.key === prevKey) {
    const idx = enabled.findIndex((o) => o.value === current.value)
    target = enabled[(idx - 1 + enabled.length) % enabled.length]
  } else if (event.key === 'Home') {
    target = enabled[0]
  } else if (event.key === 'End') {
    target = enabled[enabled.length - 1]
  }

  if (!target) return
  event.preventDefault()
  tabEls.get(target.value)?.focus()
  selectOption(target)
}
</script>

<div
  role="tablist"
  aria-label={ariaLabel}
  aria-orientation={orientation}
  aria-disabled={disabled || undefined}
  data-glass-host=""
  data-orientation={orientation}
  data-size={size}
  data-material={material}
  data-own-corners={hasOwnCorners ? 'true' : undefined}
  class="lg-tabs {className}"
  style={mergedStyle}
  {...rest}
>
  <GlassLens {value} {orientation} {disabled} />
  {#if name && value != null}
    <input type="hidden" {name} value={String(value)} {disabled} />
  {/if}
  {#each options as option (option.value)}
    {@const selected = option.value === value}
    {@const optionDisabled = disabled || !!option.disabled}
    <button
      use:registerTab={option.value}
      type="button"
      role="tab"
      aria-selected={selected}
      aria-disabled={optionDisabled || undefined}
      aria-label={option['aria-label']}
      disabled={optionDisabled}
      tabindex={option.value === tabStopValue ? 0 : -1}
      class="lg-tab"
      onclick={() => selectOption(option)}
      onkeydown={(e) => handleKeyDown(e, option)}
    >
      {#if selected}
        <span aria-hidden="true" data-glass-highlight="" class="lg-tab-highlight {highlightClass}"></span>
      {/if}
      {#if option.icon}
        <span class="lg-tab-slot">{@render option.icon()}</span>
      {/if}
      {#if typeof option.label === 'function'}
        <span class="lg-tab-slot">{@render option.label()}</span>
      {:else if option.label !== undefined && option.label !== ''}
        <span class="lg-tab-slot">{option.label}</span>
      {/if}
    </button>
  {/each}
</div>

<style>
.lg-tabs {
  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem;
  border-radius: 9999px;
  background: rgb(0 0 0 / 0.05);
}

.lg-tabs[data-orientation='vertical'] {
  flex-direction: column;
  align-items: stretch;
}

.lg-tabs[data-orientation='vertical'][data-size='sm']:not([data-own-corners='true']) {
  border-radius: 18px;
}

.lg-tabs[data-orientation='vertical'][data-size='md']:not([data-own-corners='true']) {
  border-radius: 20px;
}

.lg-tabs[data-orientation='vertical'][data-size='lg']:not([data-own-corners='true']) {
  border-radius: 24px;
}

.lg-tabs[aria-disabled='true'] {
  opacity: 0.5;
  pointer-events: none;
}

.lg-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 9999px;
  background: transparent;
  font-family: inherit;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  outline: none;
  user-select: none;
  -webkit-user-select: none;
  color: #737373;
  transition: color 200ms;
}

.lg-tabs[data-size='sm'] .lg-tab {
  height: 1.75rem;
  padding: 0 0.75rem;
  font-size: 0.75rem;
  gap: 0.375rem;
}

.lg-tabs[data-size='md'] .lg-tab {
  height: 2rem;
  padding: 0 0.875rem;
  font-size: 0.8125rem;
  gap: 0.375rem;
}

.lg-tabs[data-size='lg'] .lg-tab {
  height: 2.5rem;
  padding: 0 1rem;
  font-size: 0.875rem;
  gap: 0.5rem;
}

.lg-tabs[data-size='sm'] .lg-tab :global(svg) {
  width: 0.875rem;
  height: 0.875rem;
  flex-shrink: 0;
}

.lg-tabs[data-size='md'] .lg-tab :global(svg),
.lg-tabs[data-size='lg'] .lg-tab :global(svg) {
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
}

.lg-tab:not(:disabled):hover {
  color: #171717;
}

.lg-tab[aria-selected='true'] {
  color: #171717;
}

.lg-tab:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.lg-tab:focus-visible {
  box-shadow: 0 0 0 2px #3291ff;
}

:global([data-glass-moving]) .lg-tab {
  transition: none;
}

:global([data-glass-traveling]) .lg-tab[aria-selected='true'] {
  color: #737373;
}

.lg-tab-highlight {
  position: absolute;
  inset: 0;
  border-radius: 9999px;
  background: #ffffff;
  pointer-events: none;
}

:global([data-glass-moving]) .lg-tab-highlight {
  opacity: 0;
}

.lg-tab-slot {
  position: relative;
  z-index: 20;
  display: inline-flex;
  align-items: center;
}

@media (prefers-color-scheme: dark) {
  :global(:root:not([data-theme='light'])) .lg-tabs {
    background: rgb(255 255 255 / 0.08);
  }
  :global(:root:not([data-theme='light'])) .lg-tab {
    color: #a3a3a3;
  }
  :global(:root:not([data-theme='light'])) .lg-tab:not(:disabled):hover,
  :global(:root:not([data-theme='light'])) .lg-tab[aria-selected='true'] {
    color: #ffffff;
  }
  :global(:root:not([data-theme='light']) [data-glass-traveling]) .lg-tab[aria-selected='true'] {
    color: #a3a3a3;
  }
  :global(:root:not([data-theme='light'])) .lg-tab-highlight {
    background: #404040;
  }
}

:global(.dark) .lg-tabs,
:global([data-theme='dark']) .lg-tabs {
  background: rgb(255 255 255 / 0.08);
}

:global(.dark) .lg-tab,
:global([data-theme='dark']) .lg-tab {
  color: #a3a3a3;
}

:global(.dark) .lg-tab:not(:disabled):hover,
:global(.dark) .lg-tab[aria-selected='true'],
:global([data-theme='dark']) .lg-tab:not(:disabled):hover,
:global([data-theme='dark']) .lg-tab[aria-selected='true'] {
  color: #ffffff;
}

:global(.dark) :global([data-glass-traveling]) .lg-tab[aria-selected='true'],
:global([data-theme='dark']) :global([data-glass-traveling]) .lg-tab[aria-selected='true'] {
  color: #a3a3a3;
}

:global(.dark) .lg-tab-highlight,
:global([data-theme='dark']) .lg-tab-highlight {
  background: #404040;
}
</style>
