<script lang="ts">
  import { GlassSwitch } from '../../lib/index'
  import { siteTheme } from '../theme.svelte'
  import CodeBlock from './CodeBlock.svelte'
  import { DEMOS } from './demos'

  let {
    id,
    title,
    tempo = false,
    class: className = '',
  }: {
    id: string
    title?: string
    /** Components with a `tempo` prop: offer Default / Quick in the header. */
    tempo?: boolean
    class?: string
  } = $props()

  const demo = $derived(DEMOS[id])
  const source = $derived(
    demo
      ? demo.source
          .replaceAll("from '../../../lib/index'", "from '@crqch/liquid-glass-svelte'")
          .replaceAll("import type { GlassButtonProps } from '../../../lib/index'", "import type { GlassButtonProps } from '@crqch/liquid-glass-svelte'")
      : '',
  )
  let tab = $state<'preview' | 'code'>('preview')
  let lastId = $state('')
  $effect(() => {
    if (id !== lastId) {
      lastId = id
      tab = 'preview'
    }
  })
</script>

<div class="preview {className}">
  <div class="preview-bar">
    <div class="preview-tabs" role="tablist" aria-label={title ?? 'Example'}>
      <button
        type="button"
        role="tab"
        id={`tab-preview-${id}`}
        aria-controls={`panel-preview-${id}`}
        aria-selected={tab === 'preview'}
        class="preview-tab press"
        data-active={tab === 'preview'}
        onclick={() => (tab = 'preview')}
      >
        Preview
      </button>
      <button
        type="button"
        role="tab"
        id={`tab-code-${id}`}
        aria-controls={`panel-code-${id}`}
        aria-selected={tab === 'code'}
        class="preview-tab press"
        data-active={tab === 'code'}
        onclick={() => (tab = 'code')}
      >
        Code
      </button>
    </div>
    <span class="preview-file">{id}.svelte</span>
    {#if tempo}
      <div class="preview-tempo">
        <GlassSwitch
          size="sm"
          color="#ff9500"
          label="Quick"
          theme={siteTheme.theme}
          checked={siteTheme.tempo === 'quick'}
          onCheckedChange={(on) => siteTheme.setTempo(on ? 'quick' : 'default')}
        />
      </div>
    {/if}
  </div>

  <!-- The preview stays mounted so the glass keeps its state when you peek at the code. -->
  <div
    role="tabpanel"
    id={`panel-preview-${id}`}
    aria-labelledby={`tab-preview-${id}`}
    class="preview-panel"
    hidden={tab !== 'preview'}
  >
    <div class="stage">
      {#if demo}
        {@const Demo = demo.Component}
        <Demo />
      {:else}
        <p class="missing">Missing demo: {id}</p>
      {/if}
    </div>
  </div>

  <div
    role="tabpanel"
    id={`panel-code-${id}`}
    aria-labelledby={`tab-code-${id}`}
    class="preview-panel"
    hidden={tab !== 'code'}
  >
    {#if demo}
      <CodeBlock code={source} bare />
    {:else}
      <p class="missing">Missing demo: {id}</p>
    {/if}
  </div>
</div>

<style>
  .preview {
    overflow: hidden;
    border-radius: 16px;
    border: 1px solid var(--border);
    background: var(--background);
  }

  /* A popup opened from the stage draws past the preview's edge. */
  .preview:has(:global([data-glass-popup][data-open])) {
    overflow: visible;
  }

  .preview-bar {
    display: flex;
    min-height: 2.75rem;
    align-items: center;
    gap: 0.5rem;
    border-bottom: 1px solid var(--border);
    padding: 0 0.5rem;
  }

  .preview-tabs {
    display: flex;
    align-items: center;
    gap: 0.125rem;
  }

  .preview-tab {
    border: 0;
    border-radius: 8px;
    background: transparent;
    padding: 0.3rem 0.65rem;
    font-size: var(--text-ui);
    color: var(--muted-foreground);
    cursor: pointer;
  }

  .preview-tab[data-active='true'] {
    background: var(--muted);
    color: var(--foreground);
    font-weight: 500;
  }

  .preview-file {
    min-width: 0;
    margin-left: auto;
    overflow: hidden;
    padding-right: 0.5rem;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: var(--font-mono);
    font-size: var(--text-micro);
    color: var(--muted-foreground);
  }

  .preview-tempo {
    flex-shrink: 0;
    padding-right: 0.25rem;
  }

  @media (max-width: 520px) {
    .preview-file {
      display: none;
    }

    .preview-tempo {
      margin-left: auto;
      padding-right: 0;
    }
  }

  .preview-panel[hidden] {
    display: none;
  }

  .stage {
    position: relative;
    display: flex;
    min-height: 22rem;
    align-items: center;
    justify-content: center;
    padding: 2.5rem 1.5rem;
    background: var(--stage);
  }

  @media (min-width: 640px) {
    .stage {
      padding: 3rem;
    }
  }

  .missing {
    font-family: var(--font-mono);
    font-size: var(--text-caption);
    color: var(--muted-foreground);
  }
</style>
