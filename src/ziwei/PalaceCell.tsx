/**
 * One 宫格 of the 紫微 board (ported from AstroZi mobile `PalaceCard`): stars as vertical columns
 * at the top, then a rail with 宫干 / 地支, the palace name with its 运限 labels and 大限 ages,
 * and 长生 (plus 博士 / 岁前 / 将前 in 三合盘). The whole cell is one button that selects the
 * palace; star names report term presses when the host passes `onTermPress`.
 */
import { computed, Text, View } from "nsh";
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

const NAME_CLASS: Record<ZiweiStarChip["tone"], string> = {
	main: "text-[12px] leading-[13px] font-bold",
	auxiliary: "text-[10px] leading-[11px] font-medium",
	malefic: "text-[10px] leading-[11px]",
	romance: "text-[10px] leading-[11px]",
	minor: "text-[9px] leading-[10px]",
};

function SihuaTag(props: { label: string; color: string; filled: boolean }) {
	return (
		<Text
			class="mt-px rounded-sm px-px text-center text-[8px] leading-[10px] font-bold"
			style={{
				color: props.filled ? "#FFFFFF" : props.color,
				backgroundColor: props.filled ? props.color : undefined,
			}}
		>
			{props.label}
		</Text>
	);
}

function StarColumn(props: { star: () => ZiweiStarChip; onTermPress?: MingliTermPress }) {
	const theme = MingliTheme();
	const ziwei = () => palette(theme).ziwei;
	const flyingColor = () => {
		const flying = props.star().flying;
		return flying ? ziwei().sihua[flying] : undefined;
	};
	return (
		<View
			class="items-center rounded-sm px-px"
			style={{ backgroundColor: flyingColor() ? withAlpha(flyingColor()!, 0.18) : undefined }}
			testID={`ziwei-star-${props.star().name}`}
		>
			<Text
				class={`text-center ${NAME_CLASS[props.star().tone]}`}
				style={{ color: starColor(ziwei(), props.star()) }}
				role={props.onTermPress ? "button" : undefined}
				accessibilityLabel={props.star().name}
				accessibilityHint={props.onTermPress ? "查看术语解释" : undefined}
				onPress={props.onTermPress ? () => props.onTermPress?.({ kind: "star", term: props.star().name }) : undefined}
			>
				{vertical(props.star().name)}
			</Text>
			<If when={props.star().brightness}>
				<Text class="text-center text-[8px] leading-[10px] text-muted-foreground">{props.star().brightness}</Text>
			</If>
			<If when={props.star().birthSihua}>
				<SihuaTag label={props.star().birthSihua!} color={ziwei().sihua[props.star().birthSihua!]} filled />
			</If>
			<Each of={[...props.star().selfSihua]} key={(mark) => `${mark.direction}${mark.sihua}`}>
				{(mark) => (
					<SihuaTag
						label={`${mark().direction === "outward" ? "↑" : "↓"}${mark().sihua}`}
						color={ziwei().sihua[mark().sihua]}
						filled={false}
					/>
				)}
			</Each>
			<If when={props.star().flying}>
				<SihuaTag label={props.star().flying!} color={flyingColor()!} filled />
			</If>
			<Each of={props.star().timing} key={(tag) => `${tag.source}${tag.sihua}`}>
				{(tag) => (
					<SihuaTag
						label={`${ZIWEI_TIMING_SOURCE_PREFIX[tag().source]}${tag().sihua}`}
						color={ziwei().sihua[tag().sihua]}
						filled={false}
					/>
				)}
			</Each>
		</View>
	);
}

function StarRow(props: { stars: () => ZiweiStarChip[]; onTermPress?: MingliTermPress }) {
	return (
		<Each of={props.stars()} key={(star) => star.name}>
			{(star) => <StarColumn star={star} onTermPress={props.onTermPress} />}
		</Each>
	);
}

export interface ZiweiPalaceCellProps {
	model: ZiweiPalaceModel;
	onPress?: (branchIndex: number) => void;
	onTermPress?: MingliTermPress;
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
	const border = computed(() => {
		if (props.model.relation === "selected") return "border-2 border-primary";
		return props.model.relation === "related" ? "border-2" : "border border-border";
	});
	return (
		<View
			class={`flex-1 overflow-hidden bg-card p-0.5 ${border()}`}
			style={{
				borderColor: props.model.relation === "related" ? ziwei().relation : undefined,
			}}
			role="button"
			accessibilityLabel={accessibilityLabelOf(props.model)}
			accessibilityState={{ selected: props.model.relation === "selected" }}
			onPress={() => props.onPress?.(cell().branchIndex)}
			testID={`ziwei-palace-${cell().branch}`}
		>
			<View class="flex-1 flex-row flex-wrap content-start items-start gap-x-px">
				<StarRow stars={() => props.model.main} onTermPress={props.onTermPress} />
				<If when={props.model.borrowing}>
					<View class="items-center" testID={`ziwei-borrowed-${cell().branch}`}>
						<Text class="rounded-sm bg-muted px-px text-[8px] leading-[10px] text-muted-foreground">借</Text>
						<Each of={[...(props.model.borrowing?.borrowedMainStars ?? [])]}>
							{(name) => (
								<Text
									class="text-center text-[10px] leading-[11px]"
									style={{ color: withAlpha(ziwei().stars.main, 0.5) }}
								>
									{vertical(name())}
								</Text>
							)}
						</Each>
					</View>
				</If>
				<StarRow stars={() => props.model.auxiliary} onTermPress={props.onTermPress} />
				<StarRow stars={() => props.model.minor} onTermPress={props.onTermPress} />
			</View>
			<If when={props.model.supportStars.length > 0}>
				<Text class="text-[8px] leading-[10px] text-muted-foreground" testID={`ziwei-support-${cell().branch}`}>
					{props.model.supportStars.join(" ")}
				</Text>
			</If>
			<View class="flex-row items-end justify-between">
				<Text class="text-[10px] leading-[11px] text-foreground">{`${cell().stem}\n${cell().branch}`}</Text>
				<View class="items-center">
					<Each of={props.model.timingLabels}>
						{(label) => <Text class="text-[8px] leading-[10px] text-muted-foreground">{label()}</Text>}
					</Each>
					<View class="flex-row items-center">
						<Text class="text-[11px] leading-[13px] font-semibold text-foreground">{cell().palaceName}</Text>
						<If when={cell().isBodyPalace}>
							<Text class="ml-px rounded-sm bg-primary px-px text-[8px] leading-[10px] text-primary-foreground">身</Text>
						</If>
						<If when={cell().isLaiyinPalace}>
							<Text class="ml-px rounded-sm bg-muted px-px text-[8px] leading-[10px] text-foreground">因</Text>
						</If>
					</View>
					<Text class="text-[8px] leading-[10px] text-muted-foreground">
						{`${cell().majorPeriodAges.startAge}–${cell().majorPeriodAges.endAge}`}
					</Text>
				</View>
				<View class="items-end">
					<Each of={props.model.gods}>
						{(god) => <Text class="text-[8px] leading-[10px] text-muted-foreground">{god()}</Text>}
					</Each>
					<If when={props.model.lifecycle}>
						<Text class="text-[9px] leading-[11px] text-foreground">{props.model.lifecycle}</Text>
					</If>
				</View>
			</View>
		</View>
	);
}
