import { getCollection, getEntry } from 'astro:content';
import type { Locale } from './locales';

export async function getPosts(locale: Locale) {
  const posts = await getCollection('posts', ({ id }) => id.startsWith(`${locale}/`));
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id));
}

export async function getProjects(locale: Locale) {
  const projects = await getCollection('projects', ({ id }) => id.startsWith(`${locale}/`));
  return projects.sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id));
}

export function getCv(locale: Locale) {
  return getEntry('cv', `${locale}/profile`);
}

export function formatDate(date: Date, locale: Locale) {
  return new Intl.DateTimeFormat(locale === 'en' ? 'en' : 'zh-Hans', { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
}
