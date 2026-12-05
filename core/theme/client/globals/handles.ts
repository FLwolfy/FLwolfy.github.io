import { closeSidebar } from '../components/sidebar'
import {
  backToTop,
  diffY,
  headerHightInner,
  oWinWidth,
  originTitle,
  scrollAction,
  siteBrand,
  siteHeader,
  siteNav,
  statics,
  titleTime,
  toolBtn,
  setSiteNavHeight,
  setHeaderHightInner,
  setOWinHeight, setOWinWidth, setDiffY, setTitleTime, CONFIG
} from './globalVars'
import { changeMetaTheme } from './themeColor'
import { getHeight } from '../library/proto'

const updateScrollProgress = () => {
  const label = backToTop?.querySelector('span')
  if (!label) return

  const page = document.scrollingElement || document.documentElement
  const maxScroll = page.scrollHeight - page.clientHeight
  const position = Math.max(0, page.scrollTop)
  const percent = maxScroll <= 0 ? 0 : position >= maxScroll
    ? 100
    : Math.min(99, Math.round(100 * position / maxScroll))
  const text = percent + '%'
  if (label.innerText !== text) label.innerText = text
}

export const resizeHandle = () => {
  // 获取 siteNav 的高度
  setSiteNavHeight(getHeight(siteNav))
  // 获取 siteHeader 的高度
  setHeaderHightInner(getHeight(siteHeader))

  // 判断窗口宽度是否改变
  if (oWinWidth !== window.innerWidth) {
    closeSidebar()
  }

  // 记录窗口高度和宽度
  setOWinHeight(window.innerHeight)
  setOWinWidth(window.innerWidth)
  updateScrollProgress()
}

export const scrollHandle = () => {
  if (!backToTop) return
  // 判断页面是否滚动超过 headerHightInner
  const SHOW = window.scrollY > headerHightInner
  // 判断页面是否开始滚动
  const startScroll = window.scrollY > 0

  // 根据条件修改 meta theme
  if (SHOW) {
    changeMetaTheme('#FFF')
  } else {
    changeMetaTheme('#222')
  }

  // 控制导航栏的显示隐藏
  siteNav.classList.toggle('show', SHOW)
  // 控制网站 logo 的显示隐藏
  toolBtn.classList.toggle('affix', startScroll)
  siteBrand.classList.toggle('affix', startScroll)
  // 初始化滚动时导航栏的显示方向
  if (typeof scrollAction.y === 'undefined') {
    scrollAction.y = window.scrollY
  }
  setDiffY(scrollAction.y - window.scrollY)

  // 控制滑动时导航栏显示
  if (diffY < 0) {
    siteNav.classList.remove('up')
    siteNav.classList.toggle('down', SHOW)
  } else if (diffY > 0) {
    siteNav.classList.remove('down')
    siteNav.classList.toggle('up', SHOW)
  } else { /* empty */ }
  scrollAction.y = window.scrollY
  updateScrollProgress()
}

// 可见度监听(离开页面和返回时更改document的title)
export const visibilityListener = () => {
  const iconNode = document.querySelector('[rel="icon"]')

  // 辅助函数：随机选择字符串
  const randomFaviconText = (str) => {
    const arr = str.split('|') // 按分隔符拆分
    return arr[Math.floor(Math.random() * arr.length)]
  }

  document.addEventListener('visibilitychange', () => {
    switch (document.visibilityState) {
      case 'hidden':
        iconNode.setAttribute('href', statics + CONFIG.favicon.hidden)
        document.title = randomFaviconText(LOCAL.favicon.hide)
        clearTimeout(titleTime)
        break
      case 'visible':
        iconNode.setAttribute('href', statics + CONFIG.favicon.normal)
        document.title = randomFaviconText(LOCAL.favicon.show)
        setTitleTime(setTimeout(() => {
          document.title = originTitle
        }, 2000))
        break
    }
  }, { passive: true })
}
