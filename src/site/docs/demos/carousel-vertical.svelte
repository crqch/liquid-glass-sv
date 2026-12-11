<script lang="ts">
  import { GlassCarousel } from '../../../lib/index'

  const slides = [
    { id: 'one', label: 'Refract', colour: '#0a84ff' },
    { id: 'two', label: 'Disperse', colour: '#ff375f' },
    { id: 'three', label: 'Cohere', colour: '#30d158' },
    { id: 'four', label: 'Spring', colour: '#bf5af2' },
  ]
  let index = $state(0)
</script>

<div class="demo">
  <GlassCarousel aria-label="Vertical optics" {slides} bind:index loop orientation="vertical" height="18rem" slideSize="7rem">
    {#snippet slide(item)}
      <div class="slide" style="background: {item.colour}">
        <span>{item.label}</span>
      </div>
    {/snippet}
  </GlassCarousel>
</div>

<style>
  .demo {
    display: flex;
    width: 100%;
    align-items: center;
    justify-content: center;
  }

  .slide {
    display: flex;
    height: 100%;
    align-items: center;
    justify-content: center;
    border-radius: 16px;
    font-size: var(--text-body-sm);
    font-weight: 600;
    letter-spacing: -0.01em;
    color: #fff;
  }
</style>
