import test from "node:test";
import assert from "node:assert/strict";
import {
  overviewSeries,
  chartGeometry,
} from "../src/redesign/lib/overviewModel.js";
const now = Date.parse("2026-11-05T14:00:00Z");
test("activity ranges are bounded, chronological and do not include older history", () => {
  const series = overviewSeries(
    [
      { day: "2026-10-01", count: 999 },
      { day: "2026-11-04", count: 5 },
      { day: "2026-11-05", count: 8 },
    ],
    7,
    now,
  );
  assert.equal(series.length, 7);
  assert.equal(series[0].day, "2026-10-30");
  assert.equal(series.at(-1).day, "2026-11-05");
  assert.equal(
    series.reduce((n, r) => n + r.views, 0),
    13,
  );
  assert.equal(series[0].views, 0);
  assert.equal(overviewSeries([], 999, now).length, 14);
});
test("invalid calendar dates and nonnumeric counts never enter the chart", () => {
  const rows = overviewSeries(
    [
      { day: "2026-11-31", count: 9 },
      { day: "bad", count: 20 },
      { day: "2026-11-05", count: Infinity },
      { day: "2026-11-05", count: -2 },
      { day: "2026-11-04", count: 3 },
      { day: "2026-11-04", count: 4 },
    ],
    7,
    now,
  );
  assert.equal(
    rows.reduce((n, r) => n + r.views, 0),
    7,
  );
  assert.equal(rows.at(-2).views, 7);
});
test("chart handles empty and zero histories without invalid coordinates", () => {
  for (const series of [
    [],
    overviewSeries([], 7, now),
    overviewSeries([{ day: "2026-11-05", count: 12 }], 7, now),
  ]) {
    const chart = chartGeometry(series);
    assert.ok(Number.isFinite(chart.ceiling));
    assert.equal(/NaN|Infinity/.test(chart.path + chart.area), false);
    for (const point of chart.points) {
      assert.ok(point.x >= 20 && point.x <= 680);
      assert.ok(point.y >= 0 && point.y <= 190);
    }
  }
});
