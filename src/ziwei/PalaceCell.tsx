/**
 * One 宫格 of the 紫微 board, in three fixed bands so nothing is drawn over anything else:
 * - Stars: 主星, then 借星 (三合盘, empty palaces), 辅星 / 煞星 / 桃花星 and 杂曜 (三合盘), each a
 *   vertical column with its 庙旺 and 四化 marks under it. Its height is reported, so the board can
 *   grow until the fullest palace fits.
 * - 运曜 (三合盘): one line, cut short with an ellipsis.
 * - The host's notes, one line each.
 * - The bottom rail, left to right: the 流月, 博士 / 岁前 / 将前 (三合盘) over the 大限 ages; the 运限 labels
 *   over the palace name and its 身 / 因 marks, centered; 长生 over 宫干 / 地支.
 * The whole cell is one button that selects the palace; star names report term presses when the
 * host passes `onTermPress`.
 */
import { type Bounds, computed, type JSX, Text, View } from "nsh";
import { MissingValue } from "../missing-value";
import { cellPress } from "../press";
import type { MingliTermPress } from "../terms";
import { MingliText } from "../text";
import { MingliTheme, type MingliZiweiPalette, palette, withAlpha } from "../theme";
import type { ZiweiPalacePart } from "./measures";
import { ZIWEI_TIMING_SOURCE_PREFIX, type ZiweiPalaceModel, type ZiweiStarChip } from "./palace-model";

/** Star characters stacked top to bottom, as on a paper 盘. */
function vertical(text: string): string {
	return Array.from(text).join("\n");
}

/** Text of the board: in the host's script, and at one size, because a palace cannot grow with it. */
function CellText(props: {
	class: string;
	color?: string;
	fill?: string;
	testID?: string;
	children: string;
}): JSX.Element {
	const say = MingliText();
	return (
		<Text
			allowFontScaling={false}
			class={props.class}
			style={{ color: props.color, backgroundColor: props.fill }}
			testID={props.testID}
		>
			{say(props.children)}
		</Text>
	);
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
			minor: "text-[10px] leading-[11px]",
		},
		mark: "text-[9px] leading-[11px]",
		blank: "h-[11px] w-px",
		small: "text-[9px] leading-[11px]",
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
		mark: "text-[9.5px] leading-[12px]",
		blank: "h-[12px] w-px",
		small: "text-[9.5px] leading-[12px]",
		palace: "text-[13px] leading-[15px]",
		stemBranch: "text-[11.5px] leading-[13px]",
	},
};

function Mark(props: { label: string; color: string; filled: boolean; scale: Scale }) {
	return (
		<CellText
			class={`mt-px rounded-sm px-px text-center font-bold ${props.scale.mark}`}
			color={props.filled ? readableOn(props.color) : props.color}
			fill={props.filled ? props.color : undefined}
		>
			{props.label}
		</CellText>
	);
}

interface StarColumnProps {
	star: () => ZiweiStarChip;
	scale: Scale;
	onTermPress?: MingliTermPress;
	noValue?: string;
	onFrame?: (star: string, frame: Bounds) => void;
}

function StarColumn(props: StarColumnProps) {
	const theme = MingliTheme();
	const say = MingliText();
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
			onLayout={({ bounds }) => props.onFrame?.(props.star().name, bounds)}
		>
			<Text
				allowFontScaling={false}
				class={`text-center ${props.scale.name[props.star().tone]}`}
				style={{ color: starColor(ziwei(), props.star()) }}
				role={props.onTermPress ? "button" : undefined}
				accessibilityLabel={say(props.star().name)}
				accessibilityHint={props.onTermPress ? say("查看术语解释") : undefined}
				onPress={props.onTermPress ? () => props.onTermPress?.({ kind: "star", term: props.star().name }) : undefined}
			>
				{vertical(say(props.star().name))}
			</Text>
			<If
				when={props.star().brightness}
				else={
					props.noValue === undefined ? undefined : (
						<MissingValue
							noValue={props.noValue}
							label={say(`${props.star().name}庙旺`)}
							testID={`ziwei-star-${props.star().name}-brightness`}
							class={props.scale.blank}
						/>
					)
				}
			>
				<CellText class={`text-center text-muted-foreground ${props.scale.mark}`}>{props.star().brightness!}</CellText>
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
	onFrame?: (star: string, frame: Bounds) => void;
}) {
	return (
		<Each of={props.stars()} key={(star) => star.name}>
			{(star) => (
				<StarColumn
					star={star}
					scale={props.scale}
					onTermPress={props.onTermPress}
					noValue={props.noValue}
					onFrame={props.onFrame}
				/>
			)}
		</Each>
	);
}

/** Each 借星 in a column of its own, faded, with a 借 mark under it like a 四化 mark. */
function BorrowedColumns(props: { names: () => readonly string[]; branch: string; scale: Scale }) {
	const theme = MingliTheme();
	const say = MingliText();
	const main = () => palette(theme).ziwei.stars.main;
	return (
		<View class="flex-row items-start gap-x-px" testID={`ziwei-borrowed-${props.branch}`}>
			<Each of={[...props.names()]}>
				{(name) => (
					<View class="items-center px-px">
						<Text
							allowFontScaling={false}
							class={`text-center ${props.scale.name.main}`}
							style={{ color: withAlpha(main(), 0.45) }}
							accessibilityLabel={say(`借${name()}`)}
						>
							{vertical(say(name()))}
						</Text>
						<CellText class={`mt-px rounded-sm border border-border px-px text-muted-foreground ${props.scale.mark}`}>
							借
						</CellText>
					</View>
				)}
			</Each>
		</View>
	);
}

/** The bottom rail. Its side columns take their content's width and the palace name takes the rest. */
function Foot(props: { model: ZiweiPalaceModel; scale: Scale }) {
	const cell = () => props.model.cell;
	const small = () => props.scale.small;
	return (
		<View class="flex-row items-end gap-0.5 pt-0.5">
			<View class="shrink-0 items-start">
				<If when={props.model.month}>{(month) => <MonthLabel month={month} scale={props.scale} />}</If>
				<Each of={props.model.gods}>
					{(god) => <CellText class={`text-muted-foreground ${small()}`}>{god()}</CellText>}
				</Each>
				<CellText
					class={`text-muted-foreground tabular-nums ${small()} line-clamp-1`}
					testID={`ziwei-ages-${cell().branch}`}
				>
					{`${cell().majorPeriodAges.startAge}-${cell().majorPeriodAges.endAge}`}
				</CellText>
			</View>
			<View class="min-w-0 flex-1 items-center">
				<Each of={props.model.timingLabels}>
					{(label) => <CellText class={`text-muted-foreground ${small()}`}>{label()}</CellText>}
				</Each>
				<View class="flex-row items-center">
					<CellText class={`font-semibold text-foreground ${props.scale.palace} line-clamp-1`}>
						{cell().palaceName}
					</CellText>
					<If when={cell().isBodyPalace}>
						<CellText class={`ml-px rounded-sm bg-primary px-px text-primary-foreground ${props.scale.mark}`}>身</CellText>
					</If>
					<If when={cell().isLaiyinPalace}>
						<CellText class={`ml-px rounded-sm bg-muted px-px text-foreground ${props.scale.mark}`}>因</CellText>
					</If>
				</View>
			</View>
			<View class="shrink-0 items-end">
				<If when={props.model.lifecycle}>
					<CellText class={`text-foreground ${small()}`}>{props.model.lifecycle!}</CellText>
				</If>
				<CellText class={`text-center text-foreground ${props.scale.stemBranch}`}>
					{`${cell().stem}\n${cell().branch}`}
				</CellText>
			</View>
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
	/** The host's lines above the foot. */
	notes?: readonly string[];
	/** Where a star came to stand, inside the palace's padding. */
	onStarFrame?: (star: string, frame: Bounds) => void;
	/** The height of the stars, or of all that is below them. */
	onPartHeight?: (part: ZiweiPalacePart, height: number) => void;
}

const TIMING_NAMES = { birth: "生年", major: "大限", yearly: "流年", monthly: "流月" } as const;

/** 「太阳旺 生年禄 自化权」: a star with all that is drawn on it. */
function spokenStar(star: ZiweiStarChip): string {
	return [
		`${star.name}${star.brightness ?? ""}`,
		star.birthSihua ? `生年${star.birthSihua}` : "",
		...star.selfSihua.map((mark) => `${mark.direction === "outward" ? "离心" : "向心"}自化${mark.sihua}`),
		star.flying ? `飞化${star.flying}` : "",
		...star.timing.map((tag) => `${TIMING_NAMES[tag.source]}${tag.sihua}`),
	]
		.filter(Boolean)
		.join(" ");
}

/** Everything a palace shows, for a screen reader: the palace is one button, so its label says it all. */
export function spokenZiweiPalace(model: ZiweiPalaceModel, notes: readonly string[] = []): string {
	const { cell } = model;
	const stars = [...model.main, ...model.auxiliary, ...model.minor].map(spokenStar);
	const { startAge, endAge } = cell.majorPeriodAges;
	return [
		`${cell.palaceName} ${cell.stem}${cell.branch}`,
		model.main.length === 0 ? "空宫" : "",
		model.borrowing ? `借${model.borrowing.borrowedMainStars.join(" ")}` : "",
		...stars,
		...model.supportStars,
		cell.isBodyPalace ? "身宫" : "",
		cell.isLaiyinPalace ? "来因宫" : "",
		model.lifecycle ?? "",
		...model.gods,
		...model.timingLabels,
		model.month?.label ?? "",
		...notes,
		`大限${startAge}到${endAge}岁`,
	]
		.filter(Boolean)
		.join("，");
}

/** The 流月 that falls here; the picked one is filled. */
function MonthLabel(props: { month: () => NonNullable<ZiweiPalaceModel["month"]>; scale: Scale }) {
	const look = () => (props.month().isPicked ? "bg-primary text-primary-foreground" : "bg-muted text-foreground");
	return <CellText class={`rounded-sm px-px ${props.scale.small} ${look()}`}>{props.month().label}</CellText>;
}

export function ZiweiPalaceCell(props: ZiweiPalaceCellProps) {
	const theme = MingliTheme();
	const ziwei = () => palette(theme).ziwei;
	const cell = () => props.model.cell;
	const scale = () => SCALES[props.compact === false ? "regular" : "compact"];
	const say = MingliText();
	// Border and padding add up to `PALACE_INSET`, so nothing moves when a palace is selected.
	const border = computed(() => {
		if (props.model.relation === "selected") return "border-2 border-primary p-[3px]";
		return props.model.relation === "related" ? "border-2 p-[3px]" : "border border-border p-1";
	});
	return (
		<View
			class={`flex-1 justify-between overflow-hidden bg-card ${cellPress.class} ${border()}`}
			{...cellPress.host}
			style={{ borderColor: props.model.relation === "related" ? ziwei().relation : undefined }}
			role="button"
			accessibilityLabel={say(spokenZiweiPalace(props.model, props.notes))}
			accessibilityState={{ selected: props.model.relation === "selected" }}
			onPress={() => props.onPress?.(cell().branchIndex)}
			testID={`ziwei-palace-${cell().branch}`}
		>
			<View
				class="shrink-0 flex-row flex-wrap content-start items-start gap-x-px gap-y-1"
				onLayout={({ bounds }) => props.onPartHeight?.("stars", bounds.size.height)}
			>
				<StarColumns
					stars={() => props.model.main}
					scale={scale()}
					onTermPress={props.onTermPress}
					noValue={props.noValue}
					onFrame={props.onStarFrame}
				/>
				<If when={props.model.borrowing}>
					<BorrowedColumns
						names={() => props.model.borrowing?.borrowedMainStars ?? []}
						branch={cell().branch}
						scale={scale()}
					/>
				</If>
				<StarColumns
					stars={() => props.model.auxiliary}
					scale={scale()}
					onTermPress={props.onTermPress}
					noValue={props.noValue}
					onFrame={props.onStarFrame}
				/>
				<StarColumns stars={() => props.model.minor} scale={scale()} onTermPress={props.onTermPress} noValue={props.noValue} />
			</View>
			<View class="shrink-0" onLayout={({ bounds }) => props.onPartHeight?.("foot", bounds.size.height)}>
				<If when={props.model.supportStars.length > 0}>
					<CellText class={`text-muted-foreground ${scale().small}`} testID={`ziwei-support-${cell().branch}`}>
						{props.model.supportStars.join(" ")}
					</CellText>
				</If>
				<Each of={props.notes ?? []}>
					{(note) => <CellText class={`text-foreground tabular-nums ${scale().small}`}>{note()}</CellText>}
				</Each>
				<Foot model={props.model} scale={scale()} />
			</View>
		</View>
	);
}
