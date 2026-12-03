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
  [416, 266],
  [550, 249],
  [681, 252],
  [806, 242],
  [935, 216],
];
const SMOOTHING = [32, 28, 19, 10, 6, 4];

function silhouette(heights) {
  const step = 1000 / (heights.length - 1);
  const rises = heights.slice(1).map((y, i) => y - heights[i]);
  const tangents = heights.map((_, i) => {
    const before = rises[i - 1] ?? rises[i];
    const after = rises[i] ?? before;
    return before * after > 0 ? 2 * before * after / (before + after) : 0;
  });
  const point = (x, y) => `${x.toFixed(3)} ${y.toFixed(3)}`;
  const segments = rises.map((_, i) => {
    const start = point((i + 1 / 3) * step, heights[i] + tangents[i] / 3);
    const end = point((i + 2 / 3) * step, heights[i + 1] - tangents[i + 1] / 3);
    return `C ${start} ${end} ${point((i + 1) * step, heights[i + 1])}`;
  });
  const edge = `M ${point(0, heights[0])} ${segments.join(' ')}`;
  return { body: `${edge} V 1000 H 0 Z`, edge };
}

function ridgePaths(rows, since) {
  const bands = LAYERS.map(() => Array(24).fill(0));
  rows.forEach((row, week) => {
    const band = bands[week % bands.length];
    row.forEach((count, hour) => { band[hour] += count; });
  });

  const curves = bands.map(band => band.map((_, hour) => {
    let sum = 0;
    let weight = 0;
    band.forEach((count, i) => {
      const distance = Math.abs(i - hour);
      const tail = (band.length - distance) / (band.length - SMOOTHING.length + 1);
      const factor = SMOOTHING[distance] ?? SMOOTHING.at(-1) * tail;
      sum += count * factor;
      weight += factor;
    });
    return sum / weight;
  }));

  return curves.map((curve, layer) => {
    const [baseline, height] = LAYERS[layer];
    const peak = Math.max(...curve);
    const paths = silhouette(curve.map(count => baseline - (peak ? height * (count / peak) ** .8 : 0)));
    if (!since || layer >= rows.length) return paths;
    const date = week => new Date(Date.parse(since) + week * WEEK).toISOString().slice(0, 10);
    const lastWeek = layer + Math.floor((rows.length - 1 - layer) / bands.length) * bands.length;
    return {
      ...paths,
      activity: {
        counts: bands[layer],
        firstWeek: date(layer),
        lastWeek: date(lastWeek),
        stride: bands.length,
      },
    };
  });
}

module.exports = { activityRows, ridgePaths };
