<script lang="ts">
  import { GlassButton, GlassInput } from '../../../lib/index'
  import Icon from '../Icon.svelte'

  let email = $state('')
  const invalid = $derived(email.length > 0 && !email.includes('.'))
</script>

<div class="demo">
  <div aria-hidden="true" class="grid"></div>
  <form class="form" onsubmit={(event) => event.preventDefault()}>
    <div class="field">
      <label for="demo-email">Email</label>
      <GlassInput
        id="demo-email"
        bind:value={email}
        size="lg"
        type="email"
        placeholder="you@example.com"
        leading={mailIcon}
        error={invalid ? 'Include a domain dot' : false}
      />
    </div>
    <GlassButton type="submit" size="lg" material="tinted" style="background: #007aff; color: #fff">
      Subscribe
    </GlassButton>
  </form>
</div>

{#snippet mailIcon()}<Icon name="mail" size={16} />{/snippet}

<style>
  .demo {
    position: relative;
    isolation: isolate;
    display: flex;
    width: 100%;
    min-height: 13rem;
    align-items: center;
    justify-content: center;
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

  .form {
    display: flex;
    width: min(30rem, 100%);
    flex-direction: column;
    gap: 0.75rem;
  }

  @media (min-width: 520px) {
    .form {
      flex-direction: row;
      align-items: flex-end;
    }
  }

  .field {
    display: flex;
    min-width: 0;
    flex: 1;
    flex-direction: column;
    gap: 0.4rem;
  }

  label {
    padding-left: 1rem;
    font-size: var(--text-body-sm);
    font-weight: 500;
    color: var(--foreground);
  }
</style>
