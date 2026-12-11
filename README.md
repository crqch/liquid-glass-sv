# @crqch/liquid-glass-svelte

> **Experimental: not production-ready.** This is an early Svelte 5 port of the React kit. The API, visuals and behaviour can change between commits. Pin an exact pre-release version, and expect rough edges.
>
> Current version: **`0.2.0-alpha.0`**. It is published on the npm **`latest`** tag, so no tag is needed when installing.

An **experimental** Svelte 5 port of [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass) by Michał Kosior: refracting WebGL2 lenses with spring physics.

- **Website:** https://glass.crqch.dev
- **Docs:** https://glass.crqch.dev/docs
- **Repository:** https://github.com/crqch/liquid-glass-sv
- **License:** MIT

<p align="center">
  <img src="./docs/demo.gif" alt="Liquid Glass Svelte Demo" />
</p>

## Installation

```bash
# No tag needed: latest currently points at the experimental alpha
bun add @crqch/liquid-glass-svelte
```

Or pin the pre-release explicitly:

```bash
bun add @crqch/liquid-glass-svelte@0.2.0-alpha.0
```

Import the kit stylesheet once in your root layout or entry file:

```ts
import '@crqch/liquid-glass-svelte/glass.css'
```

## Quick Example

```svelte
<script lang="ts">
  import { GlassButton, GlassTabs } from '@crqch/liquid-glass-svelte'
  let view = $state('week')
</script>

<GlassTabs
  aria-label="View"
  bind:value={view}
  options={[
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
  ]}
/>
<GlassButton material="tinted" style="background: #0ea5e9; color: #fff">
  Save
</GlassButton>
```

## Exported Components & Utilities

- **Core & Motion:** `GlassLayer`, `GlassSwap`, `GlassReveal`, `followGlass`, `setGlassTempo`, `glassTempo`, `QUICK`
- **Sweep & Gather:** `sweepPage`, `sweepFrom`, `pullPage`, `leanPage`, `warmLean`, `SWEEP`, `GATHER`
- **Primitives:** `GlassCard`, `GlassButton`, `GlassBadge`, `GlassActionButton`, `GlassButtonGroup` (`GlassButtonGroupItem`, `GlassButtonGroupSeparator`, `GlassButtonGroupText`), `GlassSlideToConfirm`
- **Lens & Tabs:** `GlassLens`, `GlassTabs`
- **Popups:** `createGlassPopup`, `GlassPopupAnchor`, `GlassPopupSurface`, `GlassPopupText`, `GlassPopover`, `GlassPopoverClose`, `GlassSelect`, `GlassMenu`, `GlassDropdownMenu`
- **Overlays & Inputs:** `GlassDialog`, `GlassDialogClose`, `GlassToaster`, `glassToast`, `GlassInput`, `GlassSearch`
- **Rich Widgets:** `GlassCounter`, `GlassAccordion`, `GlassCarousel`, `GlassDateReel`
- **Controls:** `GlassCheckbox` (`Checkbox`), `GlassSwitch` (`Switch`), `GlassRangeSlider` (`RangeSlider`)
