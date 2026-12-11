<script lang="ts">
  import { tick } from 'svelte'
  import './lib/glass/glass.css'
  import { GlassToaster } from './lib/index'
  import Header, { type SiteView } from './site/Header.svelte'
  import Footer from './site/Footer.svelte'
  import HomePage from './site/HomePage.svelte'
  import ComponentsPage from './site/ComponentsPage.svelte'

  const COMPONENTS = [
    { slug: 'button', name: 'Button' },
    { slug: 'action-button', name: 'Action Button' },
    { slug: 'tabs', name: 'Tabs' },
    { slug: 'badge', name: 'Badge' },
    { slug: 'slide-to-confirm', name: 'Slide to Confirm' },
    { slug: 'card', name: 'Card' },
    { slug: 'button-group', name: 'Button Group' },
    { slug: 'sweep', name: 'Sweep' },
    { slug: 'dialog', name: 'Dialog' },
    { slug: 'toaster', name: 'Toaster' },
    { slug: 'popover', name: 'Popover' },
    { slug: 'select', name: 'Select' },
    { slug: 'menu', name: 'Menu' },
    { slug: 'dropdown-menu', name: 'Dropdown Menu' },
    { slug: 'input', name: 'Input' },
    { slug: 'search', name: 'Search' },
    { slug: 'accordion', name: 'Accordion' },
    { slug: 'carousel', name: 'Carousel' },
    { slug: 'date-reel', name: 'Date Reel' },
    { slug: 'checkbox', name: 'Checkbox' },
    { slug: 'switch', name: 'Switch' },
    { slug: 'range-slider', name: 'Range Slider' },
  ] as const

  let view = $state<SiteView>('home')

  async function navigate(next: SiteView, targetId?: string) {
    view = next
    await tick()
    if (targetId) {
      const el = document.getElementById(targetId)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
  }
</script>

<Header {view} onNavigate={navigate} />

{#if view === 'home'}
  <HomePage components={COMPONENTS} onNavigate={navigate} />
{:else}
  <ComponentsPage components={COMPONENTS} />
{/if}

<Footer components={COMPONENTS} onNavigate={navigate} />

<GlassToaster />
