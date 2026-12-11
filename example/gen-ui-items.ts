// The gen-ui gallery's blocks (GenUi.tsx) and the app's gen-ui strings, shared with its tests.
import type { StandardStrings } from "../catalog/.gen-ui/catalogs/standard/nsh/index.ts";
import type { MingliComponent } from "../src/catalog/index.ts";

export const STRINGS: StandardStrings = {
	noValue: "无值",
	aiInterpretation: "AI 解读",
	dataAsOf: (asOf) => `数据截至 ${asOf}`,
	status: { ready: "就绪", partial: "部分", empty: "无数据", degraded: "部分缺失", failed: "失败" },
	blockFailed: "这一块没能载入",
	blockDegraded: "部分数据缺失",
	retry: "重试",
	cancel: "取消",
	upgradeRequired: "请更新应用后查看",
};

export interface GalleryItem {
	readonly component: MingliComponent;
	readonly props: Readonly<Record<string, unknown>>;
	readonly status: "ready" | "degraded" | "failed";
}

const ready = (component: MingliComponent, props: Record<string, unknown> = {}): GalleryItem => ({
	component,
	props: { title: `${component} 标题`, ...props },
	status: "ready",
});

export const ITEMS: Readonly<Record<string, GalleryItem>> = {
	pillars: ready("BaziPillarTable"),
	pillars_birth_year: ready("BaziPillarTable"),
	fortune: ready("BaziFortuneTable"),
	ziwei_sihua: ready("ZiweiBoard", { mode: "sihua" }),
	ziwei_sanhe: ready("ZiweiBoard", { mode: "sanhe" }),
	elements: ready("FiveElementChart"),
	radar: ready("AbilityRadarChart"),
	elements_degraded: { ...ready("FiveElementChart"), status: "degraded" },
	elements_failed: { ...ready("FiveElementChart"), status: "failed" },
};
