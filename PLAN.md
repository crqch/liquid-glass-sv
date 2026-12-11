# Porting Liquid Glass UI to Svelte

## Goal

A Svelte 5 port of [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass):
real WebGL2 liquid-glass surfaces with the original optics, springs and gooey motion, exposed
as idiomatic Svelte components.

The port is a library plus a demo site, all in this repo:

- `src/lib/glass/` — the reusable library.
- `src/routes`-free Vite app (`src/App.svelte`) — the demo/documentation page.

## What is portable as-is

The React kit is split cleanly:

| File | React coupling | Port decision |
| --- | --- | --- |
| `engine.ts` (3,554 lines) | none — one shared WebGL2 context, GLSL shader, spring maths, input light, cohesion | **Copy verbatim** (MIT). Do not touch constants. |
| `dom-snapshot.ts` (1,003 lines) | none — paints the page into a Canvas2D texture | **Copy verbatim** (MIT). |
| `glass-layer.tsx` (1,332 lines) | React refs/effects + JSX | Port the imperative body to a Svelte 5 component; keep all numbers. |
| `glass-card.tsx` | thin wrapper over the layer | Port. |
| `glass-button.tsx` | UI SDK button + React children | Port to a native `<button>`; keep sizes/looks; implement the pending-promise contract locally. |
| `glass-action-button.tsx` | React state + build a sweep | Port; defer the whole-page `sweep` subsystem. |
| `glass-badge.tsx` | self-contained impure canvas renderer | Port; same engine view. |
| `glass-slide-to-confirm.tsx` | self-contained impure renderer | Port; same engine view. |
| `glass-button-group.tsx` | UI SDK Toolbar | Port with a native ARIA toolbar (roving tabindex). |
| `glass-lens.tsx`, `glass-tabs.tsx` | React + Radix-ish contracts | Deferred (next iteration): the lens is a large standalone renderer. |
| menus/dialogs/toasts/inputs/select/carousel/date/accordion | depend on `@ui-sdk/react` | Deferred: they need native Svelte primitives first. |
| `glass-sweep.ts` + wave renderer | page transition subsystem | Deferred: independent of the glass controls. |

## Architecture

```
src/
  lib/
    index.ts                 public exports
    glass/
      engine.ts              copied verbatim
      dom-snapshot.ts        copied verbatim
      glass.css              kit CSS: host reset, keyframes, fallback looks
      types.ts               shared prop types
      GlassLayer.svelte      core: turns a positioned host into glass
      GlassCard.svelte
      GlassButton.svelte
      GlassActionButton.svelte
      GlassBadge.svelte
      GlassButtonGroup.svelte
      GlassSlideToConfirm.svelte
  App.svelte                 demo/documentation
  main.ts
  app.css                    demo chrome only
```

### Svelte 5 conventions

- Runes throughout: `$props()`, `$state()`, `$derived()`, `$effect()`.
- Children are `Snippet`s (`import type { Snippet } from 'svelte'`); variant labels accept a
  `Snippet | string`.
- Styling is plain CSS in `glass.css` with `lg-` class names. No Tailwind dependency; the
  original Tailwind utility strings are translated to CSS. Consumers can override with their
  own classes.
- Components render semantic, accessible markup themselves (button, slider, toolbar) instead
  of pulling `@ui-sdk/react`.
- SSR-safe: the engine only initialises in `$effect`, which does not run on the server.

### Keeping the original behaviour

The following contracts must survive the port:

1. `GlassLayer` is the **first child** of a `data-glass-host` element and renders a canvas;
   the host keeps its CSS look until `data-glass-ready`, then the glass owns fill/border/shadow.
2. `data-glass-tone="light" | "dark"` on clear glass is used to flip text colour.
3. Hover swell, press growth, pull-with-gel, the droplet (gooey merge), `pulse`, `slack`,
   `restHeight`, `trigger`, and all `GlassOptics` knobs behave as in the original.
4. Reduced motion freezes springs; missing WebGL2 leaves the CSS fallback.
5. Cleanup removes the view, observers, listeners and host attributes.

## Milestones

1. **Scaffold** — Vite + Svelte 5 + TS, check/build scripts.
2. **Engine** — copy `engine.ts` and `dom-snapshot.ts`; confirm `svelte-check` accepts them.
3. **Core layer** — `GlassLayer.svelte` with the full imperative body; global CSS.
4. **Primitives** — `GlassCard`, `GlassButton`, `GlassBadge`.
5. **Motion pieces** — `GlassActionButton`, `GlassButtonGroup`.
6. **Hero piece** — `GlassSlideToConfirm` (the drag-to-confirm lens).
7. **Demo** — a polished showcase page with a colourful, textual backdrop that makes
   refraction visible, plus live examples of every exported component.
8. **Verification** — `pnpm check`, `pnpm build`, browser screenshot and interaction pass.

## Non-goals of this pass

- A 1:1 port of every one of the 20+ components in one sitting.
- The `@ui-sdk` behaviour layer (menus, dialogs, toasts, form controls).
- `sweepPage` page transitions and the wave renderer.
- Publishing to npm, docs i18n, shadcn registry.

These stay in the plan as follow-ups; the architecture above leaves room for them.
