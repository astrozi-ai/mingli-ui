// Made-up numbers to show the charts; no chart computed them.
import type { FiveElementDistributionView, RadarChartView } from "mingli-ui/charts";

export const SAMPLE_FIVE_ELEMENTS: FiveElementDistributionView = {
	version: 1,
	unit: "分",
	items: [
		{ element: "木", value: 32 },
		{ element: "火", value: 18 },
		{ element: "土", value: 24 },
		{ element: "金", value: 12 },
		{ element: "水", value: 14 },
	],
};

export const SAMPLE_RADAR: RadarChartView = {
	version: 1,
	max: 100,
	primaryName: "本人",
	axes: [
		{ key: "lead", label: "管理", value: 78 },
		{ key: "coord", label: "协调", value: 64 },
		{ key: "sales", label: "销售", value: 52 },
		{ key: "craft", label: "专业", value: 85 },
		{ key: "create", label: "创意", value: 70 },
		{ key: "exec", label: "执行", value: 60 },
	],
	series: [{ id: "partner", name: "合作者", tone: "水", values: [55, 80, 76, 50, 48, 82] }],
};
