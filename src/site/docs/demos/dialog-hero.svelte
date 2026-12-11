<script lang="ts">
  import { GlassButton, GlassDialog } from '../../../lib/index'
  import Icon from '../Icon.svelte'

  let open = $state(false)
  let name = $state('Spring launch')
</script>

<div class="demo">
  <div aria-hidden="true" class="grid"></div>
  <GlassButton size="lg" icon={pencilIcon} iconPosition="start" onclick={() => (open = true)}>
    {name}
  </GlassButton>

  <GlassDialog
    bind:open
    title="Rename board"
    description="Everyone on the team will see the new name."
    trigger={undefined}
  >
    {#snippet children({ close })}
      <form
        class="form"
        onsubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget as HTMLFormElement)
          name = String(data.get('name') ?? '').trim()
          close()
        }}
      >
        <input name="name" aria-label="Board name" value={name} required autocomplete="off" />
        <div class="actions">
          <GlassButton size="sm" onclick={close}>Cancel</GlassButton>
          <GlassButton type="submit" size="sm" material="tinted" style="background: #3291ff; color: #fff">Save</GlassButton>
        </div>
      </form>
    {/snippet}
  </GlassDialog>
</div>

{#snippet pencilIcon()}<Icon name="pencil" size={16} />{/snippet}

<style>
  .demo {
    position: relative;
    isolation: isolate;
    display: flex;
    min-height: 12rem;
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
    flex-direction: column;
    gap: 1rem;
  }

  input {
    height: 3rem;
    margin-inline: -0.5rem;
    border: 0;
    border-radius: 9999px;
    background: color-mix(in srgb, currentColor 8%, transparent);
    padding: 0 1.25rem;
    font: inherit;
    color: var(--foreground);
    outline: none;
  }

  input:focus-visible {
    outline: 2px solid #3291ff;
    outline-offset: 2px;
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
  }
</style>
