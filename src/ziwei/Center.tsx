/**
 * 盘心 (中宫): the facts of `ZiweiBoardCenterView`, laid out as label and value lines. Dates are
 * formatted for display only (农历 month and day names); nothing is computed.
 */
import type { ZiweiBoardCenterView } from "@iching/ziwei/view";
import { Text, View } from "nsh";
import type { MingliTerm, MingliTermPress } from "../terms";
import { MingliText } from "../text";
import { type MingliSihua, MingliTheme, palette } from "../theme";

const MONTH_NAMES = ["正", "二", "三", "四", "五", "六", "七", "八", "九", "十", "冬", "腊"];
const DAY_DIGITS = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];

/** 农历日 as written on a calendar: 初一 … 初十, 十一 … 二十, 廿一 … 三十. */
export function lunarDayName(day: number): string {
	if (day <= 10) return `初${DAY_DIGITS[day]}`;
	if (day < 20) return `十${DAY_DIGITS[day - 10]}`;
	if (day === 20) return "二十";
	if (day < 30) return `廿${DAY_DIGITS[day - 20]}`;
	return "三十";
}

function pad(value: number): string {
	return String(value).padStart(2, "0");
}

/** The center's lines, top to bottom. */
export function buildZiweiCenterLines(center: ZiweiBoardCenterView): { label: string; value: string; term?: MingliTerm }[] {
	const { localClock: clock, lunar, birthYearSihua: sihua } = center;
	return [
		{ label: "性别", value: center.gender === "male" ? "男" : "女" },
		{
			label: "阳历",
			value: `${clock.year}-${pad(clock.month)}-${pad(clock.day)} ${pad(clock.hour)}:${pad(clock.minute)}`,
		},
		{
			label: "农历",
			value: `${lunar.yearStem}${lunar.yearBranch}年 ${lunar.isLeapMonth ? "闰" : ""}${MONTH_NAMES[lunar.month - 1]}月${lunarDayName(lunar.day)} ${lunar.hourBranch}时`,
		},
		{ label: "五行局", value: center.bureau.name, term: { kind: "rowHeading", term: center.bureau.name } },
		{ label: "命主", value: center.lifeMaster, term: { kind: "star", term: center.lifeMaster } },
		{ label: "身主", value: center.bodyMaster, term: { kind: "star", term: center.bodyMaster } },
		{
			label: "生年四化",
			value: `${sihua.stem}：${sihua.lu}禄 ${sihua.quan}权 ${sihua.ke}科 ${sihua.ji}忌`,
		},
		{ label: "子年斗君", value: center.ziYearDouJunBranch },
		{ label: "大限", value: center.majorPeriodDirection === "clockwise" ? "顺行" : "逆行" },
	];
}

function SihuaChips(props: { center: ZiweiBoardCenterView; text: string }) {
	const theme = MingliTheme();
	const say = MingliText();
	const sihua = () => palette(theme).ziwei.sihua;
	const items = (): { star: string; sihua: MingliSihua }[] => {
		const { lu, quan, ke, ji } = props.center.birthYearSihua;
		return [
			{ star: lu, sihua: "禄" },
			{ star: quan, sihua: "权" },
			{ star: ke, sihua: "科" },
			{ star: ji, sihua: "忌" },
		];
	};
	return (
		<View class="min-w-0 flex-1 flex-row flex-wrap items-center gap-x-1.5">
			<Text allowFontScaling={false} class={`text-foreground ${props.text}`}>{say(`${props.center.birthYearSihua.stem}：`)}</Text>
			<Each of={items()} key={(item) => item.sihua}>
				{(item) => (
					<Text allowFontScaling={false} class={`text-foreground ${props.text}`}>
						{say(item().star)}
						<Text class="font-bold" style={{ color: sihua()[item().sihua] }}>
							{say(item().sihua)}
						</Text>
					</Text>
				)}
			</Each>
		</View>
	);
}

export function ZiweiBoardCenter(props: {
	center: ZiweiBoardCenterView;
	/** The compact type scale, for a phone-width board. */
	compact?: boolean;
	onTermPress?: MingliTermPress;
	class?: string;
}) {
	const say = MingliText();
	const text = () => (props.compact === false ? "text-[12.5px] leading-[19px]" : "text-[10.5px] leading-[15px]");
	const labelWidth = () => (props.compact === false ? "w-[68px]" : "w-[54px]");
	return (
		<View
			class={`flex-1 justify-center gap-0.5 bg-muted/40 ${props.compact === false ? "px-4 py-2" : "px-2 py-1"} ${props.class ?? ""}`}
			testID="ziwei-center"
		>
			<Each of={buildZiweiCenterLines(props.center)} key={(line) => line.label}>
				{(line) => (
					<View class="flex-row items-start">
						<Text allowFontScaling={false} class={`shrink-0 text-muted-foreground ${labelWidth()} ${text()}`}>{say(line().label)}</Text>
						{line().label === "生年四化" ? (
							<SihuaChips center={props.center} text={text()} />
						) : (
							<Text
								allowFontScaling={false}
								class={`min-w-0 flex-1 text-foreground ${text()}`}
								role={line().term && props.onTermPress ? "button" : undefined}
								onPress={
									line().term && props.onTermPress ? () => props.onTermPress?.(line().term!) : undefined
								}
							>
								{say(line().value)}
							</Text>
						)}
					</View>
				)}
			</Each>
		</View>
	);
}
