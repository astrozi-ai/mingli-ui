/**
 * Chart theme. Surfaces, borders, text and the selection colour use the host app's nsh theme
 * tokens (bg-card, border-border, text-foreground, text-muted-foreground, bg-muted, primary),
 * so they follow the host's light and dark appearance. 五行 colours and the pager colour are
 * chart data, not theme roles: hosts replace them with `MingliTheme.Provider`.
 */
import { colorScheme, context } from "nsh";
import type { ElementName } from "./view-types";

/** 四化名, in the order 禄, 权, 科, 忌. */
export type MingliSihua = "禄" | "权" | "科" | "忌";

export interface MingliZiweiPalette {
	/** 四化 badge and highlight colours. */
	sihua: Record<MingliSihua, string>;
	/** Star name colours by the view's star group. */
	stars: { main: string; auxiliary: string; malefic: string; romance: string; minor: string };
	/** Star names whose colour differs from their group's, such as 文昌 or 禄存. */
	starOverrides: Record<string, string>;
	/** Border of the palaces related to the selected one (三方四正); the selected palace uses the host's `primary`, so keep the two apart. */
	relation: string;
}

export interface MingliPalette {
	/** 五行 glyph colours. */
	elements: Record<ElementName, string>;
	/** Background of the "more" pager cell. */
	pager: string;
	/** 紫微 board colours. */
	ziwei: MingliZiweiPalette;
}

export interface MingliThemeValue {
	light: MingliPalette;
	dark: MingliPalette;
}

/** Defaults from the AstroZi design (DESIGN.md 五行 and brand gold; 紫微 colours from its mobile board), as `#rrggbb`. */
export const DEFAULT_MINGLI_THEME: MingliThemeValue = {
	light: {
		elements: { 木: "#4CAF50", 火: "#F44336", 土: "#8D6E63", 金: "#FFC107", 水: "#2196F3" },
		pager: "#F3D98B",
		ziwei: {
			sihua: { 禄: "#059669", 权: "#7C3AED", 科: "#2563EB", 忌: "#DC2626" },
			stars: { main: "#3D0B5B", auxiliary: "#3B82F6", malefic: "#6B7280", romance: "#F06292", minor: "#6B7280" },
			starOverrides: {
				文昌: "#EF4444",
				文曲: "#EF4444",
				左辅: "#EF4444",
				右弼: "#EF4444",
				禄存: "#10B981",
				天马: "#10B981",
				天钺: "#10B981",
				天魁: "#10B981",
			},
			relation: "#D4A808",
		},
	},
	dark: {
		elements: { 木: "#81C784", 火: "#EF5350", 土: "#A1887F", 金: "#FFD54F", 水: "#64B5F6" },
		pager: "#8A6D1F",
		ziwei: {
			sihua: { 禄: "#34D399", 权: "#A78BFA", 科: "#60A5FA", 忌: "#F87171" },
			stars: { main: "#F2EFE6", auxiliary: "#8FB8FF", malefic: "#9AA3BF", romance: "#F48FB1", minor: "#9AA3BF" },
			starOverrides: {
				文昌: "#F87171",
				文曲: "#F87171",
				左辅: "#F87171",
				右弼: "#F87171",
				禄存: "#34D399",
				天马: "#34D399",
				天钺: "#34D399",
				天魁: "#34D399",
			},
			relation: "#7C8CC4",
		},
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
