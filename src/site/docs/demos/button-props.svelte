<script lang="ts">
  import { GlassButton } from '../../../lib/index'
  import Icon from '../Icon.svelte'

  const tints = [0, 0.25, 0.5, 0.75, 1]
</script>

<div class="demo">
  <div class="row">
    <code>material</code>
    <div class="buttons">
      <GlassButton>Clear</GlassButton>
      <GlassButton material="tinted" style="background: #2563eb; color: #fff">Save</GlassButton>
      <GlassButton material="tinted" style="background: #e11d48; color: #fff">Delete</GlassButton>
      <GlassButton material="tinted" style="background: #fff; color: #171717; border: 1px solid rgba(0,0,0,.15)">Share</GlassButton>
    </div>
  </div>

  <div class="row">
    <code>tint</code>
    <div class="buttons tints">
      {#each tints as tint}
        <span class="disc-wrap">
          <span aria-hidden="true" class="disc"></span>
          <GlassButton tint={tint} style="width: 5rem; padding: 0">{tint}</GlassButton>
        </span>
      {/each}
    </div>
  </div>

  <div class="row">
    <code>size</code>
    <div class="buttons">
      <GlassButton size="sm" material="tinted" style="background: #059669; color: #fff">sm</GlassButton>
      <GlassButton size="md" material="tinted" style="background: #059669; color: #fff">md</GlassButton>
      <GlassButton size="lg" material="tinted" style="background: #059669; color: #fff">lg</GlassButton>
      <GlassButton size="xl" material="tinted" style="background: #059669; color: #fff">xl</GlassButton>
    </div>
  </div>

  <div class="row">
    <code>icon</code>
    <div class="buttons">
      <GlassButton size="lg" icon={backIcon} iconPosition="start">Back</GlassButton>
      <GlassButton size="lg" material="tinted" style="background: #7c3aed; color: #fff" icon={nextIcon}>Next</GlassButton>
      <GlassButton size="lg" material="tinted" style="background: #f59e0b; color: #171717; width: 3rem; padding: 0" aria-label="Add">
        {#snippet children()}<Icon name="plus" size={18} />{/snippet}
      </GlassButton>
    </div>
  </div>

  <div class="row">
    <code>pull</code>
    <div class="buttons">
      <GlassButton size="lg" material="tinted" style="background: #171717; color: #fff">Hold and drag</GlassButton>
      <GlassButton size="lg" pull={false}>Stays put</GlassButton>
    </div>
  </div>
</div>

{#snippet backIcon()}<Icon name="arrow-left" size={16} />{/snippet}
{#snippet nextIcon()}<Icon name="arrow-right" size={16} />{/snippet}

<style>
  .demo {
    display: flex;
    width: 100%;
    max-width: 36rem;
    flex-direction: column;
    gap: 2rem;
  }

  .row {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  @media (min-width: 560px) {
    .row {
      flex-direction: row;
      align-items: center;
      gap: 1.25rem;
    }
  }

  code {
    width: 4.5rem;
    flex-shrink: 0;
    font-family: var(--font-mono);
    font-size: var(--text-caption);
    color: var(--muted-foreground);
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.625rem;
  }

  .disc-wrap {
    position: relative;
    isolation: isolate;
  }

  .disc {
    position: absolute;
    top: 50%;
    left: 50%;
    z-index: -1;
    width: 4rem;
    height: 4rem;
    translate: -50% -50%;
    border-radius: 9999px;
    background: #ff6b35;
  }
</style>
