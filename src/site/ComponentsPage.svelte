<script lang="ts">
  import {
    GlassAccordion,
    GlassActionButton,
    GlassBadge,
    GlassButton,
    GlassButtonGroup,
    GlassButtonGroupItem,
    GlassButtonGroupSeparator,
    GlassButtonGroupText,
    GlassCard,
    GlassCarousel,
    GlassCheckbox,
    GlassDateReel,
    GlassDialog,
    GlassDropdownMenu,
    GlassInput,
    GlassMenu,
    GlassPopover,
    GlassRangeSlider,
    GlassSearch,
    GlassSelect,
    GlassSlideToConfirm,
    GlassSwitch,
    GlassTabs,
    glassToast,
    sweepFrom,
    sweepPage,
    type GlassAccordionItem,
    type GlassCarouselSlide,
    type GlassDropdownMenuEntry,
    type GlassMenuItem,
    type GlassSearchItem,
    type GlassSearchLayer,
  } from '../lib/index'
  import { siteTheme } from './theme.svelte'

  let { components }: { components: readonly { slug: string; name: string }[] } = $props()

  const theme = $derived(siteTheme.theme)

  // 1. GlassButton
  let btnSwapIdx = $state(0)
  const btnSwapLabels = ['Sync workspace', 'Indexing optics', 'Ready to ship']
  let btnAsyncStatus = $state('Idle')
  function runAsyncBtn() {
    btnAsyncStatus = 'Running…'
    return new Promise<void>((r) =>
      setTimeout(() => {
        btnAsyncStatus = 'Settled!'
        r()
      }, 1100),
    )
  }

  // 2. GlassActionButton
  let actionFail = $state(false)
  let actionStatus = $state('Ready to deploy')
  function runDeploy() {
    actionStatus = 'Deploying…'
    return new Promise<void>((resolve, reject) =>
      setTimeout(() => {
        if (actionFail) {
          actionStatus = 'Timed out'
          reject(new Error('Network timeout'))
        } else {
          actionStatus = 'Deployed'
          resolve()
        }
      }, 1000),
    )
  }

  // 3. GlassTabs
  let tabPeriod = $state<'day' | 'week' | 'month'>('week')
  let tabAxis = $state<'overview' | 'tokens' | 'events'>('overview')

  // 4. GlassSlideToConfirm
  let slideMsg = $state('Drag a track to confirm')
  function handleSlide(label: string) {
    slideMsg = `${label}: confirming…`
    return new Promise<void>((r) =>
      setTimeout(() => {
        slideMsg = `${label}: confirmed`
        r()
      }, 900),
    )
  }
  function handleSlideFail() {
    slideMsg = 'Transfer: verifying…'
    return new Promise<void>((_, reject) =>
      setTimeout(() => {
        slideMsg = 'Transfer: rejected (sprang back)'
        reject(new Error('Rejected'))
      }, 800),
    )
  }

  // 5. GlassButtonGroup
  let groupTool = $state('Select')
  let groupReveal = $state(false)

  // 6. GlassSweep
  let sweepBtnHost = $state<HTMLDivElement | null>(null)
  let sweepPaletteIdx = $state(0)
  const sweepPalettes = [
    ['#38bdf8', '#818cf8', '#f472b6'],
    ['#34d399', '#10b981', '#06b6d4'],
    ['#fb923c', '#f43f5e', '#a855f7'],
  ]
  function triggerStandaloneSweep() {
    const el = sweepBtnHost?.querySelector('button')
    if (!el) return
    const colors = sweepPalettes[sweepPaletteIdx % sweepPalettes.length]
    sweepPage({
      ...sweepFrom(el, 'center'),
      colors,
      work: new Promise<void>((r) => setTimeout(r, 250)),
      change: () => {
        sweepPaletteIdx = (sweepPaletteIdx + 1) % sweepPalettes.length
      },
    })
  }

  // 7. GlassDialog
  let dialogOpen = $state(false)
  let alertOpen = $state(false)
  let inlineOpen = $state(false)

  // 8. GlassToaster
  let toastCount = $state(0)
  function triggerPromiseToast() {
    glassToast.promise(
      new Promise<{ file: string }>((resolve) =>
        setTimeout(() => resolve({ file: 'optics-shader.glsl' }), 1400),
      ),
      {
        loading: 'Compiling WebGL2 shaders…',
        success: (d) => `Compiled ${d.file}`,
        error: 'Shader compilation failed',
      },
    )
  }

  // 9. GlassPopover
  let popOpen = $state(false)

  // 10. GlassSelect
  let selectedLens = $state<string | null>('clear')
  const selectOptions = [
    { value: 'clear', label: 'Clear refraction' },
    { value: 'tinted', label: 'Tinted frost' },
    { value: 'chromatic', label: 'Chromatic dispersion' },
    { value: 'locked', label: 'Legacy fallback (disabled)', disabled: true },
  ]

  // 11. GlassMenu
  let menuLog = $state('Pick an action')
  const menuItems: GlassMenuItem[] = [
    { id: 'dup', label: 'Duplicate layer', shortcut: '⌘D', onSelect: () => (menuLog = 'Duplicated') },
    { id: 'copy', label: 'Copy optics', shortcut: '⌘C', onSelect: () => (menuLog = 'Copied optics') },
    { separator: true },
    { id: 'del', label: 'Delete', destructive: true, onSelect: () => (menuLog = 'Deleted') },
  ]

  // 12. GlassDropdownMenu
  let dropdownLog = $state('No command run')
  const dropdownEntries: GlassDropdownMenuEntry[] = [
    { type: 'label', label: 'Workspace' },
    { id: 'new', label: 'New surface', shortcut: '⌘N', onSelect: () => (dropdownLog = 'New surface') },
    { id: 'export', label: 'Export tokens', shortcut: '⌘E', onSelect: () => (dropdownLog = 'Exported tokens') },
    { type: 'separator' },
    {
      type: 'group',
      label: 'Renderer',
      items: [
        { id: 'reset', label: 'Reset springs', onSelect: () => (dropdownLog = 'Springs reset') },
        { id: 'purge', label: 'Clear cache', destructive: true, onSelect: () => (dropdownLog = 'Cache cleared') },
      ],
    },
  ]

  // 13. GlassInput
  let inputVal = $state('Refracting field')
  let inputErrVal = $state('bad@')
  const inputHasError = $derived(inputErrVal.length > 0 && !inputErrVal.includes('.'))

  // 14. GlassSearch
  let searchQuery = $state('')
  let searchPicked = $state('Type to search…')
  const searchFlat: GlassSearchItem[] = [
    { value: 'button', label: 'GlassButton', description: 'Refracting push button' },
    { value: 'tabs', label: 'GlassTabs', description: 'Sliding liquid lens tabs' },
    { value: 'dialog', label: 'GlassDialog', description: 'Elevated modal glass pane' },
    { value: 'toast', label: 'GlassToaster', description: 'Page-gathering toast stack' },
    { value: 'reel', label: 'GlassDateReel', description: 'Date and time wheels in one band' },
  ]
  const searchLayers: GlassSearchLayer[] = [
    {
      value: 'components',
      label: 'Components',
      items: searchFlat,
    },
    {
      value: 'tokens',
      label: 'Optics',
      items: [
        { value: 'refraction', label: 'refraction', description: 'Index of refraction' },
        { value: 'dispersion', label: 'dispersion', description: 'Chromatic RGB split' },
        { value: 'tint', label: 'tint', description: 'Surface tint opacity (0–1)' },
      ],
    },
  ]

  // 15. GlassAccordion
  let accBasic = $state<string | string[] | null>('one')
  let accTiles = $state<string | string[] | null>(['t1'])
  const accItems: GlassAccordionItem[] = [
    { value: 'one', title: 'Single WebGL2 context', badge: 'Core', content: 'One shared canvas renders every glass surface in view and sleeps when idle.' },
    { value: 'two', title: 'Spring physics', content: 'Interactive lenses deform under pointer velocity and settle with underdamped springs.' },
    { value: 'three', title: 'CSS fallback', content: 'When WebGL2 is unavailable or reduced motion is preferred, components degrade cleanly.' },
  ]
  const accTileItems: GlassAccordionItem[] = [
    { value: 't1', title: 'Parting tiles', content: 'Tiles separate with a spring gap as you open them.' },
    { value: 't2', title: 'Multi-open mode', content: 'Bind an array to keep several tiles open at once.' },
  ]

  // 16. GlassCarousel
  let carouselIdx = $state(0)
  const slides: GlassCarouselSlide[] = [
    { id: 's1', title: 'Refraction', caption: 'Real-time backdrop sampling' },
    { id: 's2', title: 'Dispersion', caption: 'Subtle RGB edge prism' },
    { id: 's3', title: 'Cohesion', caption: 'Droplets merge & pinch off' },
    { id: 's4', title: 'Springs', caption: 'Interruptible gesture physics' },
  ]

  // 17. GlassDateReel
  let reelDate = $state<string | null>('2026-06-15T09:00')
  const reelLabel = $derived(
    reelDate
      ? new Date(reelDate).toLocaleString(undefined, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        })
      : 'empty',
  )

  // 18-20. Controls
  let cbOne = $state(true)
  let cbTwo = $state(false)
  let swOne = $state(true)
  let swTwo = $state(false)
  let sliderVal = $state(62)
  let sliderFrost = $state(35)

  // 21. Live Optics Lab
  let labTint = $state(0.28)
  let labBlur = $state(4)
  let labRefraction = $state(1.4)
  let labDispersion = $state(0.45)
  let labSaturation = $state(1.5)
</script>

<main class="gallery-main">
  <section class="site-column gallery-hero">
    <p class="gallery-eyebrow">Components Gallery · 22 components</p>
    <h1 class="gallery-h1">Every glass primitive, live.</h1>
    <p class="gallery-sub">
      Each tile sits on the shared <code class="inline-code">--stage</code> backdrop so WebGL2 refraction, dispersion, and spring physics read clearly in both light and dark modes.
    </p>

    <nav aria-label="Jump to component" class="jump-pills">
      {#each components as comp}
        <a href="#comp-{comp.slug}" class="jump-pill press">{comp.name}</a>
      {/each}
      <a href="#comp-optics-lab" class="jump-pill jump-pill-accent press">Optics Lab</a>
    </nav>
  </section>

  <section class="frame-section">
    <div class="site-column gallery-grid">
      <i aria-hidden="true" class="rivet rivet-tl"></i>
      <i aria-hidden="true" class="rivet rivet-tr"></i>

      <!-- 1. GlassButton -->
      <article id="comp-button" class="tile">
        <header class="tile-head">
          <h2>GlassButton</h2>
          <span class="tile-tag">sm · md · lg · xl</span>
        </header>
        <div class="stage">
          <div class="row-wrap">
            <GlassButton size="sm">Small</GlassButton>
            <GlassButton size="md">Medium</GlassButton>
            <GlassButton size="lg" material="tinted" style="background:#3291ff;color:#fff">Tinted</GlassButton>
          </div>
          <div class="row-wrap">
            <GlassButton onclick={() => (btnSwapIdx = (btnSwapIdx + 1) % btnSwapLabels.length)}>
              {btnSwapLabels[btnSwapIdx]}
            </GlassButton>
            <GlassButton onclick={runAsyncBtn}>{btnAsyncStatus}</GlassButton>
          </div>
        </div>
      </article>

      <!-- 2. GlassActionButton -->
      <article id="comp-action-button" class="tile">
        <header class="tile-head">
          <h2>GlassActionButton</h2>
          <span class="tile-tag">{actionStatus}</span>
        </header>
        <div class="stage">
          <div class="row-wrap">
            <GlassActionButton
              pendingLabel="Deploying…"
              successLabel="Deployed"
              onAction={runDeploy}
            >
              Deploy build
            </GlassActionButton>
            <GlassActionButton
              material="tinted"
              style="background:#10b981;color:#fff"
              sweep={{ from: 'center', colors: ['#34d399', '#06b6d4', '#38bdf8'] }}
              onAction={() => new Promise((r) => setTimeout(r, 700))}
            >
              With sweep
            </GlassActionButton>
          </div>
          <label class="mini-check">
            <input type="checkbox" bind:checked={actionFail} />
            <span>Simulate error</span>
          </label>
        </div>
      </article>

      <!-- 3. GlassTabs & GlassLens -->
      <article id="comp-tabs" class="tile">
        <header class="tile-head">
          <h2>GlassTabs &amp; GlassLens</h2>
          <span class="tile-tag">{tabPeriod}</span>
        </header>
        <div class="stage">
          <GlassTabs
            aria-label="Timeframe"
            bind:value={tabPeriod}
            options={[
              { value: 'day', label: 'Day' },
              { value: 'week', label: 'Week' },
              { value: 'month', label: 'Month' },
            ]}
          />
          <GlassTabs
            aria-label="Section"
            size="sm"
            material="tinted"
            bind:value={tabAxis}
            options={[
              { value: 'overview', label: 'Overview' },
              { value: 'tokens', label: 'Tokens' },
              { value: 'events', label: 'Events' },
            ]}
          />
        </div>
      </article>

      <!-- 4. GlassBadge -->
      <article id="comp-badge" class="tile">
        <header class="tile-head">
          <h2>GlassBadge</h2>
          <span class="tile-tag">clear · tinted</span>
        </header>
        <div class="stage">
          <div class="row-wrap">
            <GlassBadge tint={0.5}>v0.1.0</GlassBadge>
            <GlassBadge style="background:#3291ff;color:#fff">WebGL2</GlassBadge>
            <GlassBadge style="background:#10b981;color:#fff">Ready</GlassBadge>
            <GlassBadge style="background:#8b5cf6;color:#fff;width:6.5rem">Svelte 5</GlassBadge>
          </div>
        </div>
      </article>

      <!-- 5. GlassSlideToConfirm -->
      <article id="comp-slide-to-confirm" class="tile">
        <header class="tile-head">
          <h2>GlassSlideToConfirm</h2>
          <span class="tile-tag">{slideMsg}</span>
        </header>
        <div class="stage">
          <div class="col-stack">
            <GlassSlideToConfirm
              size="md"
              resetAfter={1200}
              onConfirm={() => handleSlide('Confirm')}
            >
              Slide to confirm
            </GlassSlideToConfirm>
            <GlassSlideToConfirm
              size="sm"
              mirror
              resetAfter={900}
              onConfirm={handleSlideFail}
            >
              Mirrored (fails)
            </GlassSlideToConfirm>
          </div>
        </div>
      </article>

      <!-- 6. GlassCard -->
      <article id="comp-card" class="tile">
        <header class="tile-head">
          <h2>GlassCard</h2>
          <span class="tile-tag">surface</span>
        </header>
        <div class="stage stage-chromatic">
          <GlassCard class="demo-glass-card">
            <div class="card-body">
              <p class="card-title">Refracting Surface</p>
              <p class="card-text">
                Draws behind its children using the single WebGL2 renderer and bends the chromatic stage underneath.
              </p>
            </div>
          </GlassCard>
        </div>
      </article>

      <!-- 7. GlassButtonGroup -->
      <article id="comp-button-group" class="tile tile-wide">
        <header class="tile-head">
          <h2>GlassButtonGroup</h2>
          <span class="tile-tag">active: {groupTool}</span>
        </header>
        <div class="stage">
          <div class="row-wrap">
            <GlassButtonGroup reveal={groupReveal}>
              <GlassButtonGroupItem active={groupTool === 'Select'} onclick={() => (groupTool = 'Select')}>
                Select
              </GlassButtonGroupItem>
              <GlassButtonGroupItem active={groupTool === 'Pan'} onclick={() => (groupTool = 'Pan')}>
                Pan
              </GlassButtonGroupItem>
              <GlassButtonGroupSeparator />
              <GlassButtonGroupText>100%</GlassButtonGroupText>
              <GlassButtonGroupSeparator />
              <GlassButtonGroupItem onclick={() => (groupReveal = !groupReveal)}>
                {groupReveal ? 'Hide' : 'Reveal'}
              </GlassButtonGroupItem>
            </GlassButtonGroup>

            <GlassButtonGroup orientation="vertical" size="sm">
              <GlassButtonGroupItem onclick={() => (groupTool = 'Zoom In')}>+</GlassButtonGroupItem>
              <GlassButtonGroupSeparator />
              <GlassButtonGroupItem onclick={() => (groupTool = 'Zoom Out')}>−</GlassButtonGroupItem>
            </GlassButtonGroup>
          </div>
        </div>
      </article>

      <!-- 8. GlassSweep -->
      <article id="comp-sweep" class="tile">
        <header class="tile-head">
          <h2>GlassSweep</h2>
          <span class="tile-tag">sweepPage · sweepFrom</span>
        </header>
        <div class="stage">
          <div bind:this={sweepBtnHost}>
            <GlassButton size="lg" material="tinted" style="background:#8b5cf6;color:#fff" onclick={triggerStandaloneSweep}>
              Sweep page
            </GlassButton>
          </div>
        </div>
      </article>

      <!-- 9. GlassDialog -->
      <article id="comp-dialog" class="tile">
        <header class="tile-head">
          <h2>GlassDialog</h2>
          <span class="tile-tag">dialog · alertdialog · inline</span>
        </header>
        <div class="stage stage-relative">
          <div class="row-wrap">
            <GlassButton onclick={() => (dialogOpen = true)}>Open Dialog</GlassButton>
            <GlassButton material="tinted" style="background:#ef4444;color:#fff" onclick={() => (alertOpen = true)}>
              Alert
            </GlassButton>
            <GlassButton size="sm" onclick={() => (inlineOpen = !inlineOpen)}>
              {inlineOpen ? 'Close Inline' : 'Inline'}
            </GlassButton>
          </div>

          <GlassDialog
            bind:open={dialogOpen}
            title="Glass Dialog"
            description="Rises over the dimmed page with frosted clear glass."
          >
            {#snippet footer({ close })}
              <GlassButton onclick={close}>Cancel</GlassButton>
              <GlassButton material="tinted" style="background:#3291ff;color:#fff" onclick={close}>Confirm</GlassButton>
            {/snippet}
          </GlassDialog>

          <GlassDialog
            bind:open={alertOpen}
            role="alertdialog"
            stackFooter
            title="Discard changes?"
            description="Backdrop clicks do not dismiss an alertdialog."
          >
            {#snippet footer({ close })}
              <GlassButton material="tinted" style="background:#ef4444;color:#fff" onclick={close}>Discard</GlassButton>
              <GlassButton onclick={close}>Keep editing</GlassButton>
            {/snippet}
          </GlassDialog>

          <GlassDialog
            bind:open={inlineOpen}
            inline
            title="Inline Dialog"
            description="Scoped inside this tile."
          >
            {#snippet footer({ close })}
              <GlassButton size="sm" onclick={close}>Done</GlassButton>
            {/snippet}
          </GlassDialog>
        </div>
      </article>

      <!-- 10. GlassToaster -->
      <article id="comp-toaster" class="tile">
        <header class="tile-head">
          <h2>GlassToaster</h2>
          <span class="tile-tag">glassToast</span>
        </header>
        <div class="stage">
          <div class="row-wrap">
            <GlassButton
              size="sm"
              onclick={() => {
                toastCount += 1
                glassToast(`Notification #${toastCount}`, { description: 'Refracted over the page.' })
              }}
            >
              Default
            </GlassButton>
            <GlassButton
              size="sm"
              material="tinted"
              style="background:#10b981;color:#fff"
              onclick={() => glassToast.success('Saved changes', { description: 'Tokens synced.' })}
            >
              Success
            </GlassButton>
            <GlassButton
              size="sm"
              material="tinted"
              style="background:#ef4444;color:#fff"
              onclick={() => glassToast.error('Upload failed', { description: 'Check connection.' })}
            >
              Error
            </GlassButton>
            <GlassButton size="sm" onclick={triggerPromiseToast}>Promise</GlassButton>
          </div>
        </div>
      </article>

      <!-- 11. GlassPopover -->
      <article id="comp-popover" class="tile">
        <header class="tile-head">
          <h2>GlassPopover</h2>
          <span class="tile-tag">morph · stretch · grow</span>
        </header>
        <div class="stage">
          <div class="row-wrap">
            <GlassPopover
              bind:open={popOpen}
              opening="morph"
              title="Layer Optics"
              description="Unfolds directly from its trigger."
              triggerLabel="Morph Popover"
            >
              {#snippet children({ close })}
                <div style="margin-top: 0.75rem; display: flex; justify-content: flex-end;">
                  <GlassButton size="sm" onclick={close}>Close</GlassButton>
                </div>
              {/snippet}
            </GlassPopover>

            <GlassPopover
              opening="stretch"
              title="Stretch"
              description="Pulls a liquid neck from the anchor."
              triggerLabel="Stretch"
            />
          </div>
        </div>
      </article>

      <!-- 12. GlassSelect -->
      <article id="comp-select" class="tile">
        <header class="tile-head">
          <h2>GlassSelect</h2>
          <span class="tile-tag">{selectedLens ?? 'none'}</span>
        </header>
        <div class="stage">
          <GlassSelect
            aria-label="Material mode"
            options={selectOptions}
            bind:value={selectedLens}
            placeholder="Choose material…"
          />
        </div>
      </article>

      <!-- 13. GlassMenu -->
      <article id="comp-menu" class="tile">
        <header class="tile-head">
          <h2>GlassMenu</h2>
          <span class="tile-tag">{menuLog}</span>
        </header>
        <div class="stage">
          <div class="row-wrap">
            <GlassMenu triggerLabel="Actions" items={menuItems} />
            <GlassMenu standalone items={menuItems.slice(0, 2)} />
          </div>
        </div>
      </article>

      <!-- 14. GlassDropdownMenu -->
      <article id="comp-dropdown-menu" class="tile">
        <header class="tile-head">
          <h2>GlassDropdownMenu</h2>
          <span class="tile-tag">{dropdownLog}</span>
        </header>
        <div class="stage">
          <GlassDropdownMenu
            triggerLabel="Command Menu"
            opening="stretch"
            items={dropdownEntries}
          />
        </div>
      </article>

      <!-- 15. GlassInput -->
      <article id="comp-input" class="tile">
        <header class="tile-head">
          <h2>GlassInput</h2>
          <span class="tile-tag">clearable · shake</span>
        </header>
        <div class="stage">
          <div class="col-stack">
            <GlassInput bind:value={inputVal} placeholder="Enter label…" size="md" />
            <GlassInput
              bind:value={inputErrVal}
              size="sm"
              placeholder="Email with dot…"
              error={inputHasError ? 'Include a domain dot' : false}
            />
          </div>
        </div>
      </article>

      <!-- 16. GlassSearch -->
      <article id="comp-search" class="tile">
        <header class="tile-head">
          <h2>GlassSearch</h2>
          <span class="tile-tag">{searchPicked}</span>
        </header>
        <div class="stage">
          <div class="col-stack">
            <GlassSearch
              bind:value={searchQuery}
              layers={searchLayers}
              placeholder="Search components & tokens…"
              onSelect={(item) => (searchPicked = item.label)}
            />
          </div>
        </div>
      </article>

      <!-- 17. GlassAccordion -->
      <article id="comp-accordion" class="tile tile-wide">
        <header class="tile-head">
          <h2>GlassAccordion</h2>
          <span class="tile-tag">basic · tiles</span>
        </header>
        <div class="stage">
          <div class="two-col">
            <GlassAccordion items={accItems} bind:value={accBasic} collapsible />
            <GlassAccordion items={accTileItems} bind:value={accTiles} variant="tiles" multiple bounce />
          </div>
        </div>
      </article>

      <!-- 18. GlassCarousel -->
      <article id="comp-carousel" class="tile tile-wide">
        <header class="tile-head">
          <h2>GlassCarousel</h2>
          <span class="tile-tag">slide {carouselIdx + 1} / {slides.length}</span>
        </header>
        <div class="stage">
          <div style="width: 100%; max-width: 560px;">
            <GlassCarousel bind:index={carouselIdx} {slides} loop fade bend>
              {#snippet slide(item)}
                <div class="carousel-slide">
                  <p class="carousel-title">{item.title}</p>
                  <p class="carousel-cap">{item.caption}</p>
                </div>
              {/snippet}
            </GlassCarousel>
          </div>
        </div>
      </article>

      <!-- 19. GlassDateReel -->
      <article id="comp-date-reel" class="tile">
        <header class="tile-head">
          <h2>GlassDateReel</h2>
          <span class="tile-tag">{reelLabel}</span>
        </header>
        <div class="stage">
          <GlassDateReel bind:value={reelDate} aria-label="Send at" minuteStep={5} />
        </div>
      </article>

      <!-- 20. GlassCheckbox -->
      <article id="comp-checkbox" class="tile">
        <header class="tile-head">
          <h2>GlassCheckbox</h2>
          <span class="tile-tag">rounded · circle</span>
        </header>
        <div class="stage">
          <div class="col-stack">
            <GlassCheckbox bind:checked={cbOne} {theme} label="Enable WebGL2 refraction" shape="rounded" size="md" />
            <GlassCheckbox bind:checked={cbTwo} {theme} label="High dispersion" shape="circle" size="lg" color="#10b981" />
          </div>
        </div>
      </article>

      <!-- 21. GlassSwitch -->
      <article id="comp-switch" class="tile">
        <header class="tile-head">
          <h2>GlassSwitch</h2>
          <span class="tile-tag">spring flick</span>
        </header>
        <div class="stage">
          <div class="col-stack">
            <GlassSwitch bind:checked={swOne} {theme} label="Adaptive optics" size="md" />
            <GlassSwitch bind:checked={swTwo} {theme} label="Reduce motion" size="lg" labelSide="left" color="#8b5cf6" />
          </div>
        </div>
      </article>

      <!-- 22. GlassRangeSlider -->
      <article id="comp-range-slider" class="tile tile-wide">
        <header class="tile-head">
          <h2>GlassRangeSlider</h2>
          <span class="tile-tag">val: {sliderVal} · frost: {sliderFrost}%</span>
        </header>
        <div class="stage">
          <div class="two-col">
            <GlassRangeSlider
              bind:value={sliderVal}
              {theme}
              label="Volume"
              size="lg"
              startIcon="minus"
              endIcon="plus"
              showValue
            />
            <GlassRangeSlider
              bind:value={sliderFrost}
              {theme}
              label="Clear rest frost"
              size="md"
              restFrost={0.2}
              color="#8b5cf6"
              showValue
            />
          </div>
        </div>
      </article>

      <!-- 23. Live Optics Lab -->
      <article id="comp-optics-lab" class="tile tile-wide">
        <header class="tile-head">
          <h2>Live Optics Lab</h2>
          <span class="tile-tag">tint {labTint.toFixed(2)} · blur {labBlur}px · ior {labRefraction.toFixed(2)}</span>
        </header>
        <div class="stage stage-chromatic">
          <div class="lab-layout">
            <GlassCard
              tint={labTint}
              blur={labBlur}
              optics={{ refraction: labRefraction, dispersion: labDispersion, saturation: labSaturation }}
              class="lab-card"
            >
              <div class="card-body">
                <p class="card-title">Tuned Lens</p>
                <p class="card-text">Adjust the sliders to inspect real-time WebGL2 refraction and dispersion.</p>
                <div style="margin-top: 0.75rem;">
                  <GlassButton size="sm" material="tinted" style="background:#3291ff;color:#fff">Sample Action</GlassButton>
                </div>
              </div>
            </GlassCard>

            <div class="lab-controls">
              <label class="lab-row">
                <span>Tint ({labTint.toFixed(2)})</span>
                <input type="range" min="0" max="0.9" step="0.02" bind:value={labTint} />
              </label>
              <label class="lab-row">
                <span>Blur ({labBlur}px)</span>
                <input type="range" min="0" max="20" step="0.5" bind:value={labBlur} />
              </label>
              <label class="lab-row">
                <span>Refraction ({labRefraction.toFixed(2)})</span>
                <input type="range" min="1" max="2.4" step="0.05" bind:value={labRefraction} />
              </label>
              <label class="lab-row">
                <span>Dispersion ({labDispersion.toFixed(2)})</span>
                <input type="range" min="0" max="1" step="0.05" bind:value={labDispersion} />
              </label>
              <label class="lab-row">
                <span>Saturation ({labSaturation.toFixed(2)})</span>
                <input type="range" min="0.8" max="2.5" step="0.05" bind:value={labSaturation} />
              </label>
            </div>
          </div>
        </div>
      </article>
    </div>
  </section>
</main>

<style>
  .gallery-main {
    min-height: 100vh;
  }

  .gallery-hero {
    padding: 3.5rem 1.5rem 2.5rem;
  }

  @media (min-width: 640px) {
    .gallery-hero {
      padding: 4.5rem 2.5rem 3rem;
    }
  }

  .gallery-eyebrow {
    margin: 0;
    font-family: var(--font-mono);
    font-size: var(--text-caption);
    color: var(--muted-foreground);
  }

  .gallery-h1 {
    margin: 0.75rem 0 0;
    font-family: var(--font-display);
    font-weight: 400;
    font-size: clamp(34px, 5vw, 56px);
    line-height: 1.05;
    letter-spacing: -0.015em;
    color: var(--foreground);
  }

  .gallery-sub {
    margin: 1rem 0 0;
    max-width: 56ch;
    font-size: var(--text-lead);
    line-height: 1.6;
    color: var(--muted-foreground);
  }

  .inline-code {
    border-radius: 5px;
    border: 1px solid var(--border);
    background: var(--muted);
    padding: 0.1rem 0.35rem;
    font-family: var(--font-mono);
    font-size: 0.86em;
    color: var(--foreground);
  }

  .jump-pills {
    margin-top: 1.75rem;
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }

  .jump-pill {
    display: inline-flex;
    align-items: center;
    padding: 0.25rem 0.65rem;
    border-radius: 9999px;
    border: 1px solid var(--border);
    background: var(--surface);
    font-size: var(--text-caption);
    color: var(--muted-foreground);
  }

  .jump-pill:hover {
    color: var(--foreground);
    border-color: var(--border-strong);
  }

  .jump-pill-accent {
    color: var(--brand);
    border-color: color-mix(in srgb, var(--brand) 35%, transparent);
  }

  .gallery-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 1.25rem;
    padding: 2rem 1.5rem 4rem;
  }

  @media (min-width: 768px) {
    .gallery-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      padding: 2.5rem 2.5rem 5rem;
    }
  }

  .tile {
    display: flex;
    flex-direction: column;
    border-radius: 20px;
    border: 1px solid var(--border);
    background: var(--surface);
    overflow: hidden;
    scroll-margin-top: 5rem;
  }

  @media (min-width: 768px) {
    .tile-wide {
      grid-column: span 2;
    }
  }

  .tile-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.85rem 1.15rem;
    border-bottom: 1px solid var(--border);
  }

  .tile-head h2 {
    margin: 0;
    font-size: var(--text-body-sm);
    font-weight: 600;
    color: var(--foreground);
  }

  .tile-tag {
    font-family: var(--font-mono);
    font-size: var(--text-micro);
    color: var(--muted-foreground);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .stage {
    position: relative;
    flex: 1;
    min-height: 170px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    padding: 1.5rem;
    background: var(--stage);
  }

  .stage-relative {
    overflow: hidden;
    min-height: 210px;
  }

  .stage-chromatic {
    background:
      radial-gradient(circle at 18% 24%, rgba(50, 145, 255, 0.28), transparent 48%),
      radial-gradient(circle at 82% 72%, rgba(244, 63, 94, 0.22), transparent 48%),
      radial-gradient(circle at 55% 20%, rgba(16, 185, 129, 0.22), transparent 45%),
      var(--stage);
  }

  .row-wrap {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
  }

  .col-stack {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 0.75rem;
    width: 100%;
    max-width: 340px;
  }

  .two-col {
    display: grid;
    grid-template-columns: 1fr;
    gap: 1rem;
    width: 100%;
  }

  @media (min-width: 768px) {
    .two-col {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      align-items: start;
    }
  }

  .mini-check {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    font-size: var(--text-caption);
    color: var(--muted-foreground);
    cursor: pointer;
  }

  :global(.demo-glass-card) {
    max-width: 320px;
  }

  .card-body {
    padding: 1.1rem 1.25rem;
  }

  .card-title {
    margin: 0;
    font-size: var(--text-body);
    font-weight: 600;
    color: var(--foreground);
  }

  .card-text {
    margin: 0.4rem 0 0;
    font-size: var(--text-body-sm);
    line-height: 1.55;
    color: var(--muted-foreground);
  }

  .carousel-slide {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 140px;
    padding: 1.5rem;
    border-radius: 16px;
    border: 1px solid var(--border);
    background: var(--surface);
    text-align: center;
  }

  .carousel-title {
    margin: 0;
    font-family: var(--font-display);
    font-size: 1.5rem;
    color: var(--foreground);
  }

  .carousel-cap {
    margin: 0.35rem 0 0;
    font-size: var(--text-body-sm);
    color: var(--muted-foreground);
  }

  .lab-layout {
    display: grid;
    grid-template-columns: 1fr;
    gap: 1.5rem;
    width: 100%;
    max-width: 780px;
    align-items: center;
  }

  @media (min-width: 768px) {
    .lab-layout {
      grid-template-columns: 1fr 1fr;
    }
  }

  :global(.lab-card) {
    width: 100%;
  }

  .lab-controls {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    padding: 1rem 1.15rem;
    border-radius: 14px;
    border: 1px solid var(--border);
    background: var(--surface);
  }

  .lab-row {
    display: grid;
    grid-template-columns: 9.5rem 1fr;
    align-items: center;
    gap: 0.75rem;
    font-family: var(--font-mono);
    font-size: var(--text-caption);
    color: var(--muted-foreground);
  }

  .lab-row input[type='range'] {
    width: 100%;
    accent-color: var(--brand);
  }
</style>
