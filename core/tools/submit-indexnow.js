#!/usr/bin/env node
/* eslint-disable no-console */
const fs = require('node:fs');
const path = require('node:path');
const yaml = require('js-yaml');

const ROOT = path.resolve(__dirname, '../..');
const PUBLIC_DIR = path.join(ROOT, 'core/.generated/public');
const SOURCE_DIR = path.join(ROOT, 'core/site/static');
const CONFIG_PATH = path.join(ROOT, 'core/config/site.yml');
const API_ENDPOINT = 'https://api.indexnow.org/indexnow';
const DEFAULT_SITEMAPS = ['sitemap.xml'];
const MAX_URLS_PER_REQUEST = 10000;

function readSiteUrlFromConfig() {
  if (!fs.existsSync(CONFIG_PATH)) return '';
  const raw = fs.readFileSync(CONFIG_PATH, 'utf8');
  const config = yaml.load(raw) || {};
  return String(config.url || '').trim();
}

function parseSiteUrl(rawUrl) {
  const input = String(rawUrl || '').trim();
  if (!input) return null;
  const url = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
  return {
    host: url.host,
    origin: url.origin
  };
}

function readUrlsFromSitemap(xml) {
  const out = [];
  const locRegex = /<loc>([^<]+)<\/loc>/gi;
  let m;
  while ((m = locRegex.exec(xml)) !== null) {
    const url = String(m[1] || '').trim();
    if (url.startsWith('http://') || url.startsWith('https://')) out.push(url);
  }
  return out;
}

function collectUrls() {
  const urls = new Set();
  for (const name of DEFAULT_SITEMAPS) {
    const file = path.join(PUBLIC_DIR, name);
    if (!fs.existsSync(file)) {
      console.warn(`[indexnow] sitemap not found: ${path.relative(ROOT, file)}`);
      continue;
    }
    const xml = fs.readFileSync(file, 'utf8');
    for (const url of readUrlsFromSitemap(xml)) urls.add(url);
  }
  return Array.from(urls);
}

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function discoverKeyFromSourceDir() {
  if (!fs.existsSync(SOURCE_DIR)) return '';
  const entries = fs.readdirSync(SOURCE_DIR, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (!entry.name.toLowerCase().endsWith('.txt')) continue;
    const fullPath = path.join(SOURCE_DIR, entry.name);
    const basename = entry.name.slice(0, -4);
    const content = fs.readFileSync(fullPath, 'utf8').trim();
    if (basename && content && basename === content) {
      console.log(`[indexnow] discovered key file: ${path.relative(ROOT, fullPath)}`);
      return basename;
    }
  }
  return '';
}

async function submitBatch({ host, key, keyLocation, urlList }) {
  const body = {
    host,
    key,
    keyLocation,
    urlList
  };

  const res = await fetch(API_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`IndexNow request failed (${res.status}): ${text || '(empty body)'}`);
  }
}

async function main() {
  const key = (discoverKeyFromSourceDir() || '').trim();
  if (!key) {
    console.warn('[indexnow] key not found. Add core/site/static/<key>.txt whose content equals <key>.');
    return;
  }

  const siteInfo = parseSiteUrl(process.env.INDEXNOW_SITE_URL || readSiteUrlFromConfig());
  const host = (process.env.INDEXNOW_HOST || siteInfo?.host || '').trim();
  if (!host) {
    throw new Error('site host not found. Set url in _config.yml or INDEXNOW_HOST.');
  }
  const origin = siteInfo?.origin || `https://${host}`;
  const keyLocation = (
    process.env.INDEXNOW_KEY_LOCATION || `${origin}/${key}.txt`
  ).trim();

  const urls = collectUrls();
  if (!urls.length) {
    console.warn('[indexnow] no URLs found in sitemap files, skip submission.');
    return;
  }

  const batches = chunk(urls, MAX_URLS_PER_REQUEST);
  if (String(process.env.INDEXNOW_DRY_RUN || '').trim() === '1') {
    console.log(`[indexnow] dry-run enabled, resolved key and collected ${urls.length} URLs.`);
    return;
  }
  console.log(`[indexnow] submitting ${urls.length} URLs in ${batches.length} batch(es) ...`);
  for (let i = 0; i < batches.length; i += 1) {
    await submitBatch({
      host,
      key,
      keyLocation,
      urlList: batches[i]
    });
    console.log(`[indexnow] batch ${i + 1}/${batches.length} submitted (${batches[i].length} URLs)`);
  }
  console.log('[indexnow] done.');
}

main().catch((err) => {
  console.error(`[indexnow] failed: ${err.message}`);
  process.exitCode = 1;
});
