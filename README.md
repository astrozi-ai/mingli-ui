# mingli-ui

命理排盘组件，给 [nsh](https://github.com/longbridge/nsh)（0.10.1 及以上）应用用的 TSX nshm。

组件只画盘、不算盘：数据是 `@iching/<术数>/view` 的视图对象，由宿主应用算好传进来。组件里没有排盘算法，也没有干支、五行表。

| 入口 | 内容 | 数据 |
| --- | --- | --- |
| `mingli-ui` | 主题（五行色）、术语回调类型、页头 `Header`（桌面和网页用；手机用系统自带的） | — |
| `mingli-ui/input` | 出生时刻输入：手机用滚轮（`MobileBirthForm`），桌面用输入框（`DesktopBirthForm`），以及组成它们的滚轮、数字栏、二选一、开关行 | 宿主传入 `@iching/core/calendar` 的 `monthsOf`、`shichenOf` |
| `mingli-ui/bazi` | 八字排盘表、大运/流年/流月表、两者组合的排盘页 | `@iching/bazi/view` 的 `BaziPaipanView` v1 |
| `mingli-ui/ziwei` | 紫微十二宫盘，四化盘和三合盘两种方式 | `@iching/ziwei/view`（0.7.0）的盘面、盘心和四化/三合/运限层 |
| `mingli-ui/charts` | 五行分布图、能力雷达图（`nsh/base/plot`） | 本包的 `FiveElementDistributionView` v1、`RadarChartView` v1，数值由宿主算好 |

干支作用会在后续版本加入。

## 在应用里使用

```sh
nsh add github:astrozi-ai/mingli-ui@v0.3.0   # 打 tag 之后
```

```tsx
import { computed, signal } from "nsh";
import { BaziPaipan } from "mingli-ui/bazi";
import type { BaziPaipanView } from "@iching/bazi/view";
// 宿主自己打包的 selectBaziPaipanYear（见下文）
import { selectBaziPaipanYear } from "./vendor/bazi-select.js";

export function Chart(props: { view: BaziPaipanView }) {
	const year = signal(props.view.reference.year);
	const selection = computed(() => selectBaziPaipanYear(props.view, year()));
	return (
		<BaziPaipan
			view={props.view}
			selectedYear={year()}
			selection={selection()}
			onYearSelect={year.set}
			onTermPress={(term) => console.log(term.kind, term.term)}
		/>
	);
}
```

- **视图和选中年由宿主提供。** `selection` 是 `selectBaziPaipanYear(view, year)` 的结果。nsh 应用不能直接 import npm 包，宿主可以把这个函数打包成一个本地文件（示例应用就是这样做的，见 `scripts/prepare-example.ts`），或者从服务端拿视图和选中年。
- **出生输入的历法归宿主。** `MobileBirthForm`、`DesktopBirthForm` 收 `calendar`（`BirthFormCalendar`），即宿主打包好的 `@iching/core/calendar` 的 `monthsOf` 和 `shichenOf`：一年有哪几个月（含闰月）、每月几天、每个钟点是哪个时辰都由它给，组件自己不算历法。表单状态是 `BirthForm`，改动后用 `normalizeForm(form, calendar)` 收回到历法范围内，齐全后 `birthInputOf(form)` 得到排盘输入。示例应用在 `scripts/prepare-example.ts` 里把这两个函数打包成 `example/vendor/calendar.js`。
- **术语解释归宿主。** 传了 `onTermPress`，天干、地支、十神、星运、旺衰和表头就可以点，组件只报告点了哪个术语；解释的文字、语言和弹层都在宿主里。整个格子都能点。宿主只解释一部分术语时传 `explainsTerm`，其余格子就不是按钮。
- **繁体。** 盘上的字和读屏文字默认是简体。宿主用 `MingliText.Provider` 给一个转换函数，全部文字都经过它；`onTermPress` 报告的术语仍是简体原文。转换函数可以读 signal，切换语言时盘会跟着变。
- **年份可以分段算。** 一生的流年一次算完较慢时，宿主可以每次只给一步大运的 `view`，并把 `chart` 设成这张盘本身，翻页和展开就不会随 `view` 更换而重置。
- **主题。** 底色、边框、正文和选中色用宿主 nsh 主题的 token（`bg-card`、`border-border`、`text-foreground`、`primary` 等），跟着宿主的明暗切换。五行色、五行底色深浅（`tint`）和「更多」翻页格的颜色用 `MingliTheme.Provider` 换。默认值是 AstroZi 墨韵：五行按五方正色（土杏黄、金银白），暗色配夜蓝底；示例 App 的 `nsh.json` `"theme"` 给了一份墨韵宿主主题（宣纸白 / 夜蓝底，明色主色品牌紫，暗色主色金黄）可以照抄。
- **紫微盘。** `ZiweiBoard` 收 `board`、`center` 和 `mode`（`"sihua"` 或 `"sanhe"`）。用户点宫格时组件调 `onPalaceSelect(branchIndex)`，宿主算出这一宫的四化层或三合层（`ziweiSihuaLayerView` / `ziweiSanheLayerView`）再传回来；`timing` 传运限层，盘上就有大限、流年宫名、运曜和运限四化。盘按宿主给的宽度定尺寸：手机（不到 520pt）铺满宽度、高度取窗口的 72%（480 到 600pt），最满的宫放不下时整盘再加高，星曜不会被裁掉；桌面是正方形，最宽 720pt、不超过窗口高度。桌面上建议左半屏放盘、右半屏放 Agent 对话或作业区，示例 App 就这样摆。宫格从上到下互不压盖：星曜、运曜、宿主的附注（`palaceNotes`，如落在这一宫的流年）、底部左中右三栏（流月、十二神和大限岁数 / 运限名和宫名 / 长生和干支）。四化盘另画自化飞线：向心是穿过盘心的虚线，离心是从星到宫外沿的实线。三合盘在 `selectedPalaceIndex` 为 `null` 时按传入那一层的三方四正画，可以一打开就从命宫看。盘上的字不随系统字号放大，读屏把每一宫读成一句话。
- **类型检查。** 组件源码只 `import type` 视图类型，打包时类型被擦掉，运行时不需要 npm 包。但 `nsh check` 要能找到这些类型：宿主装 `@iching/bazi`、`@iching/ziwei` 作开发依赖，并在 `tsconfig.json` 里加 `paths`（如 `"@iching/bazi/view": ["./node_modules/@iching/bazi/dist/view/index.d.ts"]`，紫微同理，同时保留 `.nsh/tsconfig.json` 里的 `nsh` 路径）。

数据契约（每个组件读哪个视图、哪个版本）见 [docs/data-contract.md](docs/data-contract.md)。

## gen-ui catalog

`catalog/catalog.json` 把盘面注册成 A2UI catalog `astrozi-ai/mingli-ui/mingli/v1`，供 [gen-ui](https://github.com/aimpact-inc/gen-ui) 当生成式 UI 渲染。五个组件都是 Host-bound：数据只来自绑定到 `snapshot` 的快照，模型只写标题（`ZiweiBoard` 另有 `mode`）。

| 组件 | 绑定的快照 |
| --- | --- |
| `BaziPillarTable` | `@iching/bazi/view` 的 `BaziPaipanSelection` |
| `BaziFortuneTable` | `BaziPaipanView` v1，标出 `reference.year` |
| `ZiweiBoard` | `{ board, center, selectedPalaceIndex, sihua, sanhe, timing }`（`@iching/ziwei/view`） |
| `FiveElementChart` | `FiveElementDistributionView` v1，五行各一项 |
| `AbilityRadarChart` | `RadarChartView` v1，每个系列每轴一个值 |

- Host 端的适配器在 `src/catalog/index.ts`（`MINGLI_ADAPTERS`）：每个组件的封闭快照校验、块状态、证据数字和表格投影。这个入口不引 nsh，Node、Bun、workerd 都能跑。
- NSH 实现在 `catalog/nsh/catalog.tsx`（`mingliCatalog(strings)`，`strings` 是应用给 gen-ui 的 `StandardStrings`）。缺的值（没有大运的柱、没有庙旺的星）按 gen-ui 的规则画成空白，读屏读 `strings.noValue`；直接用组件时不传 `noValue`，画法不变。gen-ui 还不能当 nshm 用，所以它从 `catalog/fetch-gen-ui.sh` 拉下来的检出里按相对路径 import gen-ui；`catalog/gen-ui.json` 用完整 commit 钉住版本。

## 开发

需要 [Bun](https://bun.sh) 1.5（版本以 `package.json` 的 `packageManager` 为准）和 nsh 0.10.1。

```sh
bun install
bun run prepare-example   # 生成示例数据（虚构的出生信息），打包 selectBaziPaipanYear 和出生输入用的历法函数
sh catalog/fetch-gen-ui.sh                # 拉钉住的 gen-ui（示例的 gen-ui 页面和 catalog 测试要用）
node --test catalog/node/*.test.ts        # catalog 检查、Host 注册和准入（Node 24）
cd example
nsh check
nsh test                  # 含 GenUi.tsx：每个 catalog 组件经 gen-ui 渲染
nsh run                   # 看组件示例（App.tsx）
nsh run GenUi.tsx         # 看 catalog 画廊：每个组件经 gen-ui 渲染
```

## 发布

npm 包 `@iching/mingli-ui` 只带 `src`、`nsh.json`、README 和 LICENSE。`package.json` 和 `nsh.json` 的版本号要一致（CI 会检查）。在仓库根目录、登录了有 `@iching` 发布权限的 npm 账号后：

```sh
npm pack --dry-run   # 看一眼要发的文件
npm publish
```

## 许可

Apache-2.0
