/** How a pressed cell answers: the system's ripple on Android, a dimmed cell elsewhere. */
import { platform } from "nsh";

const onAndroid = platform.os === "android";

export const cellPress = {
	host: onAndroid ? { android: { ripple: { foreground: true } } } : {},
	class: onAndroid ? "" : "active:opacity-60",
};
