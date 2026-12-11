<script lang="ts">
  import { onMount } from 'svelte'
  import './lib/glass/glass.css'
  import { GlassToaster } from './lib/index'
  import Header from './site/Header.svelte'
  import Footer from './site/Footer.svelte'
  import HomePage from './site/HomePage.svelte'
  import DocsPage from './site/docs/DocsPage.svelte'
  import { pageBySlug } from './site/docs/content'
  import { router } from './site/router.svelte'

  const COMPONENTS = [
    { slug: 'button', name: 'Button' },
    { slug: 'action-button', name: 'Action Button' },
    { slug: 'tabs', name: 'Tabs' },
    { slug: 'badge', name: 'Badge' },
    { slug: 'slide-to-confirm', name: 'Slide to Confirm' },
    { slug: 'card', name: 'Card' },
    { slug: 'range-slider', name: 'Range Slider' },
    { slug: 'switch', name: 'Switch' },
    { slug: 'checkbox', name: 'Checkbox' },
    { slug: 'select', name: 'Select' },
    { slug: 'button-group', name: 'Button Group' },
    { slug: 'dropdown-menu', name: 'Dropdown Menu' },
    { slug: 'popover', name: 'Popover' },
    { slug: 'menu', name: 'Menu' },
    { slug: 'search', name: 'Search' },
    { slug: 'input', name: 'Input' },
    { slug: 'dialog', name: 'Dialog' },
    { slug: 'accordion', name: 'Accordion' },
    { slug: 'toast', name: 'Toast' },
    { slug: 'date-reel', name: 'Date Reel' },
    { slug: 'carousel', name: 'Carousel' },
    { slug: 'sweep', name: 'Sweep' },
  ] as const

  const route = $derived(router.route)

  $effect(() => {
    if (typeof document === 'undefined') return
    if (route.kind === 'home') document.title = 'Liquid Glass UI — glass components for Svelte'
    else if (route.kind === 'docs') {
      const page = pageBySlug(route.slug)
      document.title = page ? `${page.title} — Liquid Glass UI` : 'Page not found — Liquid Glass UI'
    } else document.title = 'Page not found — Liquid Glass UI'
  })

  onMount(() => {
    const onPop = () => router.sync()
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  })

  function navigate(to: string) {
    router.navigate(to)
  }
</script>

<Header pathname={router.pathname} onNavigate={navigate} />

{#if route.kind === 'home'}
  <HomePage components={COMPONENTS} onNavigate={navigate} />
{:else if route.kind === 'docs'}
  <DocsPage slug={route.slug} />
{:else}
  <main class="not-found site-column">
    <p class="nf-code">404</p>
    <h1>Page not found</h1>
    <p>The page you are looking for does not exist.</p>
    <a href="/" class="nf-back press" onclick={(event) => { event.preventDefault(); navigate('/') }}>Back to home</a>
  </main>
{/if}

<Footer components={COMPONENTS} onNavigate={navigate} />

<GlassToaster title="Notifications" />

<style>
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

  .nf-code {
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

  .nf-back {
    margin-top: 0.75rem;
    border-radius: 9999px;
    border: 1px solid var(--border);
    padding: 0.5rem 1rem;
    font-size: var(--text-ui);
    color: var(--foreground);
  }

  .nf-back:hover {
    border-color: var(--border-strong);
    background: var(--muted);
  }
</style>
