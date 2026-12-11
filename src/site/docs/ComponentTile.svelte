<script lang="ts">
  import { onMount } from 'svelte'
  import type { DocPage } from './content'
  import { DEMOS } from './demos'
  import Icon from './Icon.svelte'
  import { docsPath, handleLink } from '../router.svelte'

  let {
    page,
    index,
    wide = false,
    inspector = false,
  }: {
    page: DocPage
    index: number
    wide?: boolean
    inspector?: boolean
  } = $props()

  const demo = $derived(page.hero ? DEMOS[page.hero] : undefined)
  let shown = $state(false)
  let stageEl: HTMLDivElement | undefined = $state()

  onMount(() => {
    if (index === 0) {
      shown = true
      return
    }
    if (!stageEl) return
    // The next screen of tiles comes up at once; below that the demo waits until it is near.
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          shown = true
          observer.disconnect()
        }
      },
      { rootMargin: '100% 0px' },
    )
    observer.observe(stageEl)
    return () => observer.disconnect()
  })
</script>

<article class="tile" class:wide>
  <div class="tile-stage" class:wide-stage={wide} bind:this={stageEl} data-slug={page.slug}>
    {#if shown && demo}
      {@const Demo = demo.Component}
      <Demo />
    {/if}
    {#if inspector}
      <div aria-hidden="true" class="inspector">
        <div class="inspector-side inspector-left">
          <span class="note" style="translate: 0 -20px">material: clear<span class="line"></span><span class="knob"></span></span>
          <span class="note" style="translate: 0 20px">size: xl · 64px<span class="line"></span><span class="knob"></span></span>
        </div>
        <div class="inspector-side inspector-right">
          <span class="note" style="translate: 0 -20px"><span class="knob"></span><span class="line"></span>hover: spring ζ 0.42</span>
          <span class="note" style="translate: 0 20px"><span class="knob"></span><span class="line"></span>refraction: 44</span>
        </div>
      </div>
    {/if}
  </div>

  <a
    class="tile-link"
    href={docsPath(page.slug)}
    aria-label={`Open: ${page.title}`}
    onclick={(event) => handleLink(event, docsPath(page.slug))}
  >
    <span class="tile-copy">
      <span class="tile-title">{page.title}</span>
      {#if page.signature}<span class="tile-signature">{page.signature}</span>{/if}
    </span>
    <span aria-hidden="true" class="tile-arrow"><Icon name="arrow-right" size={16} /></span>
  </a>
</article>

<style>
  .tile {
    position: relative;
    display: flex;
    min-width: 0;
    flex-direction: column;
    overflow: hidden;
    border-radius: 28px;
    background: var(--stage);
    container-type: inline-size;
  }

  /* An open select, menu or popover draws past the tile's edges, over its title. */
  .tile:has(:global([data-glass-popup][data-open])) {
    overflow: visible;
  }

  @media (min-width: 640px) {
    .tile.wide {
      grid-column: span 2;
    }
  }

  .tile-stage {
    position: relative;
    z-index: 1;
    display: flex;
    min-height: 17rem;
    flex: 1;
    align-items: center;
    justify-content: center;
    padding: 3rem 1.25rem 0.5rem;
  }

  @media (min-width: 640px) {
    .tile-stage {
      min-height: 21rem;
      padding: 4.5rem 1.5rem 1rem;
    }
  }

  .tile-stage.wide-stage {
    min-height: 20rem;
  }

  /* A couple of demos are drawn for a page, not a 300 px tile: show them a little smaller. */
  .tile-stage[data-slug='search'] > :global(*) {
    zoom: 0.82;
  }

  .tile-stage[data-slug='date-reel'] > :global(*) {
    zoom: 0.8;
  }

  @media (min-width: 640px) {
    .tile-stage.wide-stage {
      min-height: 28rem;
      padding-top: 5rem;
    }
  }

  .tile-link {
    position: relative;
    z-index: 0;
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 1.5rem;
    padding: 1rem 1.75rem 1.5rem;
  }

  .tile-copy {
    display: flex;
    min-width: 0;
    flex-direction: column;
    gap: 0.25rem;
  }

  .tile-title {
    font-size: 1.1875rem;
    font-weight: 600;
    line-height: 1.2;
    letter-spacing: -0.02em;
    color: var(--foreground);
  }

  .tile-signature {
    max-width: 42ch;
    font-size: var(--text-body-sm);
    line-height: 1.35;
    color: var(--muted-foreground);
  }

  .tile-arrow {
    display: flex;
    width: 2.25rem;
    height: 2.25rem;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    border-radius: 9999px;
    background: color-mix(in srgb, var(--foreground) 6%, transparent);
    color: var(--foreground);
    transition:
      background-color 150ms var(--ease-out),
      translate 150ms var(--ease-out);
  }

  .tile-link:hover .tile-arrow {
    background: color-mix(in srgb, var(--foreground) 11%, transparent);
    translate: 2px 0;
  }

  .inspector {
    pointer-events: none;
    position: absolute;
    inset: 0;
    display: none;
  }

  @container (min-width: 1080px) {
    .inspector {
      display: block;
    }
  }

  .inspector-side {
    position: absolute;
    top: 50%;
  }

  .inspector-left {
    right: calc(50% + 312px);
    display: flex;
    flex-direction: column;
    align-items: flex-end;
  }

  .inspector-right {
    left: calc(50% + 312px);
    display: flex;
    flex-direction: column;
    align-items: flex-start;
  }

  .note {
    display: flex;
    height: 0;
    align-items: center;
    gap: 0.625rem;
    white-space: nowrap;
    font-family: var(--font-mono);
    font-size: var(--text-micro);
    color: var(--muted-foreground);
  }

  .line {
    width: 2.5rem;
    height: 1px;
    background: repeating-linear-gradient(to right, var(--border-strong) 0 50%, transparent 50% 100%) 0 0 / 4px 1px;
  }

  .knob {
    width: 5px;
    height: 5px;
    border-radius: 9999px;
    background: color-mix(in srgb, var(--foreground) 35%, transparent);
  }
</style>
