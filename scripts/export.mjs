// One-time export of lab-tajribi.com (WordPress) into Markdown + images.
// Rerunnable. Writes only into src/content and src/assets.
import fs from 'node:fs/promises';
import path from 'node:path';
import { load } from 'cheerio';
import TurndownService from 'turndown';
import sharp from 'sharp';

const BASE = 'https://www.lab-tajribi.com';
const ROOT = path.resolve(import.meta.dirname, '..');
const CONTENT = path.join(ROOT, 'src/content');
const ASSETS = path.join(ROOT, 'src/assets');
const MAX_PX = 2400;
const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/json,image/*,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
};
const PAGES = ['about', 'research', 'artist-c-v', 'photography', 'contact'];
const report = { projects: [], pages: [], images: 0, failedImages: [] };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, type = 'text', tries = 3) {
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(url, { headers: HEADERS, redirect: 'follow' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (type === 'json') return await res.json();
      if (type === 'buffer') return Buffer.from(await res.arrayBuffer());
      return await res.text();
    } catch (err) {
      if (i === tries) throw new Error(`${url}: ${err.message}`);
      await sleep(800 * i);
    }
  }
}

const abs = (u) => {
  if (!u) return null;
  if (u.startsWith('data:')) return null;
  if (u.startsWith('//')) return 'https:' + u;
  if (u.startsWith('/')) return BASE + u;
  return u;
};
const isOwnUpload = (u) => /lab-tajribi\.com\/wp-content\/uploads\//.test(u);
const original = (u) => u.replace(/-\d{2,4}x\d{2,4}(\.[a-z0-9]+)$/i, '$1').replace(/-scaled(\.[a-z0-9]+)$/i, '$1');
const safeName = (u) =>
  decodeURIComponent(path.basename(new URL(u).pathname))
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, '-')
    .replace(/^-+|-+(?=\.)/g, '');

const saved = new Map();

// Downloads an image into src/assets/<dir>/ and returns its repo path, the same form the editor writes.
async function saveImage(url, dir) {
  url = abs(url);
  if (!url || !isOwnUpload(url)) return null;
  const key = dir + '|' + original(url);
  if (saved.has(key)) return saved.get(key);
  let buf = null;
  let used = null;
  for (const candidate of [...new Set([original(url), url])]) {
    try {
      buf = await get(candidate, 'buffer', 2);
      used = candidate;
      break;
    } catch {}
  }
  if (!buf) {
    report.failedImages.push(url);
    saved.set(key, null);
    return null;
  }
  const name = safeName(used);
  const outDir = path.join(ASSETS, dir);
  await fs.mkdir(outDir, { recursive: true });
  const ext = path.extname(name).toLowerCase();
  let out = buf;
  if (['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
    try {
      const img = sharp(buf, { failOn: 'none' }).rotate();
      const meta = await img.metadata();
      if (Math.max(meta.width || 0, meta.height || 0) > MAX_PX) {
        out = await img.resize({ width: MAX_PX, height: MAX_PX, fit: 'inside' }).toBuffer();
      }
    } catch {}
  }
  await fs.writeFile(path.join(outDir, name), out);
  report.images++;
  const rel = `/src/assets/${dir}/${name}`;
  saved.set(key, rel);
  return rel;
}

const td = new TurndownService({ headingStyle: 'atx', bulletListMarker: '-', emDelimiter: '*' });
td.keep(['iframe']);
td.addRule('dropEmptyLinks', {
  filter: (node) => node.nodeName === 'A' && !node.textContent.trim() && !node.querySelector('img'),
  replacement: () => '',
});

const yaml = (obj) =>
  Object.entries(obj)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${k}: ${JSON.stringify(v)}`)
    .join('\n');

async function writeDoc(file, data, body) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, `---\n${yaml(data)}\n---\n\n${body.trim()}\n`, 'utf8');
}

const findVideos = (html) => [
  ...new Set(
    [...html.matchAll(/(?:youtube\.com\/(?:embed\/|watch\?v=)|youtu\.be\/|youtube-nocookie\.com\/embed\/)([\w-]{11})/g)]
      .map((m) => `https://www.youtube.com/watch?v=${m[1]}`)
      .concat([...html.matchAll(/(?:player\.)?vimeo\.com\/(?:video\/)?(\d{6,})/g)].map((m) => `https://vimeo.com/${m[1]}`)),
  ),
];

// Pulls slider and gallery images out of a content block, downloads inline ones, returns Markdown.
async function convert($, $root, dir) {
  const gallery = [];
  const groups = new Set();
  const groupOf = (el) => {
    let $top = $(el);
    while ($top.parent().length && !$top.parent().is($root)) $top = $top.parent();
    const $h = $top.prevAll('h2,h3,h4,h5').first();
    return $h.length ? $h.text().trim() : '';
  };
  const push = async (src, caption, group = '') => {
    const rel = await saveImage(src, dir);
    if (rel && !gallery.some((g) => g.image === rel)) {
      gallery.push({ image: rel, caption: caption || '', group });
      if (group) groups.add(group);
    }
  };
  for (const el of $root.find('.n2-ss-slide-background-image img, .n2-ss-slide img').toArray()) {
    await push($(el).attr('src') || $(el).attr('data-src'), '', groupOf(el));
  }
  for (const el of $root.find('.foogallery a[href], .gallery a[href], .wp-block-gallery a[href]').toArray()) {
    const $a = $(el);
    if (/\.(jpe?g|png|webp|gif)(\?|$)/i.test($a.attr('href') || '')) {
      await push($a.attr('href'), $a.attr('data-caption-title') || $a.find('img').attr('alt'));
    }
  }
  for (const el of $root.find('.wp-block-gallery img, .foogallery img').toArray()) {
    const $i = $(el);
    if (!$i.closest('a[href]').length) await push($i.attr('data-src-fg') || $i.attr('data-src') || $i.attr('src'), $i.attr('alt'));
  }
  const videos = findVideos($root.html() || '');
  $root.find('.n2-section-smartslider, .foogallery, .foogallery-container, .gallery, .wp-block-gallery, script, style, noscript, form, iframe, .sharedaddy, .jp-relatedposts').remove();
  $root.find('h2,h3,h4,h5').each((_, h) => {
    if (groups.has($(h).text().trim())) $(h).remove();
  });
  for (const el of $root.find('img').toArray()) {
    const $i = $(el);
    const src = $i.attr('data-lazy-src') || $i.attr('data-src') || $i.attr('src');
    const rel = await saveImage(src, dir);
    if (rel) {
      $i.attr('src', rel);
      $i.removeAttr('srcset');
      const $a = $i.closest('a');
      if ($a.length && isOwnUpload(abs($a.attr('href')) || '')) $a.replaceWith($i);
    } else {
      $i.remove();
    }
  }
  $root.find('a[href]').each((_, a) => {
    const href = $(a).attr('href');
    if (href && href.startsWith(BASE)) $(a).attr('href', href.replace(BASE, '') || '/');
  });
  const md = td
    .turndown($root.html() || '')
    .replace(/\u00a0/g, ' ')
    .replace(/\n{3,}/g, '\n\n');
  return { md, gallery, videos };
}

async function listProjects() {
  const items = new Map();
  for (const url of [BASE + '/', BASE + '/page/2/', BASE + '/page/3/']) {
    let html;
    try {
      html = await get(url, 'text', 1);
    } catch {
      continue;
    }
    const $ = load(html);
    $('.portfolioContainer > div').each((_, el) => {
      const $el = $(el);
      const href = $el.find('a[href*="/portfolio/"]').attr('href');
      if (!href || items.has(href)) return;
      items.set(href, {
        url: href,
        slug: href.replace(/\/$/, '').split('/').pop(),
        title: $el.find('h4').text().trim(),
        categories: ($el.attr('class') || '').split(/\s+/).filter((c) => c && !c.startsWith('col-')),
        cover: $el.find('img').attr('src'),
      });
    });
  }
  return [...items.values()];
}

async function exportProject(item, index) {
  const $ = load(await get(item.url));
  const dir = `projects/${item.slug}`;
  const meta = [];
  let year = null;
  $('ul.project-meta li').each((_, li) => {
    const $li = $(li);
    const label = $li.find('h5').text().replace(/:\s*$/, '').trim();
    $li.find('h5').remove();
    const value = $li.text().trim();
    if (!label || !value) return;
    if (/^year$/i.test(label)) year = value;
    else meta.push({ label, value });
  });
  const { md, gallery, videos } = await convert($, $('.project-desc').first(), dir);
  const cover = (await saveImage(item.cover, dir)) || gallery[0]?.image || null;
  const description = $('meta[name="description"]').attr('content') || '';
  await writeDoc(
    path.join(CONTENT, 'projects', item.slug + '.md'),
    {
      title: $('.page-title').text().trim() || item.title,
      year,
      categories: item.categories,
      cover,
      summary: description,
      details: meta,
      gallery,
      videos,
      published: true,
      pinned: false,
      order: index + 1,
    },
    md,
  );
  report.projects.push({ slug: item.slug, images: gallery.length, videos: videos.length, words: md.split(/\s+/).length });
  console.log(`project  ${item.slug}  gallery=${gallery.length} videos=${videos.length}`);
}

async function exportPage(slug) {
  const $ = load(await get(`${BASE}/${slug}/`));
  const $root = $('#primary .container').first();
  if (!$root.length) return console.log(`page     ${slug}  NOT FOUND`);
  const title = $('body > section h2').first().text().trim();
  const { md, gallery, videos } = await convert($, $root, `pages/${slug}`);
  await writeDoc(path.join(CONTENT, 'pages', slug + '.md'), { title, gallery, videos }, md);
  report.pages.push({ slug, images: gallery.length, words: md.split(/\s+/).length });
  console.log(`page     ${slug}  gallery=${gallery.length} words=${md.split(/\s+/).length}`);
}

async function exportSite() {
  const $ = load(await get(BASE + '/contact/'));
  const logo = $('a.navbar-brand img').attr('src');
  if (logo) {
    const buf = await get(abs(logo), 'buffer');
    await fs.mkdir(path.join(ASSETS, 'brand'), { recursive: true });
    await fs.writeFile(path.join(ASSETS, 'brand', 'logo' + path.extname(new URL(abs(logo)).pathname)), buf);
  }
  const social = [];
  $('a[href]').each((_, a) => {
    const href = $(a).attr('href');
    const m = href.match(/(instagram|facebook|linkedin|twitter|x|youtube|vimeo|behance|tiktok)\.com/i);
    if (m && !social.some((s) => s.url === href)) social.push({ name: m[1].toLowerCase(), url: href });
    if (href.startsWith('mailto:') && !social.some((s) => s.url === href)) social.push({ name: 'email', url: href });
  });
  const data = {
    title: 'Lab Tajribi',
    tagline: $('meta[property="og:site_name"]').attr('content') || 'Creative Expressions by Rusaila Bazlamit',
    intro: 'Lab Tajribi | Creative Expressions by Rusaila Bazlamit',
    contactHeading: $('h2').first().text().trim(),
    contactSub: $('h4.subtitle').first().text().trim(),
    social,
  };
  await fs.mkdir(path.join(CONTENT, 'site'), { recursive: true });
  await fs.writeFile(path.join(CONTENT, 'site', 'settings.json'), JSON.stringify(data, null, 2));
  console.log(`site     social=${social.length}`);
}

const projects = await listProjects();
console.log(`found ${projects.length} projects`);
for (const [i, p] of projects.entries()) await exportProject(p, i);
for (const slug of PAGES) await exportPage(slug);
await exportSite();
await fs.writeFile(path.join(ROOT, 'scripts', 'export-report.json'), JSON.stringify(report, null, 2));
console.log(`\ndone: ${report.projects.length} projects, ${report.pages.length} pages, ${report.images} images, ${report.failedImages.length} failed`);
