<script lang="ts">
  import { COMPONENT_PAGES, START_PAGES } from './content'
  import { docsPath, handleLink } from '../router.svelte'

  let { slug }: { slug: string } = $props()

  const resources = [
    { label: 'Changelog', href: 'https://github.com/crqch/liquid-glass-sv/releases', external: true },
    { label: 'llms.txt', href: '/llms.txt', external: false },
    { label: 'GitHub', href: 'https://github.com/crqch/liquid-glass-sv', external: true },
  ]
</script>

<aside class="docs-sidebar" aria-label="Docs">
  <nav class="sidebar-scroll">
    <div class="group">
      <p class="group-title">Get started</p>
      {#each START_PAGES as page}
        <a
          href={docsPath(page.slug)}
          class="row"
          class:active={slug === page.slug}
          aria-current={slug === page.slug ? 'page' : undefined}
          onclick={(event) => handleLink(event, docsPath(page.slug))}
        >
          <span class="row-label">{page.title}</span>
        </a>
      {/each}
    </div>

    <div class="group">
      <p class="group-title">Components</p>
      {#each COMPONENT_PAGES as page}
        <a
          href={docsPath(page.slug)}
          class="row"
          class:active={slug === page.slug}
          aria-current={slug === page.slug ? 'page' : undefined}
          onclick={(event) => handleLink(event, docsPath(page.slug))}
        >
          <span class="row-label">{page.title}</span>
        </a>
      {/each}
    </div>

    <div class="group">
      <p class="group-title">Resources</p>
      {#each resources as item}
        {#if item.external}
          <a href={item.href} target="_blank" rel="noreferrer" class="row">
            <span class="row-label">{item.label}</span>
          </a>
        {:else}
          <a href={item.href} class="row">
            <span class="row-label">{item.label}</span>
          </a>
        {/if}
      {/each}
    </div>
  </nav>

  <div class="sidebar-foot">
    <a href="/docs/installation" class="whats-new press" onclick={(event) => handleLink(event, '/docs/installation')}>
      <span class="dot" aria-hidden="true"></span>
      <span>Installation</span>
      <span class="ver">v0.2.0 alpha</span>
      <span class="arrow" aria-hidden="true">→</span>
    </a>
  </div>
</aside>

<style>
  .docs-sidebar {
    display: none;
  }

  @media (min-width: 1024px) {
    .docs-sidebar {
      position: sticky;
      top: 4rem;
      display: flex;
      height: calc(100dvh - 4rem);
      width: 248px;
      flex-shrink: 0;
      flex-direction: column;
      padding: 2rem 1rem;
    }
  }

  .sidebar-scroll {
    display: flex;
    min-height: 0;
    flex: 1;
    flex-direction: column;
    gap: 1.75rem;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
  }

  .group {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }

  .group-title {
    margin: 0;
    padding: 0 0.75rem 0.5rem;
    font-size: var(--text-caption);
    font-weight: 500;
    color: var(--muted-foreground);
  }

  .row {
    position: relative;
    display: flex;
    height: 2rem;
    align-items: center;
    gap: 0.5rem;
    border-radius: 8px;
    padding: 0 0.5rem 0 0.75rem;
    font-size: var(--text-ui);
    color: var(--muted-foreground);
    transition:
      color 150ms var(--ease-out),
      background-color 150ms var(--ease-out);
  }

  .row:hover {
    background: color-mix(in srgb, var(--muted) 60%, transparent);
    color: var(--foreground);
  }

  .row.active {
    background: var(--muted);
    font-weight: 500;
    color: var(--foreground);
  }

  .row-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sidebar-foot {
    padding-top: 1rem;
  }

  .whats-new {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    border-radius: 12px;
    border: 1px solid var(--border);
    background: var(--surface);
    padding: 0.55rem 0.65rem;
    font-size: var(--text-caption);
    color: var(--foreground);
  }

  .whats-new:hover {
    border-color: var(--border-strong);
  }

  .dot {
    width: 0.4rem;
    height: 0.4rem;
    border-radius: 9999px;
    background: var(--kind-new);
  }

  .ver {
    margin-left: auto;
    font-family: var(--font-mono);
    font-size: var(--text-micro);
    color: var(--muted-foreground);
  }

  .arrow {
    color: var(--faint);
  }
</style>
