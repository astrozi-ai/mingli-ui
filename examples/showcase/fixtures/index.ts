// Static view fixtures for the showcase and tests.
// Generated offline from @iching/ziwei@0.5.0 and @iching/bazi@0.9.0; zero runtime chart calculation.
import type {
  BaziPaipanPillarColumn,
  BaziPaipanResolvedLayer,
  BaziPaipanSelection,
  BaziPaipanSummaryGroup,
  BaziPaipanView,
  FiveElementDistributionView,
  RadarChartView,
  ZiweiBoardView,
  ZiweiCenterHeader,
} from "mingli-ui";
import baziSelection2026Json from "./bazi-selection-2026.json";
import baziViewJson from "./bazi-view.json";
import ziweiJson from "./ziwei.json";

export interface ZiweiOverlayFixture {
  readonly title: string;
  readonly labels: readonly string[];
}

export interface ZiweiFixtureBundle {
  readonly board: ZiweiBoardView;
  readonly overlays: {
    readonly majorPeriod: ZiweiOverlayFixture;
    readonly yearly: ZiweiOverlayFixture;
    readonly monthly: ZiweiOverlayFixture;
  };
  readonly meta: ZiweiCenterHeader;
}

export const ZIWEI_FIXTURE = ziweiJson as unknown as ZiweiFixtureBundle;
export const BAZI_VIEW_FIXTURE = baziViewJson as unknown as BaziPaipanView;
export const BAZI_SELECTION_2026 = baziSelection2026Json as unknown as BaziPaipanSelection;

const EMPTY_COLUMN: BaziPaipanPillarColumn = {
  stem: "-",
  branch: "-",
  stemElement: null,
  branchElement: null,
  mainStar: "-",
  hiddenStems: [],
  lifeStage: "-",
  strength: "-",
  naYin: "-",
};

/**
 * Pure table lookup over `BaziPaipanView` for a year in `view.yearRange`.
 * Mirrors `@iching/bazi/view`'s `selectBaziPaipanYear` using only the static view JSON.
 */
export function lookupBaziSelection(view: BaziPaipanView, year: number): BaziPaipanSelection {
  const entry = view.years[year - view.yearRange.from];
  if (!entry || entry.year !== year) {
    throw new RangeError(`Year ${year} is outside ${view.yearRange.from}..${view.yearRange.to}`);
  }
  const dayunCol =
    entry.table.dayun.kind === "none"
      ? EMPTY_COLUMN
      : (view.table.dayunColumns[entry.table.dayun.index] ?? EMPTY_COLUMN);

  const pool = view.interactions.pool;
  const resolveLayer = (ref: { key: BaziPaipanResolvedLayer["key"]; nodes: number[]; items: number[] }): BaziPaipanResolvedLayer => ({
    key: ref.key,
    nodes: ref.nodes.map((i) => pool.nodes[i]!),
    items: ref.items.map((i) => pool.items[i]!),
  });

  const original = resolveLayer(view.interactions.original);
  const dayunRef = view.interactions.dayun[entry.dayunInteractionKey];
  const liunianRef = view.interactions.liunian[entry.interactionKey];
  const dayunLayer = dayunRef ? resolveLayer(dayunRef) : { key: "dayun_activation" as const, nodes: [], items: [] };
  const liunianLayer = liunianRef ? resolveLayer(liunianRef) : { key: "liunian_trigger" as const, nodes: [], items: [] };
  const layers: BaziPaipanResolvedLayer[] = [original, dayunLayer, liunianLayer];
  const summaryGroups: BaziPaipanSummaryGroup[] = [
    {
      key: "original_stems",
      layer: "original_chart",
      itemIds: original.items.filter((i) => i.relationLevel === "heavenly_stem").map((i) => i.id),
    },
    {
      key: "original_branches",
      layer: "original_chart",
      itemIds: original.items.filter((i) => i.relationLevel === "earthly_branch").map((i) => i.id),
    },
    {
      key: "original_pillars",
      layer: "original_chart",
      itemIds: original.items.filter((i) => i.relationLevel === "same_pillar_hidden").map((i) => i.id),
    },
    {
      key: "dayun_trigger",
      layer: "dayun_activation",
      itemIds: dayunLayer.items.map((i) => i.id),
    },
    {
      key: "liunian_trigger",
      layer: "liunian_trigger",
      itemIds: liunianLayer.items.map((i) => i.id),
    },
  ];

  return {
    year: entry,
    columns: {
      liunian: entry.table.liunian,
      dayun: dayunCol,
      ...view.table.natal,
    },
    shenSha: {
      ...entry.table.shenSha,
      ...view.table.natalShenSha,
    },
    qiyun: view.table.qiyun,
    interactions: {
      layers,
      summaryGroups,
    },
  };
}

/** Static fixture for FiveElementChart (contract version 1). */
export const FIVE_ELEMENT_FIXTURE: FiveElementDistributionView = {
  version: 1,
  unit: "%",
  max: 40,
  items: [
    { element: "木", value: 14 },
    { element: "火", value: 34 },
    { element: "土", value: 26 },
    { element: "金", value: 10 },
    { element: "水", value: 16 },
  ],
};

/** Static fixture for AbilityRadarChart (contract version 1). */
export const ABILITY_RADAR_FIXTURE: RadarChartView = {
  version: 1,
  max: 100,
  rings: [25, 50, 75, 100],
  primaryName: "原局分布",
  axes: [
    { key: "career", label: "事业", value: 84 },
    { key: "wealth", label: "财帛", value: 72 },
    { key: "relation", label: "人际", value: 68 },
    { key: "learning", label: "学识", value: 90 },
    { key: "health", label: "精力", value: 64 },
    { key: "adapt", label: "应变", value: 78 },
  ],
  series: [
    {
      id: "dayun",
      name: "己卯大运",
      tone: "secondary",
      values: [76, 80, 74, 82, 70, 85],
    },
  ],
};
