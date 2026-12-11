<script lang="ts">
  import { GlassSelect } from '../../../lib/index'

  const options = [
    { value: 'standard', label: 'Standard' },
    { value: 'express', label: 'Express' },
    { value: 'same-day', label: 'Same day' },
    { value: 'pickup', label: 'Pickup (closed today)', disabled: true },
  ]

  let value = $state<string | null>(null)
</script>

<div class="demo">
  <div aria-hidden="true" class="grid"></div>
  <div class="field">
    <GlassSelect label="Delivery" placeholder="Choose a speed" {options} bind:value />
  </div>
</div>

<style>
  .demo {
    position: relative;
    isolation: isolate;
    display: flex;
    width: 100%;
    min-height: 12rem;
    align-items: center;
    justify-content: center;
  }

  .grid {
    position: absolute;
    top: 52%;
    left: 50%;
    z-index: -1;
    width: 32rem;
    height: 17rem;
    max-width: 90cqw;
    translate: -50% -50%;
    background-image:
      linear-gradient(to right, color-mix(in srgb, var(--foreground) 10%, transparent) 1px, transparent 1px),
      linear-gradient(to bottom, color-mix(in srgb, var(--foreground) 10%, transparent) 1px, transparent 1px);
    background-size: 2.5rem 2.5rem;
    -webkit-mask-image: radial-gradient(ellipse at center, #000 0%, #000 30%, transparent 72%);
    mask-image: radial-gradient(ellipse at center, #000 0%, #000 30%, transparent 72%);
  }

  .field {
    width: min(16rem, 100%);
  }
</style>
