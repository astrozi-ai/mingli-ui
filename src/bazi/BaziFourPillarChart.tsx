// Bazi four-pillar / 7×10 paipan grid driven strictly by `BaziPaipanSelection` (@iching/bazi/view 0.9.0).
// Invariant: every pillar ALWAYS displays both Heavenly Stem (天干) and Earthly Branch (地支) together.
import type { JSX } from "nsh";
import { Text, View } from "nsh";
import { Button } from "nsh/base";
import { ELEMENT_TEXT, ELEMENT_WASH } from "../theme/elements";
import { CELL_TRANSITION } from "../theme/motion";
import type {
  BaziPaipanColumnKey,
  BaziPaipanPillarColumn,
  BaziPaipanSelection,
} from "../types/bazi";
import type { FiveElement } from "../types/charts";

export type BaziChartMode = "full" | "natal";

export interface BaziFourPillarChartProps {
  /** Selected-year paipan view produced by `selectBaziPaipanYear` from `@iching/bazi/view` (0.9.0). */
  selection: BaziPaipanSelection;
  /** `"full"` renders 流年 / 大运 / 年柱 / 月柱 / 日柱 / 时柱; `"natal"` renders the 4 natal pillars. */
  mode?: BaziChartMode;
  /** Show extended rows (藏干, 星运, 旺衰, 纳音, 神煞). Heavenly stem & earthly branch are always shown together. */
  showDetails?: boolean;
  /** Show the 起运 summary footer row (default true). */
  showQiyun?: boolean;
  /** Optional highlighted column key. */
  selectedColumn?: BaziPaipanColumnKey | null;
  /** Optional handler when a column header is pressed. */
  onSelectColumn?: (key: BaziPaipanColumnKey, column: BaziPaipanPillarColumn) => void;
  testID?: string;
}

const FULL_COLUMNS: readonly { key: BaziPaipanColumnKey; label: string }[] = [
  { key: "liunian", label: "流年" },
  { key: "dayun", label: "大运" },
  { key: "year", label: "年柱" },
  { key: "month", label: "月柱" },
  { key: "day", label: "日柱" },
  { key: "hour", label: "时柱" },
];

const NATAL_COLUMNS: readonly { key: BaziPaipanColumnKey; label: string }[] = [
  { key: "year", label: "年柱" },
  { key: "month", label: "月柱" },
  { key: "day", label: "日柱" },
  { key: "hour", label: "时柱" },
];

/** Maximum ShenSha entries displayed per pillar column, matching AstroZi bazi-ui. */
const SHENSHA_SHOWN = 4;

const CELL = "min-h-8 flex-1 items-center justify-center border-l border-t border-grid-border/60 bg-grid-cell px-0.5 py-0.5";
const TEXT = "text-center text-(length:--text-grid) text-grid-cell-foreground";
const HEAD_TEXT = "text-center text-(length:--text-grid-head) font-semibold text-grid-header-foreground";

function RowHeading(props: { label: string; compact?: boolean; first?: boolean }) {
  return (
    <View
      class={`${props.compact ? "min-h-6" : "min-h-8"} w-[11%] shrink-0 items-center justify-center ${
        props.first ? "" : "border-t border-grid-border/60"
      } bg-grid-row-header py-0.5`}
    >
      <Text class={HEAD_TEXT}>{props.label}</Text>
    </View>
  );
}

type PillarEntry = {
  key: BaziPaipanColumnKey;
  label: string;
  column: BaziPaipanPillarColumn;
};

function GridRow(props: {
  label: string;
  entries: readonly PillarEntry[];
  cell: (entry: () => PillarEntry) => JSX.Element;
}) {
  return (
    <View class="w-full flex-row">
      <RowHeading label={props.label} />
      <Each of={props.entries} key={(entry) => entry.key}>
        {(entry) => props.cell(entry)}
      </Each>
    </View>
  );
}

function TextCell(props: { text: string; emphasize?: boolean }) {
  return (
    <View class={CELL}>
      <Text
        class={
          props.emphasize
            ? "text-center text-(length:--text-grid) font-bold text-primary"
            : TEXT
        }
      >
        {props.text}
      </Text>
    </View>
  );
}

/**
 * Inseparable Heavenly Stem (天干) + Earthly Branch (地支) glyph pair for one pillar.
 * Both glyphs render together in one column container so a pillar never shows stem or branch alone.
 */
function PillarGanZhiColumn(props: {
  columnKey: BaziPaipanColumnKey;
  heading: string;
  column: BaziPaipanPillarColumn;
  selected: boolean;
}) {
  const stemEl = () => props.column.stemElement as FiveElement | null;
  const branchEl = () => props.column.branchElement as FiveElement | null;

  const glyphBox = (el: FiveElement | null, top: boolean) =>
    [
      "min-h-11 w-full items-center justify-center px-0.5 py-1",
      top ? "" : "border-t border-grid-border/40",
      el ? ELEMENT_WASH[el] : "bg-grid-cell",
    ].join(" ");

  const glyphText = (el: FiveElement | null) =>
    [
      "text-center text-(length:--text-glyph) font-bold leading-5",
      el ? ELEMENT_TEXT[el] : "text-grid-cell-foreground",
    ].join(" ");

  return (
    <View
      testID={`bazi-pillar-${props.columnKey}`}
      accessibilityLabel={`${props.heading} ${props.column.stem}${props.column.branch}`}
      class={`flex-1 border-l border-t border-grid-border/60 ${
        props.selected ? "bg-palace-selected" : "bg-grid-cell"
      }`}
    >
      <View testID={`bazi-stem-${props.columnKey}`} class={glyphBox(stemEl(), true)}>
        <Text class={glyphText(stemEl())}>{props.column.stem}</Text>
      </View>
      <View testID={`bazi-branch-${props.columnKey}`} class={glyphBox(branchEl(), false)}>
        <Text class={glyphText(branchEl())}>{props.column.branch}</Text>
      </View>
    </View>
  );
}

function HiddenStemsCell(props: { column: BaziPaipanPillarColumn }) {
  return (
    <View class={`${CELL} min-h-12`}>
      <If when={props.column.hiddenStems.length > 0} else={<Text class={TEXT}>-</Text>}>
        <Each of={props.column.hiddenStems} key={(h) => `${h.stem}-${h.tenGod}`}>
          {(hidden) => (
            <Text class={TEXT}>
              <Text class={ELEMENT_TEXT[hidden().element as FiveElement]}>{hidden().stem}</Text>
              <Text class="text-grid-secondary">{` ${hidden().tenGod}`}</Text>
            </Text>
          )}
        </Each>
      </If>
    </View>
  );
}

function ShenShaCell(props: { labels: readonly string[] }) {
  return (
    <View class={`${CELL} min-h-12 justify-start py-1`}>
      <If when={props.labels.length > 0} else={<Text class={TEXT}>-</Text>}>
        <Each of={props.labels.slice(0, SHENSHA_SHOWN)} key={(label) => label}>
          {(label) => (
            <Text class="text-center text-(length:--text-shensha) leading-4 text-grid-secondary">
              {label()}
            </Text>
          )}
        </Each>
      </If>
    </View>
  );
}

/**
 * Bazi four-pillar / 7×10 paipan chart.
 * Driven strictly by `BaziPaipanSelection` (`@iching/bazi/view` 0.9.0).
 * Every pillar always displays Heavenly Stem (天干) and Earthly Branch (地支) together.
 */
export function BaziFourPillarChart(props: BaziFourPillarChartProps) {
  const showDetails = () => props.showDetails ?? true;
  const showQiyun = () => props.showQiyun ?? true;

  const entries = () => {
    const defs = props.mode === "natal" ? NATAL_COLUMNS : FULL_COLUMNS;
    return defs.map((def) => ({
      key: def.key,
      label: def.label,
      column: props.selection.columns[def.key],
    }));
  };

  return (
    <View
      testID={props.testID ?? "bazi-four-pillar-chart"}
      accessibilityLabel="八字四柱排盘"
      class="w-full overflow-hidden rounded-(--radius-card) border border-grid-border bg-grid-cell"
    >
      {/* Header row */}
      <View class="w-full flex-row">
        <RowHeading first label="日期" />
        <Each of={entries()} key={(entry) => entry.key}>
          {(entry) => {
            const isSelected = () => props.selectedColumn === entry().key;
            return (
              <If
                when={Boolean(props.onSelectColumn)}
                else={
                  <View
                    class={`min-h-8 flex-1 items-center justify-center border-l border-grid-border/60 py-0.5 ${
                      isSelected() ? "bg-palace-selected" : "bg-grid-header"
                    }`}
                  >
                    <Text class={HEAD_TEXT}>{entry().label}</Text>
                  </View>
                }
              >
                <Button
                  testID={`bazi-header-${entry().key}`}
                  selected={isSelected()}
                  accessibilityLabel={`${entry().label} ${entry().column.stem}${entry().column.branch}`}
                  onPress={() => props.onSelectColumn?.(entry().key, entry().column)}
                  class={`min-h-8 flex-1 items-center justify-center border-l border-grid-border/60 py-0.5 active:opacity-80 focus-visible:outline-2 focus-visible:outline-ring ${CELL_TRANSITION} ${
                    isSelected() ? "bg-palace-selected" : "bg-grid-header hover:bg-accent/70"
                  }`}
                >
                  <Text class={HEAD_TEXT}>{entry().label}</Text>
                </Button>
              </If>
            );
          }}
        </Each>
      </View>

      {/* Main star (主星) */}
      <GridRow
        label="主星"
        entries={entries()}
        cell={(entry) => (
          <TextCell text={entry().column.mainStar} emphasize={entry().column.mainStar === "日主"} />
        )}
      />

      {/* Paired Heavenly Stem (天干) & Earthly Branch (地支) — always rendered together */}
      <View class="w-full flex-row">
        <View class="w-[11%] shrink-0 border-t border-grid-border/60 bg-grid-row-header">
          <View class="min-h-11 items-center justify-center py-1">
            <Text class={HEAD_TEXT}>天干</Text>
          </View>
          <View class="min-h-11 items-center justify-center border-t border-grid-border/40 py-1">
            <Text class={HEAD_TEXT}>地支</Text>
          </View>
        </View>
        <Each of={entries()} key={(entry) => entry.key}>
          {(entry) => (
            <PillarGanZhiColumn
              columnKey={entry().key}
              heading={entry().label}
              column={entry().column}
              selected={props.selectedColumn === entry().key}
            />
          )}
        </Each>
      </View>

      {/* Extended detail rows */}
      <If when={showDetails()}>
        <GridRow
          label="藏干"
          entries={entries()}
          cell={(entry) => <HiddenStemsCell column={entry().column} />}
        />
        <GridRow
          label="星运"
          entries={entries()}
          cell={(entry) => <TextCell text={entry().column.lifeStage} />}
        />
        <GridRow
          label="旺衰"
          entries={entries()}
          cell={(entry) => <TextCell text={entry().column.strength} />}
        />
        <GridRow
          label="纳音"
          entries={entries()}
          cell={(entry) => <TextCell text={entry().column.naYin} />}
        />
        <GridRow
          label="神煞"
          entries={entries()}
          cell={(entry) => <ShenShaCell labels={props.selection.shenSha[entry().key]} />}
        />
      </If>

      {/* Qiyun footer row */}
      <If when={showQiyun()}>
        <View class="w-full flex-row">
          <RowHeading compact label="起运" />
          <View class="min-h-7 flex-1 items-center justify-center border-l border-t border-grid-border/60 bg-grid-cell px-2">
            <Text testID="bazi-qiyun-age" class={TEXT}>
              {props.selection.qiyun.ageText}
            </Text>
          </View>
          <View class="min-h-7 flex-1 items-center justify-center border-l border-t border-grid-border/60 bg-grid-cell px-2">
            <Text testID="bazi-qiyun-change" class={TEXT}>
              {props.selection.qiyun.changeText}
            </Text>
          </View>
        </View>
      </If>
    </View>
  );
}
