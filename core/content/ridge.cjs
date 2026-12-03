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

function ridgePaths(rows) {
  const smooth = row => row.map((count, hour) => (2 * count + (row[hour - 1] || 0) + (row[hour + 1] || 0)) / 4);
  const curves = rows.map(smooth);
  const peak = Math.max(1, ...curves.flat());
  return curves.map((row, index) => {
    const baseline = 135 + index * 10;
    const points = row.map((count, hour) => [100 + hour * 800 / 23, baseline - 97 * Math.sqrt(count / peak)]);
    const point = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
    const segments = points.slice(1).map((current, i) => {
      const previous = points[i];
      const mid = (previous[0] + current[0]) / 2;
      return `C ${point([mid, previous[1]])} ${point([mid, current[1]])} ${point(current)}`;
    });
    const line = `M 0 ${baseline} L ${point(points[0])} ${segments.join(' ')} L 1000 ${baseline}`;
    return { line, fill: `${line} V 430 H 0 Z` };
  });
}

module.exports = { activityRows, ridgePaths };
