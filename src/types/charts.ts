/**
 * View data contracts for generic mingli visualization components.
 *
 * Components render caller-supplied numeric data only and never compute
 * astrological weights, strength formulas, or interpretations.
 */

export type FiveElement = "木" | "火" | "土" | "金" | "水";

export const FIVE_ELEMENTS_ORDER: readonly FiveElement[] = ["木", "火", "土", "金", "水"];

export interface FiveElementDatum {
  readonly element: FiveElement;
  /** Pre-computed numeric score, count, or percentage supplied by the caller. */
  readonly value: number;
  /** Optional display text supplied by the caller (e.g. "28%" or "3柱"). */
  readonly label?: string;
}

export interface FiveElementDistributionView {
  readonly version: 1;
  readonly items: readonly FiveElementDatum[];
  /** Optional unit shown beside values (e.g. "%", "分", "柱"). */
  readonly unit?: string;
  /** Optional explicit upper bound for the value axis. */
  readonly max?: number;
}

export type RadarTone = "primary" | "secondary" | "wood" | "fire" | "earth" | "metal" | "water";

export interface RadarAxisDatum {
  readonly key: string;
  readonly label: string;
  /** Pre-computed numeric score for the primary series on this axis. */
  readonly value: number;
}

export interface RadarComparisonSeries {
  readonly id: string;
  readonly name: string;
  /** Values aligned 1-to-1 with `axes`. */
  readonly values: readonly number[];
  readonly tone?: RadarTone;
}

export interface RadarChartView {
  readonly version: 1;
  readonly axes: readonly RadarAxisDatum[];
  /** Scale ceiling (defaults to 100 when omitted). */
  readonly max?: number;
  /** Concentric guide ring values along the radial scale. */
  readonly rings?: readonly number[];
  /** Primary series label shown in the legend when multiple series exist. */
  readonly primaryName?: string;
  /** Optional comparison series aligned with `axes`. */
  readonly series?: readonly RadarComparisonSeries[];
}
