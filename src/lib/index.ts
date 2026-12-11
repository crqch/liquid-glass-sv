// Core
export {
  default as GlassLayer,
  type GlassDroplet,
  type GlassLayerProps,
  type GlassMaterial,
  type GlassOptics,
} from './glass/GlassLayer.svelte'

export { followGlass } from './glass/follow'
export { default as GlassSwap } from './glass/GlassSwap.svelte'
export { default as GlassReveal, type GlassRevealProps } from './glass/GlassReveal.svelte'
export { QUICK, glassTempo, setGlassTempo, type GlassTempo } from './glass/engine'

// Sweep & Gather
export {
  SWEEP,
  SWEEP_CSS,
  pullPage,
  sweepFrom,
  sweepPage,
  warmSweep,
  type SweepFrom,
  type SweepLook,
  type SweepOptions,
  type SweepWave,
} from './glass/glass-sweep'
export {
  GATHER,
  canGather,
  gatherPage,
  leanPage,
  warmLean,
  type GatherOptions,
  type PageLean,
} from './glass/glass-gather'

// Primitives & Motion
export { default as GlassCard, type GlassCardProps } from './glass/GlassCard.svelte'
export { default as GlassButton, type GlassButtonProps, type GlassButtonSize } from './glass/GlassButton.svelte'
export { default as GlassBadge, type GlassBadgeProps } from './glass/GlassBadge.svelte'
export {
  default as GlassActionButton,
  type GlassActionButtonProps,
  type GlassActionButtonSize,
  type GlassActionState,
  type GlassActionSweep,
} from './glass/GlassActionButton.svelte'

export {
  default as GlassButtonGroup,
  type GlassButtonGroupProps,
} from './glass/GlassButtonGroup.svelte'
export {
  type GlassButtonGroupOrientation,
  type GlassButtonGroupSize,
} from './glass/button-group-context'
export { default as GlassButtonGroupItem, type GlassButtonGroupItemProps } from './glass/GlassButtonGroupItem.svelte'
export {
  default as GlassButtonGroupSeparator,
  type GlassButtonGroupSeparatorProps,
} from './glass/GlassButtonGroupSeparator.svelte'
export {
  default as GlassButtonGroupText,
  type GlassButtonGroupTextProps,
} from './glass/GlassButtonGroupText.svelte'

export {
  default as GlassSlideToConfirm,
  type GlassSlideSize,
  type GlassSlideState,
  type GlassSlideToConfirmProps,
} from './glass/GlassSlideToConfirm.svelte'

// Controls
export {
  default as GlassCheckbox,
  default as Checkbox,
  type GlassCheckboxProps,
  type GlassCheckboxShape,
  type GlassCheckboxSize,
} from './glass/controls/GlassCheckbox.svelte'
export {
  default as GlassSwitch,
  default as Switch,
  type GlassSwitchLabelSide,
  type GlassSwitchProps,
  type GlassSwitchSize,
} from './glass/controls/GlassSwitch.svelte'
export {
  default as GlassRangeSlider,
  default as RangeSlider,
  type GlassRangeSliderProps,
  type GlassRangeSliderSize,
} from './glass/controls/GlassRangeSlider.svelte'
export type { IconName, Theme } from './glass/controls/shared'

// Lens & Tabs
export { default as GlassLens, type GlassLensProps } from './glass/GlassLens.svelte'
export {
  default as GlassTabs,
  type GlassTabOption,
  type GlassTabsProps,
} from './glass/GlassTabs.svelte'

// Popups
export {
  OVER_CENTER,
  OVER_EDGE,
  SURFACE_CARD,
  createGlassPopup,
  getPopupContext,
  setPopupContext,
  type CreateGlassPopupOptions,
  type GlassPopup,
  type GlassPopupAlign,
  type GlassPopupFrom,
  type GlassPopupOpening,
  type GlassPopupSide,
} from './glass/glass-popup-context'
export { default as GlassPopupAnchor, type GlassPopupAnchorProps } from './glass/GlassPopupAnchor.svelte'
export { default as GlassPopupSurface, type GlassPopupSurfaceProps } from './glass/GlassPopupSurface.svelte'
export { default as GlassPopupText, type GlassPopupTextProps } from './glass/GlassPopupText.svelte'
export { default as GlassPopover, type GlassPopoverProps } from './glass/GlassPopover.svelte'
export { default as GlassPopoverClose, type GlassPopoverCloseProps } from './glass/GlassPopoverClose.svelte'
export {
  default as GlassSelect,
  type GlassSelectOption,
  type GlassSelectProps,
} from './glass/GlassSelect.svelte'
export {
  default as GlassMenu,
  type GlassMenuItem,
  type GlassMenuProps,
} from './glass/GlassMenu.svelte'
export {
  default as GlassDropdownMenu,
  type GlassDropdownMenuEntry,
  type GlassDropdownMenuGroup,
  type GlassDropdownMenuItem,
  type GlassDropdownMenuProps,
} from './glass/GlassDropdownMenu.svelte'

// Overlays & Inputs
export {
  default as GlassDialog,
  type GlassDialogProps,
  type GlassDialogRole,
} from './glass/GlassDialog.svelte'
export { default as GlassDialogClose, type GlassDialogCloseProps } from './glass/GlassDialogClose.svelte'
export { default as GlassToaster, type GlassToasterProps } from './glass/GlassToaster.svelte'
export {
  glassToast,
  glassToastStore,
  type GlassToastAction,
  type GlassToastCancel,
  type GlassToastFn,
  type GlassToastItem,
  type GlassToastOptions,
  type GlassToastPosition,
  type GlassToastPromiseMessages,
  type GlassToastPromiseResult,
  type GlassToastSwipeDirection,
  type GlassToastType,
} from './glass/glass-toast-store.svelte'
export {
  default as GlassInput,
  INPUT_ERROR,
  INPUT_SHAKE,
  type GlassInputProps,
  type GlassInputSize,
} from './glass/GlassInput.svelte'
export {
  default as GlassSearch,
  SEARCH,
  SEARCH_QUICK,
  type GlassSearchItem,
  type GlassSearchLayer,
  type GlassSearchOption,
  type GlassSearchProps,
} from './glass/GlassSearch.svelte'

// Rich Widgets
export {
  default as GlassAccordion,
  type GlassAccordionItem,
  type GlassAccordionProps,
  type GlassAccordionVariant,
} from './glass/GlassAccordion.svelte'
export {
  CAROUSEL,
  default as GlassCarousel,
  type GlassCarouselBend,
  type GlassCarouselFade,
  type GlassCarouselOrientation,
  type GlassCarouselProps,
  type GlassCarouselSlide,
} from './glass/GlassCarousel.svelte'
export { default as GlassCounter, REEL, type GlassCounterProps } from './glass/GlassCounter.svelte'
export {
  DATE_REEL,
  createDateReelController,
  default as GlassDateReel,
  type GlassDateMatcher,
  type GlassDateMatchers,
  type GlassDateReelChangeDetails,
  type GlassDateReelChangeOptions,
  type GlassDateReelController,
  type GlassDateReelControllerTarget,
  type GlassDateReelHourCycle,
  type GlassDateReelMode,
  type GlassDateReelProps,
  type GlassDateReelValueChangeReason,
} from './glass/GlassDateReel.svelte'
