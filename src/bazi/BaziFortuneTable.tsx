// 大运 / 流年 / 流月 interactive fortune table driven strictly by `BaziPaipanView` (@iching/bazi/view 0.9.0).
// Every luck-period, yearly, and monthly cell always displays Heavenly Stem and Earthly Branch together.
import { signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import { ELEMENT_TEXT } from "../theme/elements";
import { CELL_TRANSITION } from "../theme/motion";
import type {
  BaziPaipanFortuneDayun,
  BaziPaipanGlyphs,
  BaziPaipanLiuyue,
  BaziPaipanView,
  BaziPaipanYear,
} from "../types/bazi";
import type { FiveElement } from "../types/charts";

export interface BaziFortuneTableProps {
  /** Pure view produced by `buildBaziPaipanView` from `@iching/bazi/view` (0.9.0). */
  view: BaziPaipanView;
  /** Currently active Gregorian year within `view.yearRange`. */
  selectedYear: number;
  /** Invoked when the user selects a year directly or jumps to a 大运 / 小运 period. */
  onSelectYear?: (year: number) => void;
  testID?: string;
}

type DayunSlot =
  | { kind: "xiaoyun"; label: string; startYear: number; endYear: number }
  | { kind: "dayun"; item: BaziPaipanFortuneDayun };

const DAYUN_PAGE_SIZE = 7;
const LIUYUE_PAGE_SIZE = 6;

const ROW_LABEL =
  "text-center text-(length:--text-fortune-label) font-semibold leading-3 text-fortune-label-foreground";
const CELL_BASE =
  "flex-1 items-center justify-center border-l border-t border-fortune-border px-0.5 py-1";

function glyphStyle(glyphs: BaziPaipanGlyphs, kind: keyof BaziPaipanGlyphs, glyph: string) {
  const entry = (glyphs[kind] as Record<string, { element: FiveElement; tenGod: string }>)[glyph];
  if (!entry) return { color: "text-fortune-body", tenGod: "" };
  return { color: ELEMENT_TEXT[entry.element], tenGod: entry.tenGod };
}

function GanZhiPair(props: {
  glyphs: BaziPaipanGlyphs;
  stem: string;
  branch: string;
  active: boolean;
  small?: boolean;
}) {
  const stemInfo = () => glyphStyle(props.glyphs, "stems", props.stem);
  const branchInfo = () => glyphStyle(props.glyphs, "branches", props.branch);
  const size = () =>
    props.small ? "text-(length:--text-fortune-small)" : "text-(length:--text-fortune)";
  const weight = () => (props.active ? "font-bold" : "font-semibold");
  const godClass = "text-(length:--text-fortune-god) font-medium text-fortune-muted";

  return (
    <View class="items-center">
      <Text class={`line-clamp-1 text-center ${size()} ${weight()} ${stemInfo().color}`}>
        {props.stem}
        <Text class={godClass}>{stemInfo().tenGod}</Text>
      </Text>
      <Text class={`line-clamp-1 text-center ${size()} ${weight()} ${branchInfo().color}`}>
        {props.branch}
        <Text class={godClass}>{branchInfo().tenGod}</Text>
      </Text>
    </View>
  );
}

function RowHeader(props: { top: string; bottom: string; first?: boolean }) {
  return (
    <View
      class={`w-[9%] shrink-0 items-center justify-center bg-fortune-label ${
        props.first ? "" : "border-t border-fortune-border"
      }`}
    >
      <Text class={ROW_LABEL}>{props.top}</Text>
      <Text class={ROW_LABEL}>{props.bottom}</Text>
    </View>
  );
}

function PagerButton(props: {
  glyph: "<" | ">";
  label: string;
  testID: string;
  onPress: () => void;
}) {
  return (
    <Button
      testID={props.testID}
      accessibilityLabel={props.label}
      onPress={props.onPress}
      class={`w-8 shrink-0 items-center justify-center border-l border-t border-fortune-more bg-fortune-more active:opacity-80 focus-visible:outline-2 focus-visible:outline-ring ${CELL_TRANSITION}`}
    >
      <Text class="text-sm font-extrabold text-fortune-more-foreground">{props.glyph}</Text>
    </Button>
  );
}

/**
 * Interactive 大运 / 流年 / 流月 table matching AstroZi's bazi-ui grammar.
 * Reads solely from `BaziPaipanView` (`@iching/bazi/view` 0.9.0).
 */
export function BaziFortuneTable(props: BaziFortuneTableProps) {
  const dayunPage = signal(0);
  const liuyuePage = signal(0);
  const selectedMonth = signal(1);

  const allDayunSlots = (): DayunSlot[] => {
    const slots: DayunSlot[] = [];
    const { xiaoyun, dayun, firstDayunStartYear } = props.view.fortune;
    if (xiaoyun) {
      slots.push({
        kind: "xiaoyun",
        label: xiaoyun.label,
        startYear: props.view.birthYear,
        endYear: firstDayunStartYear - 1,
      });
    }
    for (const item of dayun) {
      slots.push({ kind: "dayun", item });
    }
    return slots;
  };

  const activeDayunSlot = (): DayunSlot | null => {
    const slots = allDayunSlots();
    const yr = props.selectedYear;
    for (const slot of slots) {
      if (slot.kind === "xiaoyun" && yr >= slot.startYear && yr <= slot.endYear) {
        return slot;
      }
      if (slot.kind === "dayun" && yr >= slot.item.startYear && yr <= slot.item.startYear + 9) {
        return slot;
      }
    }
    return slots[0] ?? null;
  };

  const dayunPageCount = () => Math.max(1, Math.ceil(allDayunSlots().length / DAYUN_PAGE_SIZE));

  const visibleDayunSlots = (): DayunSlot[] => {
    const page = Math.min(dayunPage(), dayunPageCount() - 1);
    const start = page * DAYUN_PAGE_SIZE;
    return allDayunSlots().slice(start, start + DAYUN_PAGE_SIZE);
  };

  const activeYears = (): BaziPaipanYear[] => {
    const slot = activeDayunSlot();
    if (!slot) return [];
    const from = slot.kind === "xiaoyun" ? slot.startYear : slot.item.startYear;
    const to = slot.kind === "xiaoyun" ? slot.endYear : slot.item.startYear + 9;
    return props.view.years.filter((y) => y.year >= from && y.year <= to);
  };

  const selectedYearEntry = (): BaziPaipanYear | undefined =>
    props.view.years.find((y) => y.year === props.selectedYear) ?? props.view.years[0];

  const allLiuyue = (): BaziPaipanLiuyue[] => selectedYearEntry()?.liuyue ?? [];

  const visibleLiuyue = (): BaziPaipanLiuyue[] => {
    const start = liuyuePage() * LIUYUE_PAGE_SIZE;
    return allLiuyue().slice(start, start + LIUYUE_PAGE_SIZE);
  };

  const selectSlot = (slot: DayunSlot) => {
    const targetYear = slot.kind === "xiaoyun" ? slot.startYear : slot.item.startYear;
    props.onSelectYear?.(targetYear);
  };

  const isSlotActive = (slot: DayunSlot) => {
    const yr = props.selectedYear;
    if (slot.kind === "xiaoyun") return yr >= slot.startYear && yr <= slot.endYear;
    return yr >= slot.item.startYear && yr <= slot.item.startYear + 9;
  };

  return (
    <View
      testID={props.testID ?? "bazi-fortune-table"}
      accessibilityLabel="大运流年流月表"
      class="w-full overflow-hidden rounded-(--radius-card) border border-fortune-border bg-fortune-cell"
    >
      {/* Row 1: 大运 */}
      <View class="min-h-14 w-full flex-row">
        <RowHeader first top="大" bottom="运" />
        <If when={dayunPage() > 0}>
          <PagerButton
            testID="fortune-dayun-prev"
            glyph="<"
            label="大运上一页"
            onPress={() => dayunPage.update((p) => Math.max(0, p - 1))}
          />
        </If>
        <Each
          of={visibleDayunSlots()}
          key={(slot) =>
            slot.kind === "xiaoyun" ? "xiaoyun" : `dayun-${slot.item.startYear}-${slot.item.stem}${slot.item.branch}`
          }
        >
          {(slot) => {
            const active = () => isSlotActive(slot());
            const metaText = () =>
              `text-center text-(length:--text-fortune-meta) tabular-nums ${
                active() ? "font-bold text-fortune-active-foreground" : "text-fortune-muted"
              }`;
            const label = () => {
              const s = slot();
              return s.kind === "xiaoyun"
                ? `小运 ${s.label}`
                : `大运 ${s.item.startYear} ${s.item.stem}${s.item.branch}`;
            };
            return (
              <Button
                selected={active()}
                accessibilityLabel={label()}
                onPress={() => selectSlot(slot())}
                class={`${CELL_BASE} border-t-0 active:opacity-80 focus-visible:outline-2 focus-visible:outline-ring ${CELL_TRANSITION} ${
                  active() ? "bg-fortune-active" : "bg-fortune-cell hover:bg-accent/60"
                }`}
              >
                <If
                  when={slot().kind === "dayun"}
                  else={
                    <View class="items-center">
                      <Text class="text-center text-(length:--text-fortune) font-semibold text-fortune-body">
                        {slot().kind === "xiaoyun" ? (slot() as { label: string }).label : ""}
                      </Text>
                      <Text class={metaText()}>小运</Text>
                    </View>
                  }
                >
                  <View class="items-center">
                    <Text class={`line-clamp-1 ${metaText()}`}>
                      {String((slot() as { kind: "dayun"; item: BaziPaipanFortuneDayun }).item.startYear)}
                    </Text>
                    <Text class="line-clamp-1 text-center text-(length:--text-fortune-age) tabular-nums text-fortune-muted">
                      {`${(slot() as { kind: "dayun"; item: BaziPaipanFortuneDayun }).item.startAge}岁`}
                    </Text>
                    <GanZhiPair
                      glyphs={props.view.glyphs}
                      stem={(slot() as { kind: "dayun"; item: BaziPaipanFortuneDayun }).item.stem}
                      branch={(slot() as { kind: "dayun"; item: BaziPaipanFortuneDayun }).item.branch}
                      active={active()}
                    />
                  </View>
                </If>
              </Button>
            );
          }}
        </Each>
        <If when={dayunPage() < dayunPageCount() - 1}>
          <PagerButton
            testID="fortune-dayun-next"
            glyph=">"
            label="大运下一页"
            onPress={() => dayunPage.update((p) => Math.min(dayunPageCount() - 1, p + 1))}
          />
        </If>
      </View>

      {/* Row 2: 流年 */}
      <View class="min-h-14 w-full flex-row">
        <RowHeader top="流" bottom="年" />
        <Each of={activeYears()} key={(yr) => yr.year}>
          {(yr) => {
            const active = () => yr().year === props.selectedYear;
            return (
              <Button
                testID={`fortune-year-${yr().year}`}
                selected={active()}
                accessibilityLabel={`${yr().year} ${yr().ganZhi.stem}${yr().ganZhi.branch}`}
                onPress={() => props.onSelectYear?.(yr().year)}
                class={`${CELL_BASE} active:opacity-80 focus-visible:outline-2 focus-visible:outline-ring ${CELL_TRANSITION} ${
                  active() ? "bg-fortune-active" : "bg-fortune-cell hover:bg-accent/60"
                }`}
              >
                <Text
                  class={`line-clamp-1 text-center text-(length:--text-fortune-meta) tabular-nums ${
                    active() ? "font-bold text-fortune-active-foreground" : "text-fortune-muted"
                  }`}
                >
                  {String(yr().year)}
                </Text>
                <GanZhiPair
                  glyphs={props.view.glyphs}
                  stem={yr().ganZhi.stem}
                  branch={yr().ganZhi.branch}
                  active={active()}
                />
              </Button>
            );
          }}
        </Each>
      </View>

      {/* Row 3: 流月 */}
      <View class="min-h-14 w-full flex-row">
        <RowHeader top="流" bottom="月" />
        <If when={liuyuePage() > 0}>
          <PagerButton
            testID="fortune-liuyue-prev"
            glyph="<"
            label="流月上一页"
            onPress={() => liuyuePage.set(0)}
          />
        </If>
        <Each of={visibleLiuyue()} key={(m) => m.month}>
          {(month) => {
            const active = () => month().month === selectedMonth();
            return (
              <Button
                testID={`fortune-month-${month().month}`}
                selected={active()}
                accessibilityLabel={`流月 ${month().solarTerm} ${month().stem}${month().branch}`}
                onPress={() => selectedMonth.set(month().month)}
                class={`${CELL_BASE} active:opacity-80 focus-visible:outline-2 focus-visible:outline-ring ${CELL_TRANSITION} ${
                  active() ? "bg-fortune-active" : "bg-fortune-cell hover:bg-accent/60"
                }`}
              >
                <Text
                  class={`line-clamp-1 text-center text-(length:--text-fortune-meta) font-semibold ${
                    active() ? "text-fortune-active-foreground" : "text-fortune-body"
                  }`}
                >
                  {month().solarTerm}
                </Text>
                <Text class="line-clamp-1 text-center text-(length:--text-fortune-age) tabular-nums text-fortune-muted">
                  {month().dateStr}
                </Text>
                <GanZhiPair
                  glyphs={props.view.glyphs}
                  stem={month().stem}
                  branch={month().branch}
                  active={active()}
                  small
                />
              </Button>
            );
          }}
        </Each>
        <If when={allLiuyue().length > LIUYUE_PAGE_SIZE && liuyuePage() === 0}>
          <PagerButton
            testID="fortune-liuyue-next"
            glyph=">"
            label="流月下一页"
            onPress={() => liuyuePage.set(1)}
          />
        </If>
      </View>
    </View>
  );
}
