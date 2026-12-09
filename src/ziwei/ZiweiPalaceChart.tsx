// Ziwei twelve-palace 4×4 ring chart driven strictly by `ZiweiBoardView` (@iching/ziwei/view 0.5.0).
// Cell coordinates come solely from `cell.position`; no chart calculation happens here.
import type { JSX } from "nsh";
import { signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import { CELL_TRANSITION } from "../theme/motion";
import type { ZiweiBoardCell, ZiweiBoardView } from "../types/ziwei";
import { Badge } from "../ui/Badge";

export interface ZiweiCenterHeader {
  readonly title: string;
  readonly subtitle?: string;
  readonly badges?: readonly string[];
}

export interface ZiweiPalaceChartProps {
  /** Pure board view produced by `ziweiBoardView(snapshot)` from `@iching/ziwei/view` (0.5.0). */
  board: ZiweiBoardView;
  /** Optional 12-item overlay labels indexed by `branchIndex` (0=子..11=亥), e.g. from `palaceLabelsFrom`. */
  overlayLabels?: readonly string[] | null;
  /** Short name of the active overlay layer (e.g. "大限", "2026 流年"). */
  overlayTitle?: string;
  /** Controlled selected palace (`branchIndex`, 0..11). Omit for built-in selection starting at 命宫. */
  selectedBranchIndex?: number | null;
  /** Invoked when a user presses or activates a palace cell. */
  onSelectPalace?: (cell: ZiweiBoardCell) => void;
  /** Optional display metadata shown in the 2×2 center panel (caller-supplied, never computed here). */
  centerHeader?: ZiweiCenterHeader;
  /** Optional custom content inside each palace cell (e.g. caller-projected star list). */
  renderCellExtra?: (cell: ZiweiBoardCell) => JSX.Element;
  /** Optional custom 2×2 center panel replacing the default summary/inspector. */
  renderCenter?: (selectedCell: ZiweiBoardCell | null) => JSX.Element;
  testID?: string;
}

function findCell(cells: readonly ZiweiBoardCell[], row: number, col: number): ZiweiBoardCell | undefined {
  return cells.find((c) => c.position.row === row && c.position.col === col);
}

function PalaceCell(props: {
  cell: ZiweiBoardCell;
  overlayLabel?: string;
  selected: boolean;
  edgeClass: string;
  onSelect: (cell: ZiweiBoardCell) => void;
  renderExtra?: (cell: ZiweiBoardCell) => JSX.Element;
}) {
  const ageText = () => `${props.cell.majorPeriodAges.startAge}–${props.cell.majorPeriodAges.endAge}岁`;
  const a11yLabel = () => {
    const parts = [props.cell.palaceName, `${props.cell.stem}${props.cell.branch}`];
    if (props.cell.isLifePalace) parts.push("命宫");
    if (props.cell.isBodyPalace) parts.push("身宫");
    if (props.cell.isLaiyinPalace) parts.push("来因宫");
    if (props.overlayLabel) parts.push(props.overlayLabel);
    parts.push(`大限${ageText()}`);
    return parts.join(" ");
  };

  const surfaceClass = () => {
    if (props.selected) return "bg-palace-selected inset-ring-2 inset-ring-palace-selected-border";
    if (props.cell.isLifePalace) return "bg-palace-life-wash hover:bg-accent/60";
    return "bg-grid-cell hover:bg-accent/60";
  };

  return (
    <Button
      testID={`ziwei-cell-${props.cell.branch}`}
      selected={props.selected}
      accessibilityLabel={a11yLabel()}
      onPress={() => props.onSelect(props.cell)}
      class={`min-h-24 flex-1 justify-between border-grid-border p-2 active:opacity-85 focus-visible:outline-2 focus-visible:outline-ring ${CELL_TRANSITION} ${props.edgeClass} ${surfaceClass()}`}
    >
      {/* Top strip: anchor badges + optional overlay palace name */}
      <View class="w-full flex-row items-center justify-between gap-1">
        <View class="flex-row flex-wrap items-center gap-1">
          <If when={props.cell.isLifePalace}>
            <Badge compact label="命" variant="life" />
          </If>
          <If when={props.cell.isBodyPalace}>
            <Badge compact label="身" variant="body" />
          </If>
          <If when={props.cell.isLaiyinPalace}>
            <Badge compact label="来因" variant="laiyin" />
          </If>
        </View>
        <If when={Boolean(props.overlayLabel)}>
          <Text class="text-(length:--text-palace-meta) font-semibold text-primary">
            {props.overlayLabel}
          </Text>
        </If>
      </View>

      {/* Optional caller slot + major period虚岁 range */}
      <View class="w-full flex-1 justify-center gap-0.5 py-1">
        <If when={Boolean(props.renderExtra)}>{props.renderExtra?.(props.cell)}</If>
        <Text class="text-(length:--text-palace-meta) tabular-nums text-grid-secondary">
          {ageText()}
        </Text>
      </View>

      {/* Bottom bar: natal palace name + heavenly stem & earthly branch */}
      <View class="w-full flex-row items-baseline justify-between gap-1 border-t border-grid-border/60 pt-1">
        <Text
          class={`text-(length:--text-palace-name) font-bold ${
            props.cell.isLifePalace || props.selected
              ? "text-palace-life"
              : "text-grid-header-foreground"
          }`}
        >
          {props.cell.palaceName}
        </Text>
        <Text class="text-(length:--text-palace-meta) font-semibold text-grid-cell-foreground">
          {`${props.cell.stem}${props.cell.branch}`}
        </Text>
      </View>
    </Button>
  );
}

function DefaultCenterPanel(props: {
  board: ZiweiBoardView;
  selectedCell: ZiweiBoardCell | null;
  overlayTitle?: string;
  overlayLabels?: readonly string[] | null;
  header?: ZiweiCenterHeader;
}) {
  const lifeCell = () => props.board.cells.find((c) => c.isLifePalace) ?? null;
  const bodyCell = () => props.board.cells.find((c) => c.isBodyPalace) ?? null;
  const laiyinCell = () => props.board.cells.find((c) => c.isLaiyinPalace) ?? null;
  const selectedOverlay = () => {
    const sel = props.selectedCell;
    if (!sel || !props.overlayLabels) return undefined;
    return props.overlayLabels[sel.branchIndex];
  };

  return (
    <View
      testID="ziwei-center"
      class="flex-1 justify-between border-b border-r border-grid-border bg-palace-center p-3"
    >
      {/* Header block */}
      <View class="gap-1">
        <View class="flex-row items-center justify-between gap-2">
          <Text class="text-sm font-bold text-foreground">
            {props.header?.title ?? "紫微十二宫"}
          </Text>
          <If when={Boolean(props.overlayTitle)}>
            <Badge compact label={props.overlayTitle!} variant="primary" />
          </If>
        </View>
        <If when={Boolean(props.header?.subtitle)}>
          <Text class="text-xs text-muted-foreground">{props.header?.subtitle}</Text>
        </If>
        <If when={Boolean(props.header?.badges && props.header.badges.length > 0)}>
          <View class="mt-1 flex-row flex-wrap gap-1">
            <Each of={props.header?.badges ?? []} key={(b) => b}>
              {(badge) => <Badge compact label={badge()} variant="neutral" />}
            </Each>
          </View>
        </If>
      </View>

      {/* Natal anchors read purely from board cells */}
      <View class="gap-1 rounded-md border border-grid-border/80 bg-card/70 p-2">
        <View class="flex-row items-center justify-between">
          <Text class="text-xs text-muted-foreground">命宫</Text>
          <Text class="text-xs font-semibold text-foreground">
            {lifeCell() ? `${lifeCell()!.stem}${lifeCell()!.branch}` : "-"}
          </Text>
        </View>
        <View class="flex-row items-center justify-between">
          <Text class="text-xs text-muted-foreground">身宫</Text>
          <Text class="text-xs font-semibold text-foreground">
            {bodyCell() ? `${bodyCell()!.palaceName} · ${bodyCell()!.stem}${bodyCell()!.branch}` : "-"}
          </Text>
        </View>
        <View class="flex-row items-center justify-between">
          <Text class="text-xs text-muted-foreground">来因宫</Text>
          <Text class="text-xs font-semibold text-foreground">
            {laiyinCell()
              ? `${laiyinCell()!.palaceName} · ${laiyinCell()!.stem}${laiyinCell()!.branch}`
              : "-"}
          </Text>
        </View>
      </View>

      {/* Selected palace inspector */}
      <If when={props.selectedCell}>
        {(sel) => (
          <View
            testID="ziwei-selected-detail"
            class="gap-0.5 rounded-md border border-palace-selected-border/40 bg-palace-selected p-2"
          >
            <View class="flex-row items-center justify-between gap-2">
              <Text class="text-xs font-bold text-palace-life">
                {`${sel().palaceName}（${sel().stem}${sel().branch}）`}
              </Text>
              <If when={Boolean(selectedOverlay())}>
                <Text class="text-xs font-semibold text-primary">{selectedOverlay()}</Text>
              </If>
            </View>
            <Text class="text-xs tabular-nums text-muted-foreground">
              {`大限 ${sel().majorPeriodAges.startAge}–${sel().majorPeriodAges.endAge} 岁`}
            </Text>
          </View>
        )}
      </If>
    </View>
  );
}

/**
 * Ziwei Dou Shu twelve-palace 4×4 ring board.
 * Driven exclusively by `ZiweiBoardView` (`@iching/ziwei/view` 0.5.0).
 */
export function ZiweiPalaceChart(props: ZiweiPalaceChartProps) {
  const initialLife = props.board.cells.find((c) => c.isLifePalace)?.branchIndex ?? null;
  const internalSelected = signal<number | null>(initialLife);

  const activeBranchIndex = () =>
    props.selectedBranchIndex !== undefined ? props.selectedBranchIndex : internalSelected();

  const selectedCell = () => {
    const idx = activeBranchIndex();
    if (idx === null) return null;
    return props.board.cells.find((c) => c.branchIndex === idx) ?? null;
  };

  const handleSelect = (cell: ZiweiBoardCell) => {
    if (props.selectedBranchIndex === undefined) {
      internalSelected.set(cell.branchIndex);
    }
    props.onSelectPalace?.(cell);
  };

  const topRow = () =>
    [0, 1, 2, 3]
      .map((col) => findCell(props.board.cells, 0, col))
      .filter((c): c is ZiweiBoardCell => c !== undefined);

  const bottomRow = () =>
    [0, 1, 2, 3]
      .map((col) => findCell(props.board.cells, 3, col))
      .filter((c): c is ZiweiBoardCell => c !== undefined);

  const leftCol = () =>
    [1, 2]
      .map((row) => findCell(props.board.cells, row, 0))
      .filter((c): c is ZiweiBoardCell => c !== undefined);

  const rightCol = () =>
    [1, 2]
      .map((row) => findCell(props.board.cells, row, 3))
      .filter((c): c is ZiweiBoardCell => c !== undefined);

  const overlayFor = (cell: ZiweiBoardCell) => props.overlayLabels?.[cell.branchIndex];

  return (
    <View
      testID={props.testID ?? "ziwei-palace-chart"}
      accessibilityLabel="紫微十二宫盘"
      class="w-full overflow-hidden rounded-(--radius-card) border border-grid-border bg-grid-cell"
    >
      {/* Row 0: top edge (4 palaces) */}
      <View class="w-full flex-row">
        <Each of={topRow()} key={(c) => c.branchIndex}>
          {(cell, idx) => (
            <PalaceCell
              cell={cell()}
              overlayLabel={overlayFor(cell())}
              selected={activeBranchIndex() === cell().branchIndex}
              edgeClass={idx() < 3 ? "border-b border-r" : "border-b"}
              onSelect={handleSelect}
              renderExtra={props.renderCellExtra}
            />
          )}
        </Each>
      </View>

      {/* Rows 1–2: left column (25%) + center 2×2 (50%) + right column (25%) */}
      <View class="w-full flex-row">
        <View class="w-1/4">
          <Each of={leftCol()} key={(c) => c.branchIndex}>
            {(cell) => (
              <PalaceCell
                cell={cell()}
                overlayLabel={overlayFor(cell())}
                selected={activeBranchIndex() === cell().branchIndex}
                edgeClass="border-b border-r"
                onSelect={handleSelect}
                renderExtra={props.renderCellExtra}
              />
            )}
          </Each>
        </View>

        <View class="w-1/2">
          <If
            when={Boolean(props.renderCenter)}
            else={
              <DefaultCenterPanel
                board={props.board}
                selectedCell={selectedCell()}
                overlayTitle={props.overlayTitle}
                overlayLabels={props.overlayLabels}
                header={props.centerHeader}
              />
            }
          >
            {props.renderCenter?.(selectedCell())}
          </If>
        </View>

        <View class="w-1/4">
          <Each of={rightCol()} key={(c) => c.branchIndex}>
            {(cell) => (
              <PalaceCell
                cell={cell()}
                overlayLabel={overlayFor(cell())}
                selected={activeBranchIndex() === cell().branchIndex}
                edgeClass="border-b"
                onSelect={handleSelect}
                renderExtra={props.renderCellExtra}
              />
            )}
          </Each>
        </View>
      </View>

      {/* Row 3: bottom edge (4 palaces) */}
      <View class="w-full flex-row">
        <Each of={bottomRow()} key={(c) => c.branchIndex}>
          {(cell, idx) => (
            <PalaceCell
              cell={cell()}
              overlayLabel={overlayFor(cell())}
              selected={activeBranchIndex() === cell().branchIndex}
              edgeClass={idx() < 3 ? "border-r" : ""}
              onSelect={handleSelect}
              renderExtra={props.renderCellExtra}
            />
          )}
        </Each>
      </View>
    </View>
  );
}
