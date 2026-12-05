/* 边栏分区 */

import { CONFIG, diffY, showContents, sideBar } from '../globals/globalVars'
import { clipBoard } from '../globals/tools'
import { pageScroll } from '../library/anime'
import { setDisplay } from '../library/proto'

export const closeSidebar = () => {
  if (!sideBar) return
  const restoreFocus = sideBar.classList.contains('on') && sideBar.contains(document.activeElement)
  sideBar.classList.remove('on')
  showContents?.setAttribute('aria-expanded', 'false')
  if (restoreFocus) (showContents as HTMLElement)?.focus({ preventScroll: true })
}

export const sideBarToggleHandle = () => {
  if (!sideBar) return
  if (sideBar.classList.contains('on')) return closeSidebar()
  sideBar.classList.add('on')
  showContents?.setAttribute('aria-expanded', 'true')
}

export const sideBarTab = () => {
  const toc = sideBar?.querySelector('.contents')
  if (showContents) setDisplay(showContents, toc?.querySelector('a') ? '' : 'none')
}

export const sidebarTOC = () => {
  if (!sideBar) return
  const activateNavByIndex = (index:number): void => {
    const target = navItems[index]

    if (!target) return

    if (target.classList.contains('current')) {
      return
    }

    document.querySelectorAll('.toc .active').forEach((element) => {
      element && element.classList.remove('active')
      element && element.classList.remove('current')
    })

    sections.forEach((element) => {
      element && element.classList.remove('active')
    })

    target.classList.add('active')
    target.classList.add('current')
    sections[index] && sections[index].classList.add('active')

    let parent = <Element> target.parentNode

    while (!parent.matches('.contents')) {
      if (parent.matches('li')) {
        parent.classList.add('active')
        const t = document.getElementById(decodeURIComponent(parent.querySelector('a.toc-link').getAttribute('href').replace('#', '')))
        if (t) {
          t.classList.add('active')
        }
      }
      parent = <Element> parent.parentNode
    }
    // Scrolling to center active TOC element if TOC content is taller than viewport.
    if (getComputedStyle(sideBar).visibility === 'visible' && tocElement.classList.contains('active')) {
      const scroller = tocElement.parentElement
      const offset = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop
      pageScroll(tocElement as HTMLElement, offset - scroller.clientHeight / 4)
    }
  }
  const navItems = document.querySelectorAll<HTMLElement>('.contents li')

  if (navItems.length < 1) {
    return
  }

  let sections = [...navItems] as HTMLElement[]
  let activeLock = null

  sections = sections.map((element, index) => {
    const link = element.querySelector('a.toc-link')
    const linkHref = link.getAttribute('href')
    if (!linkHref) return null
    const anchor = document.getElementById(decodeURI(linkHref.replace('#', '')))
    if (!anchor) return null
    const alink = anchor.querySelector('a.anchor')

    const anchorScroll = (event:MouseEvent) => {
      event.preventDefault()
      if (event.currentTarget === link) closeSidebar()

      const target = document.getElementById(decodeURI((event.currentTarget as HTMLElement).getAttribute('href').replace('#', '')))
      const main = document.getElementById('main')
      const nav = document.getElementById('nav')

      activeLock = index

      const navHeight = nav ? nav.offsetHeight : 0
      const mainOffset = main ? main.offsetTop : 0

      pageScroll(document.body, target.offsetTop + mainOffset - navHeight, () => {
        activateNavByIndex(index)
        activeLock = null
      })
    }

    // TOC item animation navigate.
    link.addEventListener('click', anchorScroll)
    alink && alink.addEventListener('click', (event) => {
      anchorScroll(<MouseEvent>event)
      clipBoard(CONFIG.hostname + '/' + LOCAL.path + (event.currentTarget as HTMLElement).getAttribute('href'))
    })
    return (anchor as HTMLElement)
  })

  const tocElement = sideBar.querySelector('.contents.panel')
  const TOC_ACTIVATION_RATIO = 0.7

  // 当标题进入视口激活线以上时，认为该标题激活
  // 0.5 = 正中线；适度下移到 0.58，避免体感“要到很上方才切换”
  const getActivationLine = () => {
    return window.innerHeight * TOC_ACTIVATION_RATIO
  }

  const findIndexByScroll = () => {
    const activationLine = getActivationLine()
    let index = 0

    sections.forEach((element, currentIndex) => {
      if (!element) return
      if (element.getBoundingClientRect().top <= activationLine) {
        index = currentIndex
      }
    })

    return index
  }

  const syncActiveByScroll = () => {
    if (activeLock !== null) return
    activateNavByIndex(findIndexByScroll())
  }

  const tocWindow = window as any
  if (tocWindow.__shokaxTocScrollSync) {
    window.removeEventListener('scroll', tocWindow.__shokaxTocScrollSync)
  }
  if (tocWindow.__shokaxTocScrollEndSync) {
    window.removeEventListener('scrollend', tocWindow.__shokaxTocScrollEndSync)
  }

  let scrollSyncRaf = 0
  const scheduleScrollSync = () => {
    if (scrollSyncRaf) return
    scrollSyncRaf = window.requestAnimationFrame(() => {
      scrollSyncRaf = 0
      syncActiveByScroll()
    })
  }

  tocWindow.__shokaxTocScrollSync = scheduleScrollSync
  tocWindow.__shokaxTocScrollEndSync = syncActiveByScroll
  window.addEventListener('scroll', scheduleScrollSync, { passive: true })
  window.addEventListener('scrollend', syncActiveByScroll, { passive: true })
}

export const backToTopHandle = () => {
  pageScroll(0)
}

export const menuActive = () => {
  document.querySelectorAll('.menu .item:not(.title)').forEach((element) => {
    const target = <HTMLAnchorElement> element.querySelector('a[href]')
    const parentItem = element.parentNode.parentNode as HTMLElement
    if (!target) return
    const isSamePath = target.pathname === location.pathname || target.pathname === location.pathname.replace('index.html', '')
    const isSubPath = !CONFIG.root.startsWith(target.pathname) && location.pathname.startsWith(target.pathname)
    const active = !target.onclick && target.hostname === location.hostname && (isSamePath || isSubPath)
    element.classList.toggle('active', active)
    if (element.parentNode.querySelector('.active') && parentItem.classList.contains('dropdown')) {
      parentItem.classList.remove('active')
      parentItem.classList.add('expand')
    } else {
      parentItem.classList.remove('expand')
    }
  })
}
