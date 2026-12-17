<script lang="ts">
  import { GlassAccordion, type GlassAccordionItem } from '../../../lib/index'

  const items: GlassAccordionItem[] = [
    { value: 'overview', title: 'Overview', content: 'Every glass surface shares one WebGL2 context, so many components stay light on the page.' },
    { value: 'installation', title: 'Installation', content: 'Add the package to a Svelte 5 project and import components from the package root.' },
    { value: 'theming', title: 'Theming', content: 'Colours, radii and motion are driven by CSS custom properties.' },
    { value: 'accessibility', title: 'Accessibility', content: 'Each item is a real button with aria-expanded and full keyboard support.' },
    { value: 'performance', title: 'Performance', content: 'Surfaces only redraw while something behind them moves.' },
  ]

  let open = $state<string | string[] | null>('overview')
</script>

<div class="demo">
  <GlassAccordion {items} bind:value={open} collapsible />
</div>

<style>
  .demo {
    display: flex;
    width: min(30rem, 100%);
    min-height: 22rem;
    align-items: center;
    justify-content: center;
  }
</style>
