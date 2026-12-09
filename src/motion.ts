/** Plot motion that turns off when the user asks for reduced motion. */
import { reduceMotion } from "nsh";
import type { PlotMotion } from "nsh/base/plot";

export function chartPlotMotion(): PlotMotion | null {
	if (reduceMotion()) return null;
	return {
		appear: { duration: 420 },
		update: { duration: 260 },
		enter: { duration: 120 },
		exit: { duration: 120 },
		pointer: { stiffness: 320, damping: 32, mass: 1 },
	};
}
