<script lang="ts">
  import { flushSync } from 'svelte'
  import {
    GlassSlideToConfirm,
    SWEEP,
    pullPage,
    sweepFrom,
    sweepPage,
  } from '../lib/index'
  import { LANDING_TURN } from './landing-turn'

  let {
    components,
    onNavigate,
  }: {
    components: readonly { slug: string; name: string }[]
    onNavigate: (to: string) => void
  } = $props()

  const FEATURED = new Set([
    'button',
    'tabs',
    'slide-to-confirm',
    'card',
    'range-slider',
    'accordion',
  ])
  const featured = $derived(components.filter((comp) => FEATURED.has(comp.slug)))

  let slideHost = $state<HTMLDivElement | null>(null)

  $effect(() => {
    const pill = slideHost?.querySelector('[role="slider"]')
    if (!pill) return
    return pullPage(pill, LANDING_TURN.from)
  })

  $effect(() => {
    const id = window.setTimeout(() => {
      document.documentElement.setAttribute('data-entered', '')
      try {
        sessionStorage.setItem('lg-entered', '1')
      } catch {}
    }, 2800)
    return () => window.clearTimeout(id)
  })

  function openComponents() {
    const pill = slideHost?.querySelector('[role="slider"]')
    if (pill) {
      // The slide's pending state lasts as long as the page takes to lean in; the sweep itself
      // waits no longer than that (a work promise longer than its `gather` only delays the turn).
      const gather = LANDING_TURN.tune.gather ?? SWEEP.gather
      const work = new Promise<void>((resolve) => window.setTimeout(resolve, gather))
      const started = sweepPage({
        ...sweepFrom(pill, LANDING_TURN.from),
        under: null,
        colors: LANDING_TURN.colors,
        tune: LANDING_TURN.tune,
        work,
        change: () => {
          flushSync(() => {
            onNavigate('/docs')
          })
        },
      })
      if (started) return work
    }
    return new Promise<void>((resolve) => {
      window.setTimeout(() => {
        onNavigate('/docs')
        resolve()
      }, 520)
    })
  }

  // Package manager tabs & copy
  type Pm = 'bun' | 'npm' | 'pnpm'
  let pm = $state<Pm>('bun')
  let copiedInstall = $state(false)
  let copiedCode = $state(false)

  const installCmds: Record<Pm, string> = {
    bun: 'bun add @crqch/liquid-glass-svelte',
    npm: 'npm install @crqch/liquid-glass-svelte',
    pnpm: 'pnpm add @crqch/liquid-glass-svelte',
  }

  function copyText(text: string, which: 'install' | 'code') {
    navigator.clipboard?.writeText(text).catch(() => {})
    if (which === 'install') {
      copiedInstall = true
      window.setTimeout(() => (copiedInstall = false), 1600)
    } else {
      copiedCode = true
      window.setTimeout(() => (copiedCode = false), 1600)
    }
  }

  const USAGE_CODE = `<script lang="ts">
  import { GlassButton, GlassTabs } from '@crqch/liquid-glass-svelte'
  let view = $state('week')
<\/script>

<GlassTabs
  aria-label="View"
  bind:value={view}
  options={[
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
  ]}
/>
<GlassButton material="tinted" style="background: #0ea5e9; color: #fff">
  Save
</GlassButton>`

  const facts = [
    {
      fig: 'Fig 0.1',
      stat: 'Svelte 5',
      title: 'for behaviour',
      body: 'Runes, bindable state, keyboard navigation and ARIA are native Svelte 5. No runtime wrappers or React shims.',
    },
    {
      fig: 'Fig 0.2',
      stat: '1',
      title: 'WebGL2 context',
      body: 'One renderer draws every glass surface on the page, and it stops completely when nothing moves.',
    },
    {
      fig: 'Fig 0.3',
      stat: 'CSS',
      title: "when it can't",
      body: 'Without WebGL2, or with reduced motion, every component keeps a plain CSS look. Never a blank box.',
    },
  ]
</script>

<main class="home-main">
  <!-- ── Hero ── -->
  <section class="hero-section">
    <div class="site-column hero-col">
      <div class="hero-inner">
        <p class="enter hero-eyebrow" style="--d: 0.2s; --rise: 12px;">
          Open source · MIT · Copy and paste
        </p>

        <h1 class="hero-h1">
          <span class="enter hero-h1-blur" style="--d: 0.4s;">
            Glass that bends<br class="hero-br" /> the page.
          </span>
        </h1>

        <p class="enter hero-sub" style="--d: 0.6s; --rise: 12px;">
          Svelte components drawn in WebGL2.
        </p>

        <div bind:this={slideHost} class="enter hero-slide-wrap" style="--d: 0.75s; --rise: 12px;">
          <div data-sweep-keep="" class="hero-slide-room">
            <GlassSlideToConfirm
              size="xl"
              fill={false}
              pendingLabel="Opening"
              successLabel="Opening"
              onConfirm={openComponents}
            >
              Slide to explore
            </GlassSlideToConfirm>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- ── The components ── -->
  <section class="frame-section">
    <div class="site-column set-inner">
      <i aria-hidden="true" class="rivet rivet-tl"></i>
      <i aria-hidden="true" class="rivet rivet-tr"></i>

      <div class="set-layout">
        <div class="set-head">
          <h2 class="set-title">The components.</h2>
          <p class="set-desc">
            One job each. Nothing repeats.
          </p>
          <button
            type="button"
            class="set-all press"
            onclick={() => onNavigate('/docs')}
          >
            All {components.length} components
            <span aria-hidden="true" class="comp-arrow">→</span>
          </button>
        </div>

        <ul class="comp-grid">
          {#each featured as comp}
            <li>
              <button
                type="button"
                class="comp-link"
                onclick={() => onNavigate(`/docs/${comp.slug}`)}
              >
                <span>{comp.name}</span>
                <span aria-hidden="true" class="comp-arrow">→</span>
              </button>
            </li>
          {/each}
        </ul>
      </div>
    </div>
  </section>

  <!-- ── Facts ── -->
  <section class="frame-section">
    <div class="site-column facts-inner">
      <i aria-hidden="true" class="rivet rivet-tl"></i>
      <i aria-hidden="true" class="rivet rivet-tr"></i>

      <h2 class="section-h2 facts-h2">Built to stay out of your way</h2>

      <div class="facts-grid">
        {#each facts as item}
          <div class="fact-item">
            <p class="fact-fig">{item.fig}</p>
            <p class="fact-stat">{item.stat}</p>
            <p class="fact-title">{item.title}</p>
            <p class="fact-body">{item.body}</p>
          </div>
        {/each}
      </div>
    </div>
  </section>

  <!-- ── Install ── -->
  <section id="start" class="frame-section install-section">
    <div class="site-column install-frame">
      <i aria-hidden="true" class="rivet rivet-tl"></i>
      <i aria-hidden="true" class="rivet rivet-tr"></i>

      <div class="install-panel">
        <div class="install-head">
          <h2 class="section-h2">Install in one command</h2>
          <p class="install-desc">
            Add the package and import the stylesheet once. Then use every WebGL2 glass control like any Svelte component.
          </p>
        </div>

        <div class="install-grid">
          <div class="install-left">
            <div class="pm-card">
              <div class="pm-bar">
                <div class="pm-tabs" role="tablist" aria-label="Package manager">
                  {#each ['bun', 'npm', 'pnpm'] as tab}
                    <button
                      type="button"
                      role="tab"
                      aria-selected={pm === tab}
                      class="pm-tab press"
                      data-active={pm === tab}
                      onclick={() => (pm = tab as Pm)}
                    >
                      {tab}
                    </button>
                  {/each}
                </div>
                <button
                  type="button"
                  class="copy-btn press"
                  onclick={() => copyText(installCmds[pm], 'install')}
                >
                  {copiedInstall ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre class="pm-cmd"><code>{installCmds[pm]}</code></pre>
            </div>

            <p class="install-note">
              Import <code class="inline-code">@crqch/liquid-glass-svelte/glass.css</code> in your root layout so CSS fallbacks and tokens work everywhere.
            </p>
          </div>

          <div class="code-card">
            <div class="code-bar">
              <span class="code-title">toolbar.svelte</span>
              <button
                type="button"
                class="copy-btn press"
                onclick={() => copyText(USAGE_CODE, 'code')}
              >
                {copiedCode ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre class="code-pre"><code>{USAGE_CODE}</code></pre>
          </div>
        </div>
      </div>
    </div>
  </section>
</main>

<style>
  .home-main {
    margin-top: -4rem;
  }

  .hero-section {
    position: relative;
    overflow: hidden;
  }

  .hero-col {
    background: var(--background);
  }

  .hero-inner {
    position: relative;
    display: flex;
    min-height: max(560px, 100svh);
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 7rem 1rem 5rem;
    text-align: center;
  }

  @media (min-width: 640px) {
    .hero-inner {
      padding: 8rem 1.25rem 6rem;
    }
  }

  .hero-eyebrow {
    margin: 0 0 1.25rem;
    font-family: var(--font-mono);
    font-size: var(--text-caption);
    color: var(--muted-foreground);
  }

  .hero-h1 {
    margin: 0;
    font-family: var(--font-display);
    font-weight: 400;
    font-size: 46px;
    line-height: 1;
    letter-spacing: -0.015em;
    text-wrap: balance;
    color: var(--foreground);
  }

  @media (min-width: 640px) {
    .hero-h1 {
      font-size: clamp(46px, 7.2vw, 104px);
      white-space: nowrap;
    }
    .hero-br {
      display: none;
    }
  }

  .hero-h1-blur {
    display: block;
    margin: -1.5rem;
    padding: 1.5rem;
  }

  .hero-sub {
    margin: 1.5rem 0 0;
    max-width: 40ch;
    font-size: var(--text-lead);
    line-height: 1.6;
    text-wrap: balance;
    color: var(--muted-foreground);
  }

  @media (min-width: 640px) {
    .hero-sub {
      font-size: 19px;
    }
  }

  .hero-slide-wrap {
    margin-top: 3rem;
    display: flex;
    width: 100%;
    justify-content: center;
  }

  .hero-slide-room {
    box-sizing: content-box;
    width: 100%;
    max-width: 24rem;
    margin: -3rem -5rem -7rem;
    padding: 3rem 5rem 7rem;
    border-radius: 80px;
  }

  /* ── Set section ── */
  .set-inner {
    padding: 5.5rem 1.5rem 6rem;
  }

  @media (min-width: 640px) {
    .set-inner {
      padding: 7rem 2.5rem;
    }
  }

  .set-layout {
    display: grid;
    gap: 2.5rem;
    align-items: start;
  }

  @media (min-width: 1024px) {
    .set-layout {
      grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
      gap: clamp(3rem, 5vw, 5rem);
    }
  }

  .set-title {
    margin: 0;
    font-family: var(--font-display);
    font-weight: 400;
    font-size: 32px;
    line-height: 1.06;
    letter-spacing: -0.01em;
    text-wrap: balance;
    color: var(--foreground);
  }

  @media (min-width: 640px) {
    .set-title {
      font-size: clamp(32px, 3vw, 42px);
    }
  }

  .set-desc {
    margin: 0.9rem 0 0;
    max-width: 32ch;
    font-size: var(--text-lead);
    line-height: 1.55;
    text-wrap: pretty;
    color: var(--muted-foreground);
  }

  .set-all {
    margin-top: 1.75rem;
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    border: 1px solid var(--border-strong);
    border-radius: 9999px;
    background: var(--surface);
    padding: 0.5rem 0.95rem;
    font-size: var(--text-body-sm);
    font-weight: 500;
    color: var(--foreground);
    cursor: pointer;
  }

  .set-all:hover {
    background: var(--muted);
  }

  .comp-grid {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 1.5rem;
  }

  @media (min-width: 640px) {
    .comp-grid {
      column-gap: 2.5rem;
    }
  }

  .comp-grid li {
    border-bottom: 1px solid var(--border);
  }

  .comp-link {
    display: flex;
    width: 100%;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    border: none;
    background: none;
    padding: 0.85rem 0;
    text-align: left;
    cursor: pointer;
    font-size: var(--text-body);
    color: var(--muted-foreground);
    transition: color 150ms var(--ease-out);
  }

  .comp-link:hover {
    color: var(--foreground);
  }

  .comp-arrow {
    display: inline-block;
    transition: transform 150ms var(--ease-out);
  }

  .comp-link .comp-arrow {
    opacity: 0;
    transform: translateX(-4px);
  }

  .comp-link:hover .comp-arrow,
  .comp-link:focus-visible .comp-arrow {
    opacity: 1;
    transform: translateX(0);
  }

  .set-all:hover .comp-arrow {
    transform: translateX(3px);
  }

  /* ── Facts ── */
  .facts-inner {
    padding: 7rem 1.5rem;
  }

  @media (min-width: 640px) {
    .facts-inner {
      padding-inline: 2.5rem;
    }
  }

  @media (min-width: 768px) {
    .facts-inner {
      padding-block: 10rem;
    }
  }

  .section-h2 {
    margin: 0;
    font-family: var(--font-display);
    font-weight: 400;
    font-size: 32px;
    line-height: 1.06;
    letter-spacing: -0.01em;
    text-wrap: balance;
    color: var(--foreground);
  }

  @media (min-width: 640px) {
    .section-h2 {
      font-size: 48px;
    }
  }

  .facts-h2 {
    margin-inline: auto;
    max-width: 20ch;
    text-align: center;
  }

  .facts-grid {
    margin-top: 4rem;
    display: grid;
    gap: 3.5rem;
  }

  @media (min-width: 768px) {
    .facts-grid {
      margin-top: 6rem;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 2rem;
    }
  }

  .fact-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }

  .fact-fig {
    margin: 0;
    font-family: var(--font-mono);
    font-size: var(--text-caption);
    color: var(--muted-foreground);
  }

  .fact-stat {
    margin: 1.5rem 0 0;
    font-size: 56px;
    line-height: 1;
    font-weight: 600;
    letter-spacing: -0.05em;
    font-variant-numeric: tabular-nums;
    color: var(--foreground);
  }

  @media (min-width: 640px) {
    .fact-stat {
      font-size: 72px;
    }
  }

  .fact-title {
    margin: 1rem 0 0;
    font-size: var(--text-lead);
    font-weight: 500;
    letter-spacing: -0.01em;
    color: var(--foreground);
  }

  .fact-body {
    margin: 0.75rem 0 0;
    max-width: 32ch;
    font-size: var(--text-body);
    line-height: 1.7;
    text-wrap: pretty;
    color: var(--muted-foreground);
  }

  /* ── Install ── */
  .install-section {
    scroll-margin-top: 3.5rem;
  }

  .install-frame {
    padding: 0.5rem;
  }

  @media (min-width: 640px) {
    .install-frame {
      padding: 0.75rem;
    }
  }

  .install-panel {
    border-radius: 28px;
    background: linear-gradient(to bottom, var(--background), var(--muted) 420px);
    padding: 6rem 1.5rem 3.5rem;
  }

  @media (min-width: 640px) {
    .install-panel {
      padding-inline: 3rem;
    }
  }

  @media (min-width: 768px) {
    .install-panel {
      padding: 8rem 3rem 4rem;
    }
  }

  .install-head {
    margin: 0 auto;
    display: flex;
    max-width: 34rem;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
    text-align: center;
  }

  .install-desc {
    margin: 0;
    max-width: 46ch;
    font-size: var(--text-lead);
    line-height: 1.6;
    text-wrap: pretty;
    color: var(--muted-foreground);
  }

  .install-grid {
    margin: 3.5rem auto 0;
    display: grid;
    max-width: 1040px;
    gap: 1.25rem;
  }

  @media (min-width: 768px) {
    .install-grid {
      grid-template-columns: 5fr 6fr;
      align-items: start;
    }
  }

  .install-left {
    display: flex;
    min-width: 0;
    flex-direction: column;
    gap: 1.25rem;
  }

  .pm-card,
  .code-card {
    border-radius: 16px;
    border: 1px solid var(--border);
    background: var(--code);
    overflow: hidden;
  }

  .pm-bar,
  .code-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.5rem 0.75rem;
    border-bottom: 1px solid var(--border);
    background: var(--surface);
  }

  .pm-tabs {
    display: flex;
    gap: 0.25rem;
  }

  .pm-tab {
    border: none;
    background: transparent;
    padding: 0.25rem 0.65rem;
    border-radius: 8px;
    font-family: var(--font-mono);
    font-size: var(--text-caption);
    color: var(--muted-foreground);
    cursor: pointer;
  }

  .pm-tab[data-active='true'] {
    background: var(--muted);
    color: var(--foreground);
    font-weight: 500;
  }

  .copy-btn {
    border: 1px solid var(--border);
    background: var(--background);
    padding: 0.22rem 0.6rem;
    border-radius: 8px;
    font-size: var(--text-caption);
    color: var(--muted-foreground);
    cursor: pointer;
  }

  .copy-btn:hover {
    color: var(--foreground);
    border-color: var(--border-strong);
  }

  .pm-cmd,
  .code-pre {
    margin: 0;
    padding: 1rem 1.15rem;
    overflow-x: auto;
    font-family: var(--font-mono);
    font-size: var(--text-ui);
    line-height: 1.65;
    color: var(--foreground);
  }

  .code-title {
    font-family: var(--font-mono);
    font-size: var(--text-caption);
    color: var(--muted-foreground);
    padding-left: 0.25rem;
  }

  .install-note {
    margin: 0;
    padding-inline: 0.25rem;
    font-size: var(--text-body-sm);
    line-height: 1.6;
    color: var(--muted-foreground);
  }

  .inline-code {
    border-radius: 5px;
    border: 1px solid var(--border);
    background: var(--surface);
    padding: 0.1rem 0.35rem;
    font-family: var(--font-mono);
    font-size: 0.86em;
    color: var(--foreground);
  }
</style>
