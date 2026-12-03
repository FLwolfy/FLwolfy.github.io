import { CONFIG, HTML } from './globalVars'

/**
 * 更改日夜模式
 */
const changeTheme = (type?: string) => {
  const dark = type === 'dark'
  if (dark) HTML.setAttribute('data-theme', 'dark')
  else HTML.removeAttribute('data-theme')
  const btn = document.querySelector<HTMLButtonElement>('#rightNav .theme button')
  btn?.setAttribute('aria-pressed', String(dark))
  const icon = btn?.querySelector('.ic')
  icon?.classList.toggle('i-sun', !dark)
  icon?.classList.toggle('i-moon', dark)
}

/**
 * 更改主题的meta
 */
export const changeMetaTheme = (color: string): void => {
  if (HTML.getAttribute('data-theme') === 'dark') {
    color = '#222'
  }

  document.querySelector('meta[name="theme-color"]').setAttribute('content', color)
}

// 记忆日夜模式切换和系统亮暗模式监听
export const initThemeColor = () => {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (mediaQueryList) => {
    if (mediaQueryList.matches) {
      changeTheme('dark')
    } else {
      changeTheme()
    }
  })

  const t = localStorage.getItem('theme')
  if (t) {
    changeTheme(t)
  } else {
    if (CONFIG.darkmode) {
      changeTheme('dark')
    }
  }

  document.querySelector('#rightNav .theme button')?.addEventListener('click', () => {
    const theme = HTML.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'
    changeTheme(theme)
    localStorage.setItem('theme', theme)
  })
  requestAnimationFrame(() => HTML.classList.add('theme-colors-ready'))
}
