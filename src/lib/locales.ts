export const locales = ['en', 'cn'] as const;
export type Locale = typeof locales[number];

export const labels = {
  en: {
    lang: 'en', name: 'Hsuan-Kai Liao', descriptor: 'Personal site',
    nav: { work: 'Work', blog: 'Blog', cv: 'CV' },
    otherLanguage: '简体中文', skip: 'Skip to main content', footer: 'Personal site · built for the web.',
    theme: 'Toggle dark theme', grid: 'Grid', gridDescription: 'Toggle layout grid (G)',
  },
  cn: {
    lang: 'zh-Hans', name: 'Hsuan-Kai Liao', descriptor: '个人网站',
    nav: { work: '作品', blog: '博客', cv: '简历' },
    otherLanguage: 'English', skip: '跳至主要内容', footer: '个人网站',
    theme: '切换深色主题', grid: '网格', gridDescription: '切换布局网格 (G)',
  },
} satisfies Record<Locale, object>;

export function url(locale: Locale, route = '') {
  return `/${locale === 'en' ? '' : 'cn/'}${route ? `${route}/` : ''}`;
}
