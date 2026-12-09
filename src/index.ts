// Public entry point for @iching/mingli-ui (NSH TSX nshm & npm package).
// Every chart component consumes view data only and performs zero astrological computation.

export { ZiweiPalaceChart } from "./ziwei/ZiweiPalaceChart";
export type { ZiweiCenterHeader, ZiweiPalaceChartProps } from "./ziwei/ZiweiPalaceChart";

export { BaziFourPillarChart } from "./bazi/BaziFourPillarChart";
export type { BaziChartMode, BaziFourPillarChartProps } from "./bazi/BaziFourPillarChart";

export { BaziFortuneTable } from "./bazi/BaziFortuneTable";
export type { BaziFortuneTableProps } from "./bazi/BaziFortuneTable";

export { FiveElementChart } from "./charts/FiveElementChart";
export type { FiveElementChartProps } from "./charts/FiveElementChart";

export { AbilityRadarChart } from "./charts/AbilityRadarChart";
export type { AbilityRadarChartProps } from "./charts/AbilityRadarChart";

export { Badge } from "./ui/Badge";
export type { BadgeProps, BadgeVariant } from "./ui/Badge";

export { SectionCard } from "./ui/SectionCard";
export type { SectionCardProps } from "./ui/SectionCard";

export { SegmentedSwitch } from "./ui/SegmentedSwitch";
export type { SegmentedOption, SegmentedSwitchProps } from "./ui/SegmentedSwitch";

export {
  ELEMENT_BORDER,
  ELEMENT_DOT,
  ELEMENT_EN,
  ELEMENT_TEXT,
  ELEMENT_WASH,
  elementColor,
} from "./theme/elements";

export {
  CELL_TRANSITION,
  chartPlotMotion,
  MOTION_DURATION,
  MOTION_SPRING,
  PRESS_TRANSITION,
} from "./theme/motion";

export type {
  ZiweiBoardCell,
  ZiweiBoardCellPosition,
  ZiweiBoardSide,
  ZiweiBoardView,
} from "./types/ziwei";

export type {
  BaziPaipanColumnKey,
  BaziPaipanDayunRef,
  BaziPaipanFortune,
  BaziPaipanFortuneDayun,
  BaziPaipanGanZhi,
  BaziPaipanGlyphs,
  BaziPaipanHiddenStem,
  BaziPaipanInteractionItem,
  BaziPaipanInteractionLayerKey,
  BaziPaipanInteractionLevel,
  BaziPaipanInteractionNode,
  BaziPaipanInteractions,
  BaziPaipanInteractionType,
  BaziPaipanLiuyue,
  BaziPaipanNatalKey,
  BaziPaipanPillarColumn,
  BaziPaipanQiyun,
  BaziPaipanResolvedLayer,
  BaziPaipanSelection,
  BaziPaipanShenSha,
  BaziPaipanSummaryGroup,
  BaziPaipanSummaryGroupKey,
  BaziPaipanTable,
  BaziPaipanView,
  BaziPaipanYear,
  PaipanPlaceholder,
} from "./types/bazi";

export { FIVE_ELEMENTS_ORDER } from "./types/charts";
export type {
  FiveElement,
  FiveElementDatum,
  FiveElementDistributionView,
  RadarAxisDatum,
  RadarChartView,
  RadarComparisonSeries,
  RadarTone,
} from "./types/charts";
