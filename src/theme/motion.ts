// Shared motion tokens and plot motion presets honoring reduceMotion().
import { reduceMotion } from "nsh";
import type { PlotMotion } from "nsh/base/plot";

export const MOTION_DURATION = {
  instant: 120,
  quick: 180,
  standard: 260,
  appear: 420,
} as const;

export const MOTION_SPRING = {
  pointer: { stiffness: 320, damping: 32, mass: 1 },
} as const;

/** Shared Tailwind transition class for pressable controls (honors reduced motion). */
export const PRESS_TRANSITION =
  "transition-all duration-150 active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100";

/** Shared Tailwind transition class for dense table/grid cells (background/opacity only, no scale shift). */
export const CELL_TRANSITION =
  "transition-colors duration-150 motion-reduce:transition-none";

/** Reactive plot motion config that turns off all motion when the user requests reduced motion. */
export function chartPlotMotion(): PlotMotion | null {
  if (reduceMotion()) return null;
  return {
    appear: { duration: MOTION_DURATION.appear },
    update: { duration: MOTION_DURATION.standard },
    enter: { duration: MOTION_DURATION.instant },
    exit: { duration: MOTION_DURATION.instant },
    pointer: MOTION_SPRING.pointer,
  };
}
