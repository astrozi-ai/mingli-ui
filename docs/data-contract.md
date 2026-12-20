# 数据契约

mingli-ui 的组件只读 `@iching/<术数>/view` 的视图数据（fortune-algo ADR-0005）。这份表写明每个组件读什么、按哪个版本写的。视图版本升级时，先改这里和对应组件，再改依赖版本。

## 八字（`mingli-ui/bazi`）

按 `@iching/bazi` 0.9.0、`BAZI_PAIPAN_VIEW_VERSION` = 1 编写。

| 组件 | 读的数据 | 字段 |
| --- | --- | --- |
| `BaziPillarTable` | `BaziPaipanSelection` | `columns`（流年、大运、年月日时柱的 `stem`、`branch`、`stemElement`、`branchElement`、`mainStar`、`hiddenStems`、`lifeStage`、`strength`、`naYin`），`shenSha`（每柱最多显示 4 个），`qiyun.ageText`、`qiyun.changeText` |
| `BaziFortuneTable` | `BaziPaipanView` | `birthYear`、`reference.month`、`yearRange`、`table.qiyun.years`、`fortune`（`xiaoyun`、`firstDayunStartYear`、`dayun`）、`years[].ganZhi`、`years[].liuyue`、`glyphs` |
| `BaziPaipan` | 两者 | 同上 |

组件只查表。下面这些是界面状态，不是排盘结果，所以留在组件里：

- 大运行分页：第一页小运加 8 步大运，第二页从第 4 步起 9 步。
- 流月行分页：第一页 1–9 月，第二页 4–12 月。
- 流年窗口：展开的大运那十年；否则选中年在起运前时显示小运年份；否则显示选中年所在大运那十年，超出最后一步大运时按起运岁数往后数十年。
- 展开和翻页状态，换一张盘时重置。

选中年（`selectBaziPaipanYear`）由宿主调用，组件不调用任何运行时函数。

## 出生输入（`mingli-ui/input`）

按 `@iching/core` 0.6.0 的 `@iching/core/calendar` 编写。输入组件不读视图，读宿主传入的历法函数：

| 组件 | 读的数据 | 字段 |
| --- | --- | --- |
| `MobileBirthForm`、`DesktopBirthForm` | `BirthFormCalendar` | `monthsOf(calendar, year)` 返回的 `CalendarMonth[]`（`month`、`isLeap`、`label`、`days`），`shichenOf(hour)` |

`birthInputOf` 输出 `@iching/core/calendar` 的 `BirthInput`。可选年份 1901–2099（`YEAR_RANGE`），起始表单（`START_FORM`）只是滚轮的起点，不是谁的生日。

## 通用图（`mingli-ui/charts`）

这两个图不绑定某个术数，契约定义在本包 `src/charts/types.ts`，数值全部由宿主算好传入。

| 组件 | 读的数据 | 字段 |
| --- | --- | --- |
| `FiveElementChart` | `FiveElementDistributionView` v1 | `items[]`（`element`、`value`、可选 `label`）、可选 `unit`、`max` |
| `AbilityRadarChart` | `RadarChartView` v1 | `axes[]`（`key`、`label`、`value`）、可选 `max`、`rings`、`primaryName`、`series[]`（`id`、`name`、`values`、`tone`） |

组件只做显示上的换算：五行图没给 `label` 时按各项占合计的比例显示百分比，没给 `max` 时纵轴上限取最大值的 1.15 倍；雷达图没给 `rings` 时按 `max` 的四等分画参考环。五行色取 `MingliTheme`，其余颜色用宿主主题 token。

## 紫微（`mingli-ui/ziwei`）

按 `@iching/ziwei` 0.7.0 的 `@iching/ziwei/view` 编写。

| 组件 | 读的数据 | 字段 |
| --- | --- | --- |
| `ZiweiBoard` | `ZiweiBoardView`、`ZiweiBoardCenterView`，可选 `ZiweiSihuaLayerView`、`ZiweiSanheLayerView`、`ZiweiTimingLayerView` | 宫格位置取 `cells[].position`（组件不自带坐标表） |
| `ZiweiPalaceCell` | `ZiweiBoardCell` 加三层 | `stem`、`branch`、`palaceName`、`isBodyPalace`、`isLaiyinPalace`、`majorPeriodAges`、`stars.main` / `auxiliary` / `minor.*`、`twelveGods`；四化层 `selectedFlyingSihua`、`selectedNetwork.squarePalaceIndexes`；三合层 `network.squarePalaceIndexes`、`emptyPalaceBorrowing`；运限层 `palaces[].majorLabel`、`yearlyLabel`、`supportStars[].name`、`sihuaBadges` |
| `ZiweiBoardCenter` | `ZiweiBoardCenterView` | `gender`、`localClock`、`lunar`、`bureau.name`、`lifeMaster`、`bodyMaster`、`birthYearSihua`、`ziYearDouJunBranch`、`majorPeriodDirection` |

两种排盘方式（按 AstroZi 移动端盘面）：

| | 四化盘 `mode="sihua"` | 三合盘 `mode="sanhe"` |
| --- | --- | --- |
| 星曜 | 主星、辅星、煞星、桃花星 | 再加杂曜（`minor.adjective`） |
| 十二神 | 只有长生 | 长生、博士、岁前、将前 |
| 四化标记 | 生年四化、自化（↑ 离心、↓ 向心），选中宫宫干飞化落在哪颗星 | 运限四化标签（生、大、年、月），不显示自化 |
| 运曜 | — | 大限、流年运曜（大陀、年禄等） |
| 借星 | — | 空宫显示「借」和借来的主星 |
| 三方四正 | 选中宫的四正宫描边 | 同左 |

选中哪一宫、按哪个大限和流年是界面状态，归宿主：宿主在用户点宫格（`onPalaceSelect`）后调 `ziweiSihuaLayerView(chart, { palaceIndex })` 或 `ziweiSanheLayerView(chart, { palaceIndex })`，再把结果和 `selectedPalaceIndex` 传回来。组件不调用任何运行时函数。显示用的格式（农历月日写成「四月廿一」）在组件里，不算排盘。

## 类型怎样到达组件

组件源码用 `import type` 引用视图类型。打包时类型被擦掉，所以发布出去的 nshm 运行时不依赖 npm 包。`nsh check` 时 TypeScript 从 nshm 源码所在目录找 `@iching/bazi/view`；nshm 装在 `~/.nsh/nshms` 下时那里没有 `node_modules`，所以宿主要在自己的 `tsconfig.json` 里用 `paths` 指向自己装的 `@iching/bazi`（见 README）。
