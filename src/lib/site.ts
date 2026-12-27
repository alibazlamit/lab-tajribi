import type { ImageMetadata } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import settings from '../content/site/settings.json';

export { settings };

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const url = (path = '/') => base + (path.startsWith('/') ? path : '/' + path);

const files = import.meta.glob<{ default: ImageMetadata }>('/src/assets/**/*.{jpg,jpeg,png,webp,gif,avif,JPG,JPEG,PNG}', {
  eager: true,
});

// Accepts whatever path shape the content holds ("../../assets/x.jpg", "/src/assets/x.jpg", "assets/x.jpg").
// A missing or mistyped image returns null instead of failing the build.
export function image(path?: string | null): ImageMetadata | null {
  if (!path) return null;
  const i = path.lastIndexOf('assets/');
  if (i === -1) return null;
  return files['/src/' + path.slice(i)]?.default ?? null;
}

export const categoryLabel = (slug: string) => {
  const s = slug.replace(/-/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export type Project = CollectionEntry<'projects'>;

export async function getProjects(): Promise<Project[]> {
  const all = await getCollection('projects', (p) => p.data.published !== false);
  return all.sort(
    (a, b) =>
      Number(!!b.data.pinned) - Number(!!a.data.pinned) || (a.data.order ?? 0) - (b.data.order ?? 0) || a.id.localeCompare(b.id),
  );
}

export function videoEmbed(link: string): { src: string; thumb: string | null } | null {
  const yt = link.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/);
  if (yt) {
    return {
      src: `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0`,
      thumb: `https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg`,
    };
  }
  const vm = link.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) return { src: `https://player.vimeo.com/video/${vm[1]}?autoplay=1`, thumb: null };
  return null;
}
