<script lang="ts">
  type Pm = 'bun' | 'npm' | 'pnpm'
  const PMS: Pm[] = ['bun', 'npm', 'pnpm']
  const KEY = 'lg-pm'

  const readPm = (): Pm => {
    if (typeof localStorage === 'undefined') return 'bun'
    try {
      const saved = localStorage.getItem(KEY)
      if (saved === 'bun' || saved === 'npm' || saved === 'pnpm') return saved
    } catch {}
    return 'bun'
  }

  let pm = $state<Pm>(readPm())
  let copied = $state(false)
  let timer: ReturnType<typeof setTimeout> | undefined

  const command = $derived(pm === 'npm' ? 'npm install @crqch/liquid-glass-svelte' : `${pm} add @crqch/liquid-glass-svelte`)

  function choose(next: Pm) {
    pm = next
    try {
      localStorage.setItem(KEY, next)
    } catch {}
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(command)
    } catch {
      return
    }
    copied = true
    clearTimeout(timer)
    timer = setTimeout(() => (copied = false), 1400)
  }
</script>

<div class="install">
  <div class="install-bar">
    <div class="pm-tabs" role="tablist" aria-label="Package manager">
      {#each PMS as tab}
        <button
          type="button"
          role="tab"
          aria-selected={pm === tab}
          tabindex={pm === tab ? 0 : -1}
          class="pm-tab press"
          data-active={pm === tab}
          onclick={() => choose(tab)}
        >
          {tab}
        </button>
      {/each}
    </div>
    <button type="button" class="copy press" onclick={copy} aria-label="Copy install command">
      <span aria-hidden="true" class="icon-swap">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" class="copy-icon" data-shown={!copied}>
          <path d="M9 9h11v11H9Z" />
          <path d="M15 9V4H4v11h5" />
        </svg>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" class="copy-icon" data-shown={copied}>
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      </span>
    </button>
    <span role="status" class="sr-only">{copied ? 'Copied' : ''}</span>
  </div>
  <div class="install-cmd">
    <span aria-hidden="true" class="prompt">$</span>
    <code>{command}</code>
  </div>
  <p class="install-note">
    Then import <code class="inline-code">@crqch/liquid-glass-svelte/glass.css</code> once in your root layout.
  </p>
</div>

<style>
  .install {
    overflow: hidden;
    border-radius: 12px;
    border: 1px solid var(--border);
    background: var(--code);
  }

  .install-bar {
    display: flex;
    height: 2.5rem;
    align-items: center;
    gap: 0.25rem;
    border-bottom: 1px solid var(--border);
    padding: 0 0.375rem 0 0.5rem;
  }

  .pm-tabs {
    display: flex;
    gap: 0.125rem;
  }

  .pm-tab {
    border: 0;
    border-radius: 7px;
    background: transparent;
    padding: 0.25rem 0.55rem;
    font-family: var(--font-mono);
    font-size: var(--text-caption);
    color: var(--muted-foreground);
    cursor: pointer;
  }

  .pm-tab[data-active='true'] {
    background: var(--muted);
    color: var(--foreground);
  }

  .copy {
    display: inline-flex;
    width: 1.75rem;
    height: 1.75rem;
    margin-left: auto;
    align-items: center;
    justify-content: center;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: var(--muted-foreground);
    cursor: pointer;
  }

  .copy:hover {
    background: var(--muted);
    color: var(--foreground);
  }

  .copy-icon {
    width: 0.9rem;
    height: 0.9rem;
  }

  .install-cmd {
    display: flex;
    align-items: baseline;
    gap: 0.75rem;
    padding: 0.8rem 1rem;
  }

  .prompt {
    user-select: none;
    font-family: var(--font-mono);
    font-size: var(--text-ui);
    color: var(--muted-foreground);
  }

  .install-cmd code {
    min-width: 0;
    flex: 1;
    overflow-wrap: anywhere;
    font-family: var(--font-mono);
    font-size: var(--text-ui);
    white-space: pre-wrap;
    color: var(--foreground);
  }

  .install-note {
    margin: 0;
    border-top: 1px solid var(--border);
    padding: 0.65rem 1rem;
    font-size: var(--text-caption);
    line-height: 1.55;
    color: var(--muted-foreground);
  }

  .inline-code {
    border-radius: 5px;
    border: 1px solid var(--border);
    background: var(--background);
    padding: 0.05rem 0.3rem;
    font-family: var(--font-mono);
    font-size: 0.9em;
    color: var(--foreground);
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
</style>
