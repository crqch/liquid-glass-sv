<script lang="ts">
  import { GlassCarousel } from '../../../lib/index'

  type Slide = { id: string; title: string; caption: string; wall: string; table: string; fruit: string }

  const slides: Slide[] = [
    { id: 'one', title: 'Refraction', caption: 'Real-time backdrop sampling', wall: '#f6eddc', table: '#eadcc2', fruit: '#e0383e' },
    { id: 'two', title: 'Dispersion', caption: 'A subtle RGB edge prism', wall: '#b5302f', table: '#9e2828', fruit: '#ff8d28' },
    { id: 'three', title: 'Cohesion', caption: 'Droplets merge and pinch off', wall: '#cfe5ee', table: '#b9d5e1', fruit: '#30d158' },
    { id: 'four', title: 'Springs', caption: 'Interruptible gesture physics', wall: '#26262a', table: '#1b1b1d', fruit: '#bf5af2' },
    { id: 'five', title: 'Light', caption: 'A rim that catches the page', wall: '#f4d58d', table: '#e8c26e', fruit: '#0a84ff' },
  ]

  let index = $state(0)
</script>

<div class="demo">
  <GlassCarousel aria-label="Optics" {slides} bind:index loop>
    {#snippet slide(item)}
      <article class="slide">
        <div class="picture" style="background: {item.wall}">
          <span class="table" style="background: {item.table}"></span>
          <span class="disc" style="background: {item.fruit}"></span>
          <span class="glint"></span>
        </div>
        <div class="copy">
          <p class="title">{item.title}</p>
          <p class="caption">{item.caption}</p>
        </div>
      </article>
    {/snippet}
  </GlassCarousel>
</div>

<style>
  .demo {
    display: flex;
    width: 100%;
    max-width: 34rem;
    align-items: center;
    justify-content: center;
  }

  .slide {
    display: grid;
    gap: 0.75rem;
  }

  .picture {
    position: relative;
    aspect-ratio: 1;
    overflow: hidden;
    border-radius: 20px;
  }

  .table {
    position: absolute;
    inset-inline: 0;
    bottom: 0;
    height: 32%;
  }

  .disc {
    position: absolute;
    bottom: 22%;
    left: 18%;
    width: 64%;
    aspect-ratio: 1;
    border-radius: 9999px;
    box-shadow: inset 0 0 40px rgba(0, 0, 0, 0.18);
  }

  .glint {
    position: absolute;
    top: 8%;
    right: 12%;
    width: 18%;
    aspect-ratio: 1;
    border-radius: 9999px;
    background: rgba(255, 255, 255, 0.5);
    filter: blur(2px);
  }

  .copy {
    padding-inline: 0.25rem;
  }

  .title {
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 0.875rem;
    font-weight: 500;
    line-height: 1.2;
    color: var(--foreground);
  }

  .caption {
    margin: 0.125rem 0 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: var(--text-caption);
    line-height: 1.4;
    color: var(--muted-foreground);
  }
</style>
