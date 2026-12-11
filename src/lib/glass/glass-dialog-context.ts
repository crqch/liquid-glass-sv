// The dialog's close controller, for GlassDialogClose inside a GlassDialog.
import { getContext, setContext } from 'svelte'

export type GlassDialogController = {
  close: () => void
}

const GLASS_DIALOG = Symbol('glass-dialog')

export function setGlassDialog(dialog: GlassDialogController) {
  setContext(GLASS_DIALOG, dialog)
}

export function getGlassDialog(): GlassDialogController | undefined {
  return getContext<GlassDialogController | undefined>(GLASS_DIALOG)
}
