// The popover's close controller, for GlassPopoverClose inside a GlassPopover.
import { getContext, setContext } from 'svelte'

export type GlassPopoverController = {
  close: () => void
}

const GLASS_POPOVER = Symbol('glass-popover')

export function setGlassPopover(popover: GlassPopoverController) {
  setContext(GLASS_POPOVER, popover)
}

export function getGlassPopover(): GlassPopoverController | undefined {
  return getContext<GlassPopoverController | undefined>(GLASS_POPOVER)
}
