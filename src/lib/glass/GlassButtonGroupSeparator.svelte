<script lang="ts">
// GlassButtonGroupSeparator — a hairline between two items. It turns with the group.
// Svelte port of bilalgursen/liquid-glass (MIT).

import { getGroupContext } from './button-group-context'

export type GlassButtonGroupSeparatorProps = {
  class?: string
  [key: string]: unknown
}

let { class: className = '', ...rest }: GlassButtonGroupSeparatorProps = $props()

const group = getGroupContext()
const vertical = $derived(group?.vertical ?? false)
</script>

<span
  role="separator"
  aria-orientation={vertical ? 'horizontal' : 'vertical'}
  class="lg-group__separator {className}"
  {...rest}
></span>
