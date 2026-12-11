<script lang="ts">
  import { highlight, langOf, type CodeLang } from './highlight'

  let {
    code,
    title,
    bare = false,
    class: className = '',
    lang,
  }: {
    code: string
    title?: string
    /** Drop the frame, for use inside another box. */
    bare?: boolean
    class?: string
    lang?: CodeLang
  } = $props()

  const resolvedLang = $derived(lang ?? langOf(title))
  const tokens = $derived(highlight(code, resolvedLang))

  let copied = $state(false)
  let timer: ReturnType<typeof setTimeout> | undefined

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      return
    }
    copied = true
    clearTimeout(timer)
    timer = setTimeout(() => (copied = false), 1400)
  }
</script>

<div class="code-block {className}" class:bare data-bare={bare}>
  {#if title}
    <div class="code-head">
      <span class="code-title">{title}</span>
      <button type="button" class="code-copy press" onclick={copy} aria-label="Copy code" title="Copy">
        <span aria-hidden="true" class="icon-swap">
          <svg class="code-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" data-shown={!copied}>
            <path d="M9 9h11v11H9Z" />
            <path d="M15 9V4H4v11h5" />
          </svg>
          <svg class="code-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" data-shown={copied}>
            <path d="m5 12.5 4.5 4.5L19 7.5" />
          </svg>
        </span>
      </button>
      <span role="status" class="sr-only">{copied ? 'Copied' : ''}</span>
    </div>
  {:else}
    <button type="button" class="code-copy code-copy-float press" onclick={copy} aria-label="Copy code" title="Copy">
      <span aria-hidden="true" class="icon-swap">
        <svg class="code-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" data-shown={!copied}>
          <path d="M9 9h11v11H9Z" />
          <path d="M15 9V4H4v11h5" />
        </svg>
        <svg class="code-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" data-shown={copied}>
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      </span>
    </button>
    <span role="status" class="sr-only">{copied ? 'Copied' : ''}</span>
  {/if}
  <pre class="code-pre"><code>{#each tokens as token}<span class={token.kind ? `tok-${token.kind}` : undefined}>{token.text}</span>{/each}</code></pre>
</div>

<style>
  .code-block {
    position: relative;
    overflow: hidden;
    border-radius: 12px;
    border: 1px solid var(--border);
    background: var(--code);
  }

  .code-block[data-bare='true'] {
    border: 0;
    border-radius: 0;
  }

  .code-head {
    display: flex;
    min-height: 2.5rem;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    border-bottom: 1px solid var(--border);
    padding: 0 0.375rem 0 1rem;
  }

  .code-title {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: var(--font-mono);
    font-size: var(--text-caption);
    color: var(--muted-foreground);
  }

  .code-copy {
    display: inline-flex;
    width: 1.75rem;
    height: 1.75rem;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: var(--muted-foreground);
    cursor: pointer;
  }

  .code-copy:hover {
    background: var(--muted);
    color: var(--foreground);
  }

  .code-copy-float {
    position: absolute;
    top: 0.5rem;
    right: 0.5rem;
    z-index: 1;
    background: color-mix(in srgb, var(--code) 82%, transparent);
    backdrop-filter: blur(6px);
  }

  .code-icon {
    width: 0.9rem;
    height: 0.9rem;
  }

  .code-pre {
    margin: 0;
    max-height: 32rem;
    overflow: auto;
    padding: 0.9rem 1rem;
    font-family: var(--font-mono);
    font-size: var(--text-ui);
    line-height: 1.7;
    color: var(--foreground);
    tab-size: 2;
  }

  .code-pre code {
    font: inherit;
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
