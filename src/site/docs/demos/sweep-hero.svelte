<script lang="ts">
  import { GlassActionButton } from '../../../lib/index'
  import Icon from '../Icon.svelte'

  const GREEN = ['#009646', '#35ba00', '#8ceb5a', '#c4ff78']

  let paid = $state(false)
  let order = $state(0)
</script>

<div class="demo">
  <div aria-hidden="true" class="grid"></div>
  <p class="price">{paid ? 'Paid' : '$48.00'}</p>
  <GlassActionButton
    resetKey={order}
    size="lg"
    material="tinted"
    class="pay"
    pendingLabel="Paying"
    successLabel="Paid"
    onAction={() => new Promise((done) => setTimeout(done, 600))}
    icon={upIcon}
    sweep={{ from: 'center', colors: GREEN, change: () => (paid = true) }}
  >
    Pay now
  </GlassActionButton>
  <p class="note">
    {#if paid}
      <button
        type="button"
        class="back"
        onclick={() => {
          paid = false
          order++
        }}
      >
        Back to the order
      </button>
    {:else}
      Two tickets, Friday at 20:00
    {/if}
  </p>
</div>

{#snippet upIcon()}<Icon name="arrow-up" size={18} />{/snippet}

<style>
  .demo {
    position: relative;
    isolation: isolate;
    display: flex;
    min-height: 14rem;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1.5rem;
    text-align: center;
  }

  .grid {
    position: absolute;
    top: 50%;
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

  .price {
    display: flex;
    height: 2.5rem;
    align-items: flex-end;
    margin: 0;
    font-size: 2.25rem;
    font-weight: 600;
    letter-spacing: -0.04em;
    font-variant-numeric: tabular-nums;
    color: var(--foreground);
  }

  :global(.pay) {
    background: #171717;
    color: #fff;
    transition:
      background-color 300ms var(--ease-out),
      color 300ms var(--ease-out);
  }

  :global(.pay[data-state='success']) {
    background: #30d158;
    color: #102015;
  }

  .note {
    display: flex;
    height: 2.5rem;
    align-items: flex-start;
    margin: 0;
    font-size: var(--text-body-sm);
    color: var(--muted-foreground);
  }

  .back {
    border: 0;
    background: none;
    padding: 0;
    font-size: inherit;
    color: var(--foreground);
    text-decoration: underline;
    text-underline-offset: 4px;
    cursor: pointer;
  }
</style>
