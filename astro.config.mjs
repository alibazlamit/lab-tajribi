import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// SITE_URL and BASE_PATH are set by the GitHub Pages workflow.
// Locally the site runs at the root. When the domain moves, BASE_PATH becomes "/".
const base = process.env.BASE_PATH || '/';

// Links written in content as "/about/" must keep working when the site lives under a sub-path.
function prefixInternalLinks() {
  const prefix = base.replace(/\/$/, '');
  const walk = (node) => {
    if (node.tagName === 'a' && typeof node.properties?.href === 'string' && /^\/(?!\/)/.test(node.properties.href)) {
      node.properties.href = prefix + node.properties.href;
    }
    node.children?.forEach(walk);
  };
  return (tree) => walk(tree);
}

// Text pasted into the editor can start at any heading size. Pages already have an h1,
// so the largest heading in the text becomes h2 and the rest follow in order.
function levelHeadings() {
  const collect = (node, found) => {
    if (/^h[1-6]$/.test(node.tagName || '')) found.push(node);
    node.children?.forEach((child) => collect(child, found));
    return found;
  };
  return (tree) => {
    const headings = collect(tree, []);
    const used = [...new Set(headings.map((h) => +h.tagName[1]))].sort();
    for (const h of headings) h.tagName = 'h' + Math.min(6, used.indexOf(+h.tagName[1]) + 2);
  };
}

// The editor stores images as "/src/assets/...". Astro only optimizes relative paths in Markdown,
// and every content file sits two folders below src/, so the prefix is swapped here.
function relativeAssetImages() {
  const walk = (node) => {
    if (node.type === 'image' && node.url?.startsWith('/src/assets/')) node.url = '../..' + node.url.slice(4);
    node.children?.forEach(walk);
  };
  return (tree) => walk(tree);
}

export default defineConfig({
  site: process.env.SITE_URL || 'http://localhost:4321',
  base,
  trailingSlash: 'always',
  markdown: { remarkPlugins: [relativeAssetImages], rehypePlugins: [prefixInternalLinks, levelHeadings] },
  vite: { plugins: [tailwindcss()] },
});
