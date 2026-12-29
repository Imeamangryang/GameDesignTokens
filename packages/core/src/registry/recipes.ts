import type { SituationRecipe } from '@gdt/schema';
import {
  uiAlertBanner,
  uiFocusHover,
  uiImpactConfirm,
  uiModalOpen,
  uiPressConfirm,
  uiReject,
  uiToastEnter,
  uiValueChange,
} from './recipes/ui.js';
import { uiHoldConfirm } from './recipes/hold-confirm.js';
import {
  dialogTypewriter,
  flowTransitionShutter,
  uiMilestoneReveal,
} from './recipes/scene-transitions.js';

export const SITUATION_RECIPES: Record<string, SituationRecipe> = {
  'ui.focusHover': uiFocusHover,
  'ui.pressConfirm': uiPressConfirm,
  'ui.holdConfirm': uiHoldConfirm,
  'ui.reject': uiReject,
  'ui.modalOpen': uiModalOpen,
  'ui.toastEnter': uiToastEnter,
  'ui.valueChange': uiValueChange,
  'ui.impactConfirm': uiImpactConfirm,
  'ui.alertBanner': uiAlertBanner,
  'ui.milestoneReveal': uiMilestoneReveal,
  'flow.transition.shutter': flowTransitionShutter,
  'dialog.typewriter': dialogTypewriter,
};
