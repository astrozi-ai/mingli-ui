/**
 * Chart theme. Surfaces, borders, text and the selection colour use the host app's nsh theme
 * tokens (bg-card, border-border, text-foreground, text-muted-foreground, bg-muted, primary),
 * so they follow the host's light and dark appearance. 五行 colours and the pager colour are
 * chart data, not theme roles: hosts replace them with `MingliTheme.Provider`.
 */
import { colorScheme, context } from "nsh";
import type { ElementName } from "./view-types";

export interface MingliPalette {
	/** 五行 glyph colours. */
	elements: Record<ElementName, string>;
	/** Background of the "more" pager cell. */
	pager: string;
}

export interface MingliThemeValue {
	light: MingliPalette;
	dark: MingliPalette;
}

/** Defaults from the AstroZi design (DESIGN.md, 五行 and brand gold), as `#rrggbb`. */
export const DEFAULT_MINGLI_THEME: MingliThemeValue = {
	light: {
		elements: { 木: "#4CAF50", 火: "#F44336", 土: "#8D6E63", 金: "#FFC107", 水: "#2196F3" },
		pager: "#F3D98B",
	},
	dark: {
		elements: { 木: "#81C784", 火: "#EF5350", 土: "#A1887F", 金: "#FFD54F", 水: "#64B5F6" },
		pager: "#8A6D1F",
	},
};

/** The chart palette; read with `MingliTheme()` once in a component, then `palette(theme)`. */
export const MingliTheme = context<MingliThemeValue>(DEFAULT_MINGLI_THEME);

/** The palette of the appearance shown; reactive (reads `colorScheme()`). */
export function palette(theme: MingliThemeValue): MingliPalette {
	return colorScheme() === "dark" ? theme.dark : theme.light;
}

/** `#rrggbb` with an alpha channel, as `#rrggbbaa`. Other colour forms are returned as they are. */
export function withAlpha(color: string, alpha: number): string {
	if (!/^#[0-9a-fA-F]{6}$/.test(color)) return color;
	const byte = Math.round(Math.min(1, Math.max(0, alpha)) * 255);
	return `${color}${byte.toString(16).padStart(2, "0")}`;
}
