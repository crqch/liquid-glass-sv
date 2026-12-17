<script lang="ts">
  import { anchor, COMPONENT_PAGES, neighbours, START_PAGES, tocOf, type Block, type DocPage } from './content'
  import { docsPath, handleLink, router } from '../router.svelte'
  import CodeBlock from './CodeBlock.svelte'
  import ComponentGrid from './ComponentGrid.svelte'
  import DemoPreview from './DemoPreview.svelte'
  import Icon from './Icon.svelte'
  import Inline from './Inline.svelte'
  import InstallCommand from './InstallCommand.svelte'
  import PropsTable from './PropsTable.svelte'

  let { page }: { page: DocPage } = $props()

  const prev = $derived(neighbours(page.slug).prev)
  const next = $derived(neighbours(page.slug).next)
  const toc = $derived(tocOf(page))

  const sourceFile = $derived.by(() => {
    if (page.group !== 'components') return null
    const map: Record<string, string> = {
      button: 'GlassButton.svelte',
      'action-button': 'GlassActionButton.svelte',
      tabs: 'GlassTabs.svelte',
      badge: 'GlassBadge.svelte',
      'slide-to-confirm': 'GlassSlideToConfirm.svelte',
      card: 'GlassCard.svelte',
      'range-slider': 'controls/GlassRangeSlider.svelte',
      switch: 'controls/GlassSwitch.svelte',
      checkbox: 'controls/GlassCheckbox.svelte',
      select: 'GlassSelect.svelte',
      'button-group': 'GlassButtonGroup.svelte',
      'dropdown-menu': 'GlassDropdownMenu.svelte',
      popover: 'GlassPopover.svelte',
      menu: 'GlassMenu.svelte',
      search: 'GlassSearch.svelte',
      input: 'GlassInput.svelte',
      dialog: 'GlassDialog.svelte',
      accordion: 'GlassAccordion.svelte',
      toast: 'GlassToaster.svelte',
      'date-reel': 'GlassDateReel.svelte',
      carousel: 'GlassCarousel.svelte',
      sweep: 'glass-sweep.ts',
    }
    const file = map[page.slug]
    return file ? `https://github.com/crqch/liquid-glass-sv/blob/main/src/lib/glass/${file}` : null
  })

  // ── Copy page ──────────────────────────────────────────────────────────────
  let copied = $state(false)
  let copyTimer: ReturnType<typeof setTimeout> | undefined

  function pageText(doc: DocPage): string {
    const out: string[] = [`# ${doc.title}`, '', doc.description, '']
    for (const block of doc.blocks) {
      switch (block.type) {
        case 'p':
          out.push(strip(block.text), '')
          break
        case 'h':
          out.push(`## ${block.text}`, '')
          break
        case 'list':
          for (const item of block.items) out.push(`- ${strip(item)}`)
          out.push('')
          break
        case 'note':
          out.push(`> ${strip(block.text)}`, '')
          break
        case 'warning':
          out.push('> [!WARNING]', `> ${strip(block.text)}`, '')
          break
        case 'code':
          out.push('```svelte', block.code, '```', '')
          break
        case 'install':
          out.push('```bash', 'bun add @crqch/liquid-glass-svelte', '```', '')
          break
        case 'props':
          out.push('| Prop | Type | Default |', '| --- | --- | --- |')
          for (const row of block.rows) out.push(`| ${row.name} | ${row.type} | ${row.default ?? '—'} |`)
          out.push('')
          break
        case 'when':
          out.push('Use it for:', ...block.use.map((item) => `- ${strip(item)}`), '', 'Not for:', ...block.avoid.map((item) => `- ${strip(item)}`), '')
          break
        case 'demo':
          out.push(`Demo: ${block.id}`, '')
          break
      }
    }
    return out.join('\n')
  }

  const strip = (text: string) => text.replace(/`([^`]+)`/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1')

  async function copyPage() {
    try {
      await navigator.clipboard.writeText(pageText(page))
    } catch {
      return
    }
    copied = true
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => (copied = false), 1400)
  }

  // ── On this page ───────────────────────────────────────────────────────────
  let active = $state<string | null>(null)

  $effect(() => {
    const items = toc
    if (!items.length) return
    const elements = items.map((item) => document.getElementById(item.id)).filter((el): el is HTMLElement => !!el)
    if (!elements.length) return
    active = elements[0].id
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (hit) active = hit.target.id
      },
      { rootMargin: '-88px 0px -60% 0px' },
    )
    for (const el of elements) observer.observe(el)
    return () => observer.disconnect()
  })
</script>

{#snippet blockView(block: Block)}
  {#if block.type === 'p'}
    <p class="doc-p"><Inline text={block.text} /></p>
  {:else if block.type === 'h'}
    <h2 id={anchor(block.text)} class="doc-h2">{block.text}</h2>
  {:else if block.type === 'list'}
    <ul class="doc-list">
      {#each block.items as item}<li><Inline text={item} /></li>{/each}
    </ul>
  {:else if block.type === 'note'}
    <p class="doc-note"><Inline text={block.text} /></p>
  {:else if block.type === 'warning'}
    <p class="doc-warning"><Inline text={block.text} /></p>
  {:else if block.type === 'demo'}
    <figure class="doc-figure">
      {#if block.title}<figcaption>{block.title}</figcaption>{/if}
      <DemoPreview id={block.id} title={block.title} />
    </figure>
  {:else if block.type === 'code'}
    <CodeBlock code={block.code} title={block.title} />
  {:else if block.type === 'install'}
    <h2 id="installation" class="doc-h2">Installation</h2>
    <InstallCommand />
  {:else if block.type === 'props'}
    <PropsTable rows={block.rows} />
  {:else if block.type === 'when'}
    <div class="when-grid">
      <div class="when-col">
        <p class="when-title">Use it for</p>
        <ul>
          {#each block.use as item}<li><Icon name="check" size={14} /><span><Inline text={item} /></span></li>{/each}
        </ul>
      </div>
      <div class="when-col">
        <p class="when-title">Not for</p>
        <ul>
          {#each block.avoid as item}<li class="minus"><Icon name="minus" size={14} /><span><Inline text={item} /></span></li>{/each}
        </ul>
      </div>
    </div>
  {:else if block.type === 'index'}
    <ComponentGrid />
  {/if}
{/snippet}

<main class="docs-main">
  <div class="docs-layout">
    <article class="docs-article">
      <div class="docs-mobile-jump">
        <label>
          <span>Docs page</span>
          <select aria-label="Docs page" onchange={(event) => {
            const value = (event.currentTarget as HTMLSelectElement).value
            if (value) router.navigate(docsPath(value))
            ;(event.currentTarget as HTMLSelectElement).value = ''
          }}>
            <option value="">Choose…</option>
            <optgroup label="Get started">
              {#each START_PAGES as item}
                <option value={item.slug}>{item.title}</option>
              {/each}
            </optgroup>
            <optgroup label="Components">
              {#each COMPONENT_PAGES as item}
                <option value={item.slug}>{item.title}</option>
              {/each}
            </optgroup>
          </select>
        </label>
      </div>

      <header class="docs-head">
        <div class="head-top">
          <p class="head-eyebrow">{page.group === 'start' ? 'Get started' : 'Components'}</p>
          <div class="head-nav">
            {#if prev}
              <a class="icon-btn press" href={docsPath(prev.slug)} aria-label={`Previous: ${prev.title}`} onclick={(event) => handleLink(event, docsPath(prev.slug))}>
                <Icon name="arrow-left" size={15} />
              </a>
            {/if}
            {#if next}
              <a class="icon-btn press" href={docsPath(next.slug)} aria-label={`Next: ${next.title}`} onclick={(event) => handleLink(event, docsPath(next.slug))}>
                <Icon name="arrow-right" size={15} />
              </a>
            {/if}
          </div>
        </div>
        <h1>{page.title}</h1>
        <p class="head-desc">{page.description}</p>
        <div class="head-actions">
          <button type="button" class="action-btn press" onclick={copyPage}>
            <span aria-hidden="true" class="icon-swap">
              <span data-shown={!copied}><Icon name="copy" size={13} /></span>
              <span data-shown={copied}><Icon name="check" size={13} /></span>
            </span>
            Copy page
          </button>
          <span role="status" class="sr-only">{copied ? 'Copied' : ''}</span>
          {#if sourceFile}
            <a class="action-btn press" href={sourceFile} target="_blank" rel="noreferrer">
              <Icon name="github" size={13} />
              Source
              <Icon name="external" size={11} />
            </a>
          {/if}
        </div>
      </header>

      {#if page.hero}
        <DemoPreview id={page.hero} title={page.title} />
      {/if}

      <div class="blocks">
        {#each page.blocks as block}
          {@render blockView(block)}
        {/each}
      </div>

      <nav class="pager" aria-label="Previous and next page">
        {#if prev}
          <a class="pager-link" href={docsPath(prev.slug)} onclick={(event) => handleLink(event, docsPath(prev.slug))}>
            <span class="pager-label"><Icon name="arrow-left" size={13} /> Previous</span>
            <span class="pager-title">{prev.title}</span>
          </a>
        {:else}
          <span></span>
        {/if}
        {#if next}
          <a class="pager-link pager-next" href={docsPath(next.slug)} onclick={(event) => handleLink(event, docsPath(next.slug))}>
            <span class="pager-label">Next <Icon name="arrow-right" size={13} /></span>
            <span class="pager-title">{next.title}</span>
          </a>
        {/if}
      </nav>
    </article>

    <aside class="docs-toc" aria-label="On this page">
      {#if toc.length >= 2}
        <p class="toc-title">On this page</p>
        <ul>
          {#each toc as item}
            <li>
              <a
                href={`#${item.id}`}
                aria-current={active === item.id ? 'location' : undefined}
                class:active={active === item.id}
              >
                {item.label}
              </a>
            </li>
          {/each}
        </ul>
      {/if}
      <a class="back-top" href="#content" onclick={(event) => { event.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
        <Icon name="arrow-up" size={12} />
        Back to top
      </a>
    </aside>
  </div>
</main>

<style>
  .docs-main {
    min-width: 0;
    flex: 1;
  }

  .docs-layout {
    display: flex;
    min-width: 0;
    gap: 3rem;
  }

  .docs-article {
    display: flex;
    width: 100%;
    max-width: 760px;
    min-width: 0;
    margin-inline: auto;
    flex-direction: column;
    gap: 1.25rem;
    padding: 2.5rem 0 4rem;
  }

  @media (min-width: 768px) {
    .docs-article {
      padding-block: 3.5rem;
    }
  }

  .docs-mobile-jump {
    display: block;
    padding-inline: 1rem;
  }

  @media (min-width: 1024px) {
    .docs-mobile-jump {
      display: none;
    }
  }

  .docs-mobile-jump label {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    font-size: var(--text-caption);
    color: var(--muted-foreground);
  }

  .docs-mobile-jump select {
    height: 2.5rem;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--surface);
    padding: 0 0.75rem;
    font: inherit;
    color: var(--foreground);
  }

  .docs-head {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 0 1rem 0.75rem;
    border-bottom: 0;
  }

  @media (min-width: 768px) {
    .docs-head {
      padding-inline: 0;
    }
  }

  .head-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }

  .head-eyebrow {
    margin: 0;
    font-family: var(--font-mono);
    font-size: var(--text-caption);
    color: var(--faint);
  }

  .head-nav {
    display: flex;
    align-items: center;
    gap: 0.375rem;
  }

  .icon-btn {
    display: inline-flex;
    width: 2rem;
    height: 2rem;
    align-items: center;
    justify-content: center;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--background);
    color: var(--muted-foreground);
  }

  .icon-btn:hover {
    border-color: var(--border-strong);
    color: var(--foreground);
  }

  h1 {
    margin: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
    font-family: var(--font-display);
    font-weight: 400;
    font-size: clamp(2rem, 4vw, 2.5rem);
    line-height: 1.05;
    letter-spacing: -0.01em;
    color: var(--foreground);
  }

  .head-desc {
    margin: 0;
    max-width: 60ch;
    font-size: var(--text-lead);
    line-height: 1.6;
    color: var(--muted-foreground);
  }

  .head-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    padding-top: 0.25rem;
  }

  .action-btn {
    display: inline-flex;
    height: 1.75rem;
    align-items: center;
    gap: 0.35rem;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--background);
    padding: 0 0.6rem;
    font-size: var(--text-caption);
    color: var(--muted-foreground);
    cursor: pointer;
  }

  .action-btn:hover {
    border-color: var(--border-strong);
    color: var(--foreground);
  }

  .action-btn :global(svg) {
    display: block;
    flex-shrink: 0;
  }

  .blocks {
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
    padding-inline: 1rem;
  }

  @media (min-width: 768px) {
    .blocks {
      padding-inline: 0;
    }
  }

  .doc-p {
    margin: 0;
    font-size: var(--text-body);
    line-height: 1.7;
    color: var(--muted-foreground);
  }

  .doc-h2 {
    margin: 1.75rem 0 0;
    scroll-margin-top: 6rem;
    font-size: var(--text-title);
    font-weight: 600;
    letter-spacing: -0.02em;
    color: var(--foreground);
  }

  .doc-list {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin: 0;
    padding-left: 1.25rem;
    font-size: var(--text-body);
    line-height: 1.65;
    color: var(--muted-foreground);
  }

  .doc-list::marker,
  .doc-list li::marker {
    color: var(--border-strong);
  }

  .doc-note {
    margin: 0;
    border-left: 2px solid var(--border-strong);
    padding-left: 1rem;
    font-size: var(--text-ui);
    line-height: 1.65;
    color: var(--muted-foreground);
  }

  .doc-warning {
    margin: 0;
    border: 1px solid color-mix(in srgb, #f5a623 35%, transparent);
    border-radius: 12px;
    background: color-mix(in srgb, #f5a623 10%, transparent);
    padding: 0.85rem 1rem;
    font-size: var(--text-ui);
    line-height: 1.65;
    color: #7a4b00;
  }

  :global([data-theme='dark']) .doc-warning {
    border-color: color-mix(in srgb, #f5a623 30%, transparent);
    background: color-mix(in srgb, #f5a623 12%, transparent);
    color: #ffd166;
  }

  .doc-figure {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    margin: 0.5rem 0 0;
  }

  .doc-figure figcaption {
    font-size: var(--text-body-sm);
    font-weight: 500;
    color: var(--foreground);
  }

  .when-grid {
    display: grid;
    gap: 1px;
    overflow: hidden;
    border-radius: 12px;
    border: 1px solid var(--border);
    background: var(--border);
  }

  @media (min-width: 640px) {
    .when-grid {
      grid-template-columns: 1fr 1fr;
    }
  }

  .when-col {
    background: var(--background);
    padding: 1.25rem;
  }

  .when-title {
    margin: 0;
    font-size: var(--text-ui);
    font-weight: 500;
    color: var(--foreground);
  }

  .when-col ul {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
    margin: 0.75rem 0 0;
    padding: 0;
    list-style: none;
  }

  .when-col li {
    display: flex;
    gap: 0.6rem;
    font-size: var(--text-body-sm);
    line-height: 1.55;
    color: var(--muted-foreground);
  }

  .when-col li :global(svg) {
    margin-top: 0.2rem;
    flex-shrink: 0;
    color: var(--kind-new);
  }

  .when-col li.minus :global(svg) {
    color: var(--faint);
  }

  .pager {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
    margin-top: 1.75rem;
    padding-inline: 1rem;
    font-size: var(--text-ui);
  }

  @media (min-width: 768px) {
    .pager {
      padding-inline: 0;
    }
  }

  .pager-link {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    border-radius: 12px;
    border: 1px solid var(--border);
    padding: 1rem;
    transition: background-color 150ms var(--ease-out);
  }

  .pager-link:hover {
    background: var(--muted);
  }

  .pager-next {
    align-items: flex-end;
    text-align: right;
  }

  .pager-label {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    color: var(--muted-foreground);
  }

  .pager-title {
    font-weight: 500;
    color: var(--foreground);
  }

  .docs-toc {
    position: sticky;
    top: 4rem;
    display: none;
    height: fit-content;
    max-height: calc(100dvh - 4rem);
    width: 13rem;
    flex-shrink: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 3.5rem 0;
  }

  @media (min-width: 1280px) {
    .docs-toc {
      display: block;
    }
  }

  .toc-title {
    margin: 0;
    padding-bottom: 0.75rem;
    font-size: var(--text-caption);
    font-weight: 500;
    color: var(--faint);
  }

  .docs-toc ul {
    display: flex;
    flex-direction: column;
    margin: 0;
    padding: 0;
    list-style: none;
    border-left: 1px solid var(--border);
  }

  .docs-toc a {
    display: block;
    margin-left: -1px;
    border-left: 1px solid transparent;
    padding: 0.25rem 0 0.25rem 0.75rem;
    font-size: var(--text-ui);
    color: var(--muted-foreground);
    transition: color 150ms var(--ease-out);
  }

  .docs-toc a:hover,
  .docs-toc a.active {
    color: var(--foreground);
  }

  .docs-toc a.active {
    border-left-color: var(--foreground);
  }

  .back-top {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    margin-top: 1.25rem;
    font-size: var(--text-caption);
    color: var(--faint);
  }

  .back-top:hover {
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
