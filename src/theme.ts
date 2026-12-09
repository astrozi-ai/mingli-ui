/**
 * Chart theme. Surfaces, borders, text and the selection colour use the host app's nsh theme
 * tokens (bg-card, border-border, text-foreground, text-muted-foreground, bg-muted, primary),
 * so they follow the host's light and dark appearance. 五行 colours, their cell tint and the pager colour
 * are chart data, not theme roles: hosts replace them with `MingliTheme.Provider`.
 */
import { colorScheme, context } from "nsh";
import type { ElementName } from "./view-types";

export interface MingliPalette {
	/** 五行 glyph colours. */
	elements: Record<ElementName, string>;
	/** Alpha of the 五行 tint behind a 干支 cell, 0 to 1. */
	tint: number;
	/** Background of the "more" pager cell; its chevron uses the host's `primary`. */
	pager: string;
}

export interface MingliThemeValue {
	light: MingliPalette;
	dark: MingliPalette;
}

/** Defaults from the AstroZi design (DESIGN.md, 五行 and brand gold), as `#rrggbb`. */
export const DEFAULT_MINGLI_THEME: MingliThemeValue = {
	light: {
		elements: { 木: "#2E9D5B", 火: "#D9443B", 土: "#B7862A", 金: "#64748B", 水: "#2A6FD6" },
		tint: 0.12,
		pager: "#E9ECF5",
	},
	dark: {
		elements: { 木: "#6FCF97", 火: "#F2726B", 土: "#E6B450", 金: "#DCE3F0", 水: "#6AA8FF" },
		tint: 0.18,
		pager: "#283355",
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
