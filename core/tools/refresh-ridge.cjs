const { execFileSync } = require('node:child_process');
const { writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { activityRows } = require('../content/ridge.cjs');
const { readHome } = require('../content/personal');

const root = join(__dirname, '../..');
const { github: user } = readHome(root);
const now = new Date();
const since = activityRows([], now).since;
const api = endpoint => JSON.parse(execFileSync('gh', ['api', '--paginate', '--slurp', endpoint], {
  encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
})).flat();
const repos = api(`users/${user}/repos?type=owner&per_page=100`)
  .filter(repo => !repo.private && repo.default_branch);
const commits = new Map();
for (const repo of repos) {
  const query = new URLSearchParams({ author: user, since: `${since}T00:00:00Z`, per_page: '100' });
  const endpoint = `repos/${repo.full_name}/commits?${query}`;
  if (repo.size === 0) continue;
  for (const { sha, commit } of api(endpoint)) commits.set(sha, commit.author.date);
}
const activity = activityRows([...commits.values()], now);
writeFileSync(join(root, 'home/ridge.json'), JSON.stringify(activity) + '\n');
console.log(`Wrote ${activity.rows.length} UTC weeks from ${commits.size} public commits across ${repos.length} public repositories.`);
