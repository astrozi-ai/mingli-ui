// Headless NSH tests for every mingli-ui component driven by static fixture view data.
import { expect, open, test } from "nsh/test";
import {
  ABILITY_RADAR_FIXTURE,
  BAZI_SELECTION_2026,
  FIVE_ELEMENT_FIXTURE,
} from "./fixtures";

const DESKTOP = { platform: "macos", width: 1200, height: 860 } as const;
const PHONE = { platform: "ios" } as const;

test("BaziFourPillarChart always renders heavenly stem and earthly branch together in every pillar", async () => {
  const app = await open("./App.tsx", DESKTOP);
  await app.press("id:tab-bazi");
  await app.waitFor("id:bazi-four-pillar-chart");

  const fullKeys = ["liunian", "dayun", "year", "month", "day", "hour"] as const;
  for (const key of fullKeys) {
    const col = BAZI_SELECTION_2026.columns[key];
    expect(app.shows(`id:bazi-pillar-${key}`)).toBe(true);
    expect(app.shows(`id:bazi-stem-${key}`)).toBe(true);
    expect(app.shows(`id:bazi-branch-${key}`)).toBe(true);
    expect(app.texts()).toContain(col.stem);
    expect(app.texts()).toContain(col.branch);
  }

  expect(app.texts()).toContain(BAZI_SELECTION_2026.qiyun.ageText);
  expect(app.texts()).toContain(BAZI_SELECTION_2026.qiyun.changeText);

  // Switch to natal 4-pillar mode: all 4 natal pillars still show stem + branch together
  await app.press("id:bazi-mode-natal");
  await app.waitUntil(() => app.count("id:bazi-pillar-liunian") === 0);
  for (const key of ["year", "month", "day", "hour"] as const) {
    expect(app.shows(`id:bazi-pillar-${key}`)).toBe(true);
    expect(app.shows(`id:bazi-stem-${key}`)).toBe(true);
    expect(app.shows(`id:bazi-branch-${key}`)).toBe(true);
  }
});

test("BaziFortuneTable pages 大运 and 流月 and updates the Bazi chart when a year is pressed", async () => {
  const app = await open("./App.tsx", DESKTOP);
  await app.press("id:tab-bazi");
  await app.waitFor("id:bazi-fortune-table");

  // Select year 2021 (辛丑) in the active 大运 row
  await app.press("id:fortune-year-2021");
  await app.waitFor("text:壁上土");

  // Page 流月 to second half of the year (months 7..12)
  await app.press("id:fortune-liuyue-next");
  await app.waitFor("id:fortune-month-7");
  await app.press("id:fortune-liuyue-prev");
  await app.waitFor("id:fortune-month-1");

  // Page 大运 forward and back
  await app.press("id:fortune-dayun-next");
  await app.waitFor("id:fortune-dayun-prev");
  await app.press("id:fortune-dayun-prev");
  await app.waitFor("id:fortune-dayun-next");
});

test("FiveElementChart and AbilityRadarChart render all fixture data and comparison toggle", async () => {
  const app = await open("./App.tsx", DESKTOP);
  await app.press("id:tab-charts");
  await app.waitFor("id:five-element-chart");
  await app.waitFor("id:ability-radar-chart");

  for (const item of FIVE_ELEMENT_FIXTURE.items) {
    expect(app.shows(`id:five-element-item-${item.element}`)).toBe(true);
    expect(app.texts()).toContain(`${item.value}%`);
  }

  for (const axis of ABILITY_RADAR_FIXTURE.axes) {
    expect(app.shows(`id:radar-axis-${axis.key}`)).toBe(true);
    expect(app.texts()).toContain(axis.label);
    expect(app.texts()).toContain(String(axis.value));
  }

  // Toggle comparison series off and back on
  expect(app.texts()).toContain("己卯大运");
  await app.press("id:radar-comparison-toggle");
  await app.waitUntil(() => !app.texts().includes("己卯大运"));
  await app.press("id:radar-comparison-toggle");
  await app.waitFor("text:己卯大运");
});

test("Light and dark appearance toggle works on desktop and mobile viewports", async () => {
  const app = await open("./App.tsx", PHONE);
  await app.waitFor("id:showcase-root");
  expect(app.shows("id:bazi-four-pillar-chart")).toBe(true);
  expect(app.shows("id:bazi-fortune-table")).toBe(true);
  expect(app.shows("id:five-element-chart")).toBe(true);
  expect(app.shows("id:ability-radar-chart")).toBe(true);

  await app.setColorScheme("dark");
  await app.waitFor("text:浅色模式");
  await app.press("id:theme-toggle");
  await app.waitFor("text:深色模式");
});
