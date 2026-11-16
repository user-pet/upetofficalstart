const DAY = 86_400_000;
const dayKey = (time) => new Date(time).toISOString().slice(0, 10);
export function overviewSeries(history = [], range = 14, now = Date.now()) {
  const days = [7, 14, 30].includes(range) ? range : 14;
  const end = Date.parse(`${dayKey(now)}T00:00:00Z`);
  const counts = new Map();
  for (const row of history) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(row?.day || "")) continue;
    const time = Date.parse(`${row.day}T00:00:00Z`);
    if (!Number.isFinite(time) || dayKey(time) !== row.day) continue;
    const count = Number(row.count);
    if (Number.isFinite(count) && count >= 0)
      counts.set(row.day, (counts.get(row.day) || 0) + count);
  }
  return Array.from({ length: days }, (_, i) => {
    const day = dayKey(end - (days - i - 1) * DAY);
    return { day, views: counts.get(day) || 0 };
  });
}
export function chartGeometry(series, width = 700, height = 190) {
  const max = Math.max(4, ...series.map((row) => row.views));
  const ceiling = Math.ceil(max / 4) * 4;
  const points = series.map((row, i) => ({
    ...row,
    x: 20 + (i / Math.max(1, series.length - 1)) * (width - 40),
    y: height - 20 - (row.views / ceiling) * (height - 44),
  }));
  // Cubic interpolation through daily totals, with constrained horizontal handles.
  const path = points
    .map((p, i) => {
      if (!i) return `M ${p.x} ${p.y}`;
      const previous = points[i - 1],
        dx = (p.x - previous.x) * 0.4;
      return `C ${previous.x + dx} ${previous.y}, ${p.x - dx} ${p.y}, ${p.x} ${p.y}`;
    })
    .join(" ");
  return {
    points,
    path,
    ceiling,
    area: points.length
      ? `${path} L ${points.at(-1).x} ${height - 10} L ${points[0].x} ${height - 10} Z`
      : "",
  };
}
