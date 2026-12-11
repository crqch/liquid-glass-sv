<script lang="ts">
  import { pageBySlug } from './content'
  import DocsArticle from './DocsArticle.svelte'
  import DocsSidebar from './DocsSidebar.svelte'
  import { docsPath, handleLink } from '../router.svelte'

  let { slug }: { slug: string } = $props()

  const page = $derived(pageBySlug(slug))
</script>

{#if page}
  <div class="docs-shell site-column">
    <DocsSidebar {slug} />
    <DocsArticle {page} />
  </div>
{:else}
  <div class="not-found site-column">
    <p class="code">404</p>
    <h1>Page not found</h1>
    <p>The page you are looking for does not exist.</p>
    <a class="back press" href={docsPath('introduction')} onclick={(event) => handleLink(event, docsPath('introduction'))}>
      Back to the docs
    </a>
  </div>
{/if}

<style>
  .docs-shell {
    display: flex;
    min-height: calc(100dvh - 4rem);
    gap: 2.5rem;
    padding-inline: 1rem;
  }

  @media (min-width: 640px) {
    .docs-shell {
      padding-inline: 1.5rem;
    }
  }

  @media (min-width: 1024px) {
    .docs-shell {
      gap: 3.5rem;
      padding-left: 0;
    }
  }

  .not-found {
    display: flex;
    min-height: 60vh;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    padding: 4rem 1.5rem;
    text-align: center;
  }

  .code {
    margin: 0;
    font-family: var(--font-mono);
    font-size: var(--text-caption);
    color: var(--faint);
  }

  h1 {
    margin: 0;
    font-family: var(--font-display);
    font-weight: 400;
    font-size: clamp(2rem, 5vw, 3rem);
    letter-spacing: -0.01em;
  }

  .not-found p {
    margin: 0;
    color: var(--muted-foreground);
  }

  .back {
    margin-top: 0.75rem;
    border-radius: 9999px;
    border: 1px solid var(--border);
    padding: 0.5rem 1rem;
    font-size: var(--text-ui);
    color: var(--foreground);
  }

  .back:hover {
    border-color: var(--border-strong);
    background: var(--muted);
  }
</style>
