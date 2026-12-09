# Mingli UI Data Contract

Every component in `@iching/mingli-ui` is a pure presentation component built with Native Shell (NSH) TSX.
Components consume only pre-computed view data and **never** perform chart calculation, calendar conversion, or astrological interpretation.

## Component-to-View Mapping

| Component | Module | View Type(s) | Contract Package & Version | Runtime Calculation |
| --- | --- | --- | --- | --- |
| `BaziFourPillarChart` | `src/bazi/BaziFourPillarChart.tsx` | `BaziPaipanSelection`, `BaziPaipanPillarColumn`, `BaziPaipanColumnKey` | `@iching/bazi/view` `0.9.0` (`BAZI_PAIPAN_VIEW_VERSION = 1`) | None |
| `BaziFortuneTable` | `src/bazi/BaziFortuneTable.tsx` | `BaziPaipanView` (`fortune`, `years`, `glyphs`) | `@iching/bazi/view` `0.9.0` (`BAZI_PAIPAN_VIEW_VERSION = 1`) | None |
| `FiveElementChart` | `src/charts/FiveElementChart.tsx` | `FiveElementDistributionView`, `FiveElementDatum` | `@iching/mingli-ui` `v1` (`version: 1`) | None (display ratio only) |
| `AbilityRadarChart` | `src/charts/AbilityRadarChart.tsx` | `RadarChartView`, `RadarAxisDatum`, `RadarComparisonSeries` | `@iching/mingli-ui` `v1` (`version: 1`) | None |

## Pending Contracts

The following components are waiting on upstream `@iching/*/view` releases:

| Planned Component | Expected View Package & Version | Status |
| --- | --- | --- |
| `ZiweiPalaceChart` (Sihua & Sanhe layouts with stars, brightness, birth/self sihua, twelve-gods, and center panel) | `@iching/ziwei/view` `0.6.0` | Waiting for `Ancienttwo/fortune-algo#655` |
| Liuyao hexagram chart | `@iching/liuyao/view` | Pending upstream npm publish |
| I Ching hexagram view | `@iching/iching/view` | Pending upstream npm publish |

## Invariants

1. **Type-only `@iching/*/view` boundary**: Source files under `src/` import only TypeScript types (`import type`) from `@iching/bazi/view`. No chart engine code is bundled into the NSH TSX runtime.
2. **Bazi stem-and-branch pairing**: Every Bazi pillar in `BaziFourPillarChart` (`full` 6-column mode and `natal` 4-pillar mode) and every 大运, 流年, and 流月 cell in `BaziFortuneTable` **always** displays both Heavenly Stem (`天干`) and Earthly Branch (`地支`) together. No prop or mode hides either half of a pillar.
3. **No hidden computation in generic charts**:
   - `FiveElementChart` expects caller-supplied `value` entries for `木 / 火 / 土 / 金 / 水` (`FiveElementDistributionView`). When `item.label` is omitted, it formats a simple display percentage (`value / sum`) without applying astrological weighting formulas.
   - `AbilityRadarChart` plots caller-supplied axis values and optional comparison series directly on the declared `[0, max]` scale (`RadarChartView`).
4. **Semantic theme tokens only**: All components render using theme tokens defined in `theme.json` for both light and dark appearances, with zero raw hex values in TSX presentation code.

## Generic Chart Contract Schemas (`v1`)

### `FiveElementDistributionView`

```ts
export type FiveElement = "木" | "火" | "土" | "金" | "水";

export interface FiveElementDatum {
  readonly element: FiveElement;
  readonly value: number;
  readonly label?: string;
}

export interface FiveElementDistributionView {
  readonly version: 1;
  readonly items: readonly FiveElementDatum[];
  readonly unit?: string;
  readonly max?: number;
}
```

### `RadarChartView`

```ts
export type RadarTone = "primary" | "secondary" | "wood" | "fire" | "earth" | "metal" | "water";

export interface RadarAxisDatum {
  readonly key: string;
  readonly label: string;
  readonly value: number;
}

export interface RadarComparisonSeries {
  readonly id: string;
  readonly name: string;
  readonly values: readonly number[];
  readonly tone?: RadarTone;
}

export interface RadarChartView {
  readonly version: 1;
  readonly axes: readonly RadarAxisDatum[];
  readonly max?: number;
  readonly rings?: readonly number[];
  readonly primaryName?: string;
  readonly series?: readonly RadarComparisonSeries[];
}
```

## Upstream View References

- `@iching/bazi@0.9.0`: `dist/view/types.d.ts` (`BAZI_PAIPAN_VIEW_VERSION = 1`, `BaziPaipanView`, `BaziPaipanSelection`, `BaziPaipanTable`, `BaziPaipanPillarColumn`, `BaziPaipanFortune`, `BaziPaipanGlyphs`, `BaziPaipanYear`, `BaziPaipanQiyun`).
- `@iching/ziwei@0.6.0` (pending `Ancienttwo/fortune-algo#655`): full twelve-palace Sihua and Sanhe view data including stars, brightness, sihua/self-sihua, twelve-gods, and center-panel view.
