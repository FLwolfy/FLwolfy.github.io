const WEEK = 7 * 24 * 60 * 60 * 1000;
const WEEKS = 26;

function weekStart(date) {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - (date.getUTCDay() + 6) % 7);
}

function activityRows(timestamps, now) {
  const start = weekStart(now) - (WEEKS - 1) * WEEK;
  const rows = Array.from({ length: WEEKS }, () => Array(24).fill(0));
  for (const date of timestamps.map(value => new Date(value))) {
    const week = Math.floor((date - start) / WEEK);
    if (date <= now && rows[week]) rows[week][date.getUTCHours()]++;
  }
  return { since: new Date(start).toISOString().slice(0, 10), rows };
}

const LAYERS = [
  [674, 136],
  [731, 178],
  [786, 202],
  [841, 190],
  [893, 160],
];
const SMOOTHING = [1, 4, 10, 16, 19, 16, 10, 4, 1];

function ridgePaths(rows) {
  const bands = LAYERS.map(() => Array(24).fill(0));
  rows.forEach((row, week) => {
    const band = bands[week % bands.length];
    row.forEach((count, hour) => { band[hour] += count; });
  });

  const curves = bands.map(band => band.map((_, hour) => {
    let sum = 0;
    let weight = 0;
    SMOOTHING.forEach((factor, i) => {
      const count = band[hour + i - Math.floor(SMOOTHING.length / 2)];
      if (count === undefined) return;
      sum += count * factor;
      weight += factor;
    });
    return sum / weight;
  }));

  return curves.map((curve, layer) => {
    const [baseline, height] = LAYERS[layer];
    const peak = Math.max(...curve);
    const points = curve.map((count, hour) => [
      hour * 1000 / (curve.length - 1),
      baseline - (peak ? height * Math.sqrt(count / peak) : 0),
    ]);
    const point = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
    const segments = points.slice(1).map((current, i) => {
      const previous = points[i];
      const mid = (previous[0] + current[0]) / 2;
      return `C ${point([mid, previous[1]])} ${point([mid, current[1]])} ${point(current)}`;
    });
    return `M ${point(points[0])} ${segments.join(' ')} V 1000 H 0 Z`;
  });
}

module.exports = { activityRows, ridgePaths };
