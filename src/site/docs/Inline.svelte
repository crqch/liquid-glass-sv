<script lang="ts">
  /** `code` and **bold** inside a docs string. */
  let { text }: { text: string } = $props()

  const parts = $derived(text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g))
</script>

{#each parts as part, i}{#if part.startsWith('`')}<code class="inline-code">{part.slice(1, -1)}</code>{:else if part.startsWith('**')}<strong class="inline-strong">{part.slice(2, -2)}</strong>{:else}{part}{/if}{/each}

<style>
  .inline-code {
    border-radius: 5px;
    border: 1px solid var(--border);
    background: var(--muted);
    padding: 0.05rem 0.3rem;
    font-family: var(--font-mono);
    font-size: 0.88em;
    overflow-wrap: anywhere;
    color: var(--foreground);
  }

  .inline-strong {
    font-weight: 500;
    color: var(--foreground);
  }
</style>
