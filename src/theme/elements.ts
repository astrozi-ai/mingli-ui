// Semantic five-element styling maps: literal Tailwind token classes so `nsh build`
// verifies every token against the theme and both light & dark themes stay balanced.
import { colorScheme, token } from "nsh";
import type { FiveElement } from "../types/charts";

declare module "nsh" {
  interface Tokens {
    wood: string;
    fire: string;
    earth: string;
    metal: string;
    water: string;
    "grid-cell": string;
    "grid-cell-foreground": string;
    "grid-header": string;
    "grid-header-foreground": string;
    "grid-row-header": string;
    "grid-secondary": string;
    "grid-border": string;
    "fortune-label": string;
    "fortune-label-foreground": string;
    "fortune-cell": string;
    "fortune-border": string;
    "fortune-active": string;
    "fortune-active-foreground": string;
    "fortune-body": string;
    "fortune-muted": string;
    "fortune-more": string;
    "fortune-more-foreground": string;
    "palace-life": string;
    "palace-life-wash": string;
    "palace-body": string;
    "palace-body-wash": string;
    "palace-laiyin": string;
    "palace-laiyin-wash": string;
    "palace-selected": string;
    "palace-selected-border": string;
    "palace-center": string;
    "chart-grid": string;
    "chart-axis": string;
    "chart-series-a": string;
    "chart-series-a-fill": string;
    "chart-series-b": string;
    "chart-series-b-fill": string;
  }
}

export const ELEMENT_TEXT: Record<FiveElement, string> = {
  木: "text-wood",
  火: "text-fire",
  土: "text-earth",
  金: "text-metal",
  水: "text-water",
};

/** Subtle background tint for a glyph cell carrying one element. */
export const ELEMENT_WASH: Record<FiveElement, string> = {
  木: "bg-wood/10",
  火: "bg-fire/10",
  土: "bg-earth/10",
  金: "bg-metal/12",
  水: "bg-water/10",
};

export const ELEMENT_DOT: Record<FiveElement, string> = {
  木: "bg-wood",
  火: "bg-fire",
  土: "bg-earth",
  金: "bg-metal",
  水: "bg-water",
};

export const ELEMENT_BORDER: Record<FiveElement, string> = {
  木: "border-wood/40",
  火: "border-fire/40",
  土: "border-earth/40",
  金: "border-metal/40",
  水: "border-water/40",
};

export const ELEMENT_EN: Record<FiveElement, string> = {
  木: "Wood",
  火: "Fire",
  土: "Earth",
  金: "Metal",
  水: "Water",
};

const ELEMENT_TOKEN_KEY: Record<FiveElement, "wood" | "fire" | "earth" | "metal" | "water"> = {
  木: "wood",
  火: "fire",
  土: "earth",
  金: "metal",
  水: "water",
};

/** Resolves a five-element semantic token color reactively for the active color scheme. */
export function elementColor(element: FiveElement): string {
  // Read colorScheme so reactive bindings update when light/dark appearance switches.
  void colorScheme();
  return token(ELEMENT_TOKEN_KEY[element]);
}
