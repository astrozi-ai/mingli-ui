/**
 * One 宫格 of the 紫微 board, in three fixed bands so nothing is drawn over anything else:
 * - Stars: 主星, then 借星 (三合盘, empty palaces), 辅星 / 煞星 / 桃花星 and 杂曜 (三合盘), each a
 *   vertical column with its 庙旺 and 四化 marks under it. The band takes the room left over and
 *   clips what does not fit, so a crowded palace never runs into the rails below.
 * - 运曜 (三合盘): one line, cut short with an ellipsis.
 * - The bottom rail, left to right: 博士 / 岁前 / 将前 (三合盘) over the 大限 ages; the 运限 labels
 *   over the palace name and its 身 / 因 marks, centered; 长生 over 宫干 / 地支.
 * The whole cell is one button that selects the palace; star names report term presses when the
 * host passes `onTermPress`.
 */
import { computed, Text, View } from "nsh";
import { MissingValue } from "../missing-value";
import type { MingliTermPress } from "../terms";
import { MingliTheme, type MingliZiweiPalette, palette, withAlpha } from "../theme";
import { ZIWEI_TIMING_SOURCE_PREFIX, type ZiweiPalaceModel, type ZiweiStarChip } from "./palace-model";

/** Star characters stacked top to bottom, as on a paper 盘. */
function vertical(text: string): string {
	return Array.from(text).join("\n");
}

function starColor(ziwei: MingliZiweiPalette, star: ZiweiStarChip): string {
	return ziwei.starOverrides[star.name] ?? ziwei.stars[star.tone];
}

/** Dark or white text, whichever reads on a `#rrggbb` fill. */
export function readableOn(fill: string): string {
	const match = /^#([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})/.exec(fill);
	if (!match) return "#FFFFFF";
	const [r, g, b] = match.slice(1).map((hex) => {
		const c = Number.parseInt(hex, 16) / 255;
		return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	});
	const luminance = 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
	return luminance > 0.3 ? "#1A2242" : "#FFFFFF";
}

type Scale = {
	name: Record<ZiweiStarChip["tone"], string>;
	mark: string;
	/** A missing mark: the mark line's height, and the narrowest width that keeps it in the accessibility tree. */
	blank: string;
	small: string;
	palace: string;
	stemBranch: string;
};

const SCALES: Record<"compact" | "regular", Scale> = {
	compact: {
		name: {
			main: "text-[12px] leading-[13px] font-bold",
			auxiliary: "text-[10.5px] leading-[11.5px] font-medium",
			malefic: "text-[10.5px] leading-[11.5px]",
			romance: "text-[10.5px] leading-[11.5px]",
			minor: "text-[9px] leading-[10px]",
		},
		mark: "text-[8px] leading-[10px]",
		blank: "h-[10px] w-px",
		small: "text-[8px] leading-[10px]",
		palace: "text-[11px] leading-[13px]",
		stemBranch: "text-[10px] leading-[11px]",
	},
	regular: {
		name: {
			main: "text-[14px] leading-[15px] font-bold",
			auxiliary: "text-[12px] leading-[13px] font-medium",
			malefic: "text-[12px] leading-[13px]",
			romance: "text-[12px] leading-[13px]",
			minor: "text-[10px] leading-[11px]",
		},
		mark: "text-[9px] leading-[11px]",
		blank: "h-[11px] w-px",
		small: "text-[9.5px] leading-[12px]",
		palace: "text-[13px] leading-[15px]",
		stemBranch: "text-[11.5px] leading-[13px]",
	},
};

function Mark(props: { label: string; color: string; filled: boolean; scale: Scale }) {
	return (
		<Text
			class={`mt-px rounded-sm px-px text-center font-bold ${props.scale.mark}`}
			style={{
				color: props.filled ? readableOn(props.color) : props.color,
				backgroundColor: props.filled ? props.color : undefined,
			}}
		>
			{props.label}
		</Text>
	);
}

function StarColumn(props: { star: () => ZiweiStarChip; scale: Scale; onTermPress?: MingliTermPress; noValue?: string }) {
	const theme = MingliTheme();
	const ziwei = () => palette(theme).ziwei;
	const flyingColor = () => {
		const flying = props.star().flying;
		return flying ? ziwei().sihua[flying] : undefined;
	};
	return (
		<View
			class="items-center rounded-sm px-px"
			style={{ backgroundColor: flyingColor() ? withAlpha(flyingColor()!, 0.2) : undefined }}
			testID={`ziwei-star-${props.star().name}`}
		>
			<Text
				class={`text-center ${props.scale.name[props.star().tone]}`}
				style={{ color: starColor(ziwei(), props.star()) }}
				role={props.onTermPress ? "button" : undefined}
				accessibilityLabel={props.star().name}
				accessibilityHint={props.onTermPress ? "查看术语解释" : undefined}
				onPress={props.onTermPress ? () => props.onTermPress?.({ kind: "star", term: props.star().name }) : undefined}
			>
				{vertical(props.star().name)}
			</Text>
			<If
				when={props.star().brightness}
				else={
					props.noValue === undefined ? undefined : (
						<MissingValue
							noValue={props.noValue}
							label={`${props.star().name}庙旺`}
							testID={`ziwei-star-${props.star().name}-brightness`}
							class={props.scale.blank}
						/>
					)
				}
			>
				<Text class={`text-center text-muted-foreground ${props.scale.mark}`}>{props.star().brightness}</Text>
			</If>
			<If when={props.star().birthSihua}>
				<Mark
					label={props.star().birthSihua!}
					color={ziwei().sihua[props.star().birthSihua!]}
					filled
					scale={props.scale}
				/>
			</If>
			<Each of={[...props.star().selfSihua]} key={(mark) => `${mark.direction}${mark.sihua}`}>
				{(mark) => (
					<Mark
						label={`${mark().direction === "outward" ? "↑" : "↓"}${mark().sihua}`}
						color={ziwei().sihua[mark().sihua]}
						filled={false}
						scale={props.scale}
					/>
				)}
			</Each>
			<If when={props.star().flying}>
				<Mark label={props.star().flying!} color={flyingColor()!} filled scale={props.scale} />
			</If>
			<Each of={props.star().timing} key={(tag) => `${tag.source}${tag.sihua}`}>
				{(tag) => (
					<Mark
						label={`${ZIWEI_TIMING_SOURCE_PREFIX[tag().source]}${tag().sihua}`}
						color={ziwei().sihua[tag().sihua]}
						filled={false}
						scale={props.scale}
					/>
				)}
			</Each>
		</View>
	);
}

function StarColumns(props: {
	stars: () => ZiweiStarChip[];
	scale: Scale;
	onTermPress?: MingliTermPress;
	noValue?: string;
}) {
	return (
		<Each of={props.stars()} key={(star) => star.name}>
			{(star) => <StarColumn star={star} scale={props.scale} onTermPress={props.onTermPress} noValue={props.noValue} />}
		</Each>
	);
}

/** Each 借星 in a column of its own, faded, with a 借 mark under it like a 四化 mark. */
function BorrowedColumns(props: { names: () => readonly string[]; branch: string; scale: Scale }) {
	const theme = MingliTheme();
	const main = () => palette(theme).ziwei.stars.main;
	return (
		<View class="flex-row items-start gap-x-px" testID={`ziwei-borrowed-${props.branch}`}>
			<Each of={[...props.names()]}>
				{(name) => (
					<View class="items-center px-px">
						<Text
							class={`text-center ${props.scale.name.main}`}
							style={{ color: withAlpha(main(), 0.45) }}
							accessibilityLabel={`借${name()}`}
						>
							{vertical(name())}
						</Text>
						<Text class={`mt-px rounded-sm border border-border px-px text-muted-foreground ${props.scale.mark}`}>
							借
						</Text>
					</View>
				)}
			</Each>
		</View>
	);
}

export interface ZiweiPalaceCellProps {
	model: ZiweiPalaceModel;
	/** The compact type scale, for cells under 120pt wide. */
	compact?: boolean;
	onPress?: (branchIndex: number) => void;
	onTermPress?: MingliTermPress;
	/** A star with no 庙旺 draws it blank, and screen readers hear `noValue`; left out, it draws nothing. */
	noValue?: string;
}

function accessibilityLabelOf(model: ZiweiPalaceModel): string {
	const { cell } = model;
	const stars = model.main.map((star) => star.name).join(" ") || "空宫";
	const marks = [cell.isBodyPalace ? "身宫" : "", cell.isLaiyinPalace ? "来因宫" : ""].filter(Boolean).join(" ");
	return [cell.palaceName, `${cell.stem}${cell.branch}`, stars, marks].filter(Boolean).join(" ");
}

export function ZiweiPalaceCell(props: ZiweiPalaceCellProps) {
	const theme = MingliTheme();
	const ziwei = () => palette(theme).ziwei;
	const cell = () => props.model.cell;
	const scale = () => SCALES[props.compact === false ? "regular" : "compact"];
	const border = computed(() => {
		if (props.model.relation === "selected") return "border-2 border-primary";
		return props.model.relation === "related" ? "border-2" : "border border-border";
	});
	return (
		<View
			class={`flex-1 overflow-hidden bg-card p-1 ${border()}`}
			style={{ borderColor: props.model.relation === "related" ? ziwei().relation : undefined }}
			role="button"
			accessibilityLabel={accessibilityLabelOf(props.model)}
			accessibilityState={{ selected: props.model.relation === "selected" }}
			onPress={() => props.onPress?.(cell().branchIndex)}
			testID={`ziwei-palace-${cell().branch}`}
		>
			<View class="min-h-0 flex-1 flex-row flex-wrap content-start items-start gap-x-px gap-y-1 overflow-hidden">
				<StarColumns stars={() => props.model.main} scale={scale()} onTermPress={props.onTermPress} noValue={props.noValue} />
				<If when={props.model.borrowing}>
					<BorrowedColumns
						names={() => props.model.borrowing?.borrowedMainStars ?? []}
						branch={cell().branch}
						scale={scale()}
					/>
				</If>
				<StarColumns stars={() => props.model.auxiliary} scale={scale()} onTermPress={props.onTermPress} noValue={props.noValue} />
				<StarColumns stars={() => props.model.minor} scale={scale()} onTermPress={props.onTermPress} noValue={props.noValue} />
			</View>
			<If when={props.model.supportStars.length > 0}>
				<Text
					class={`text-muted-foreground ${scale().small} line-clamp-1`}
					testID={`ziwei-support-${cell().branch}`}
				>
					{props.model.supportStars.join(" ")}
				</Text>
			</If>
			<View class="flex-row items-end gap-0.5 pt-0.5">
				{/* The side columns take their content width and the palace name takes the rest,
				    so a three-digit 大限 range stays on one line at phone width. */}
				<View class="shrink-0 items-start">
					<Each of={props.model.gods}>
						{(god) => (
							<Text class={`text-muted-foreground ${scale().small}`} >
								{god()}
							</Text>
						)}
					</Each>
					<Text
						class={`text-muted-foreground tabular-nums ${scale().small} line-clamp-1`}
						testID={`ziwei-ages-${cell().branch}`}
					>
						{`${cell().majorPeriodAges.startAge}-${cell().majorPeriodAges.endAge}`}
					</Text>
				</View>
				<View class="min-w-0 flex-1 items-center">
					<Each of={props.model.timingLabels}>
						{(label) => (
							<Text class={`text-muted-foreground ${scale().small}`} >
								{label()}
							</Text>
						)}
					</Each>
					<View class="flex-row items-center">
						<Text class={`font-semibold text-foreground ${scale().palace} line-clamp-1`} >
							{cell().palaceName}
						</Text>
						<If when={cell().isBodyPalace}>
							<Text class={`ml-px rounded-sm bg-primary px-px text-primary-foreground ${scale().mark}`}>身</Text>
						</If>
						<If when={cell().isLaiyinPalace}>
							<Text class={`ml-px rounded-sm bg-muted px-px text-foreground ${scale().mark}`}>因</Text>
						</If>
					</View>
				</View>
				<View class="shrink-0 items-end">
					<If when={props.model.lifecycle}>
						<Text class={`text-foreground ${scale().small}`}>{props.model.lifecycle}</Text>
					</If>
					<Text class={`text-center text-foreground ${scale().stemBranch}`}>
						{`${cell().stem}\n${cell().branch}`}
					</Text>
				</View>
			</View>
		</View>
	);
}
