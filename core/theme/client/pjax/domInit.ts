import { backToTopHandle, closeSidebar, sideBarToggleHandle } from '../components/sidebar'
import {
  backToTop,
  menuToggle,
  setBackToTop, setShowContents, setToolBtn,
  showContents,
  siteHeader,
  siteNav, sideBar,
  toolBtn
} from '../globals/globalVars'
import { createChild } from '../library/proto'

const initHeaderMenu = () => {
  if (!menuToggle) return
  const row = siteNav.querySelector<HTMLElement>('.inner')
  const title = row.querySelector<HTMLElement>('.nav-title')
  const right = row.querySelector<HTMLElement>('.right')
  const menu = row.querySelector<HTMLElement>('#header-menu')
  const items = [...menu.children] as HTMLElement[]
  const links = items.map(item => item.querySelector<HTMLElement>('a'))
  const expanded = () => menuToggle.getAttribute('aria-expanded') === 'true'
  const setExpanded = (open: boolean) => {
    menuToggle.setAttribute('aria-expanded', String(open))
    menu.inert = siteNav.hasAttribute('data-menu-overflow') && !open
  }

  const updateFit = () => {
    const required = items.reduce((width, item, index) => {
      const style = getComputedStyle(item)
      return width + links[index].getBoundingClientRect().width
        + parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
    }, 0)
      + title.getBoundingClientRect().width + right.getBoundingClientRect().width
    const available = Math.min(row.clientWidth, window.innerWidth)
    const overflow = required > available
    if (overflow === siteNav.hasAttribute('data-menu-overflow')) return
    const restoreFocus = !overflow && document.activeElement === menuToggle
    const focusToggle = overflow && menu.contains(document.activeElement)
    siteNav.toggleAttribute('data-menu-overflow', overflow)
    setExpanded(false)
    if (restoreFocus) title.focus()
    if (focusToggle) (menuToggle as HTMLElement).focus()
  }

  menuToggle.addEventListener('click', () => setExpanded(!expanded()))
  siteNav.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !expanded()) return
    setExpanded(false)
    ;(menuToggle as HTMLElement).focus()
  })
  menu.addEventListener('click', (event) => {
    const link = (event.target as Element).closest('a[href]')
    if (expanded() && link && link.getAttribute('href') !== '#') setExpanded(false)
  })
  document.addEventListener('click', (event) => {
    if (expanded() && !siteNav.contains(event.target as Node)) setExpanded(false)
  })
  const observer = new ResizeObserver(updateFit)
  for (const element of [row, title, right, ...links]) observer.observe(element)
  updateFit()
}

export default function domInit () {
  if (sideBar) document.querySelector('.dimmer').addEventListener('click', closeSidebar)
  initHeaderMenu()

  // ==============================
  // 背景图视差滚动
  // ==============================

  const indexImgs = document.getElementById('imgs');
  const scrollSpeed = 0.3;
  let latestScrollY = 0;
  let ticking = false;
  if (indexImgs && !document.documentElement.matches('.publication-hero, .browse-detail')) {
    window.addEventListener('scroll', () => {
      latestScrollY = window.scrollY;
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const yOffset = latestScrollY * scrollSpeed;
          document.documentElement.style.setProperty("--parallax-offset", `-${yOffset}px`);
          ticking = false;
        });
        ticking = true;
      }
    });
  }

  // ==============================
  // 侧边栏阴影控制
  // ==============================

  const inner = document.querySelector<HTMLElement>('#sidebar .panels > .inner');
  if (inner) {
    let hideOverscrollTimer = 0
    let lastTouchY = 0

    const isScrollable = () => inner.scrollHeight > inner.clientHeight + 1
    const updateEdgeShadows = () => {
      const maxScroll = Math.max(0, inner.scrollHeight - inner.clientHeight)
      const scrollable = isScrollable()

      inner.classList.toggle('scroll-top', scrollable && inner.scrollTop > 1)
      inner.classList.toggle('scroll-bottom', scrollable && inner.scrollTop < maxScroll - 1)
    }
    const hideOverscroll = () => {
      window.clearTimeout(hideOverscrollTimer)
      updateEdgeShadows()
      inner.classList.remove('is-native-overscrolling')
    }
    const showOverscroll = () => {
      if (!isScrollable()) {
        hideOverscroll()
        return
      }
      inner.classList.add('is-native-overscrolling')
      window.clearTimeout(hideOverscrollTimer)
      hideOverscrollTimer = window.setTimeout(hideOverscroll, 180)
    }
    const observeScroll = () => {
      const maxScroll = Math.max(0, inner.scrollHeight - inner.clientHeight)
      if (isScrollable() && (inner.scrollTop < 0 || inner.scrollTop > maxScroll)) {
        showOverscroll()
      } else if (inner.scrollTop > 0 && inner.scrollTop < maxScroll) {
        hideOverscroll()
      } else {
        updateEdgeShadows()
      }
    }
    const observeWheel = (event: WheelEvent) => {
      const maxScroll = Math.max(0, inner.scrollHeight - inner.clientHeight)
      const atTop = inner.scrollTop <= 0
      const atBottom = inner.scrollTop >= maxScroll

      if (isScrollable() && ((atTop && event.deltaY < 0) || (atBottom && event.deltaY > 0))) {
        showOverscroll()
      } else {
        hideOverscroll()
      }
    }
    const rememberTouch = (event: TouchEvent) => {
      lastTouchY = event.touches[0]?.clientY || 0
    }
    const observeTouch = (event: TouchEvent) => {
      const currentTouchY = event.touches[0]?.clientY || lastTouchY
      const movement = currentTouchY - lastTouchY
      const maxScroll = Math.max(0, inner.scrollHeight - inner.clientHeight)
      const atTop = inner.scrollTop <= 0
      const atBottom = inner.scrollTop >= maxScroll

      lastTouchY = currentTouchY
      if (isScrollable() && ((atTop && movement > 0) || (atBottom && movement < 0))) {
        showOverscroll()
      } else {
        hideOverscroll()
      }
    }

    inner.addEventListener('scroll', observeScroll, { passive: true })
    inner.addEventListener('wheel', observeWheel, { passive: true })
    inner.addEventListener('touchstart', rememberTouch, { passive: true })
    inner.addEventListener('touchmove', observeTouch, { passive: true })
    inner.addEventListener('touchend', () => {
      window.clearTimeout(hideOverscrollTimer)
      hideOverscrollTimer = window.setTimeout(hideOverscroll, 350)
    }, { passive: true })
    const resizeObserver = new ResizeObserver(updateEdgeShadows)
    inner.querySelectorAll('.panel').forEach((panel) => resizeObserver.observe(panel))
    resizeObserver.observe(inner)
    window.addEventListener('resize', updateEdgeShadows)
    updateEdgeShadows()
  }

  // ==============================
  // 站点工具栏
  // ==============================

  if (!toolBtn && document.getElementById('main')) {
    setToolBtn(createChild(siteHeader, 'div', {
      id: 'tool',
      innerHTML: `<button type="button" class="item contents" aria-controls="sidebar" aria-expanded="false">
                    <i class="ic i-list-ol" aria-hidden="true"></i>
                  </button>
                  <div class="item back-to-top">
                    <i class="ic i-arrow-up"></i>
                    <span>0%</span>
                  </div>`
    }))
  }

  if (toolBtn) {
    setBackToTop(toolBtn.querySelector('.back-to-top'))
    setShowContents(toolBtn.querySelector('.contents'))

    backToTop.addEventListener('click', backToTopHandle)
    if (sideBar) {
      showContents.setAttribute('aria-label', sideBar.querySelector('nav').getAttribute('aria-label'))
      showContents.addEventListener('click', sideBarToggleHandle)
      document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && sideBar.classList.contains('on')) closeSidebar()
      })
    } else showContents.remove()
  }

  // ==============================
  // 视口观察器
  // ==============================

  const createIntersectionObserver = () => {
    // waves在视口外时停止动画
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        document.querySelectorAll('.parallax>use').forEach(i => {
          i.classList.remove('stop-animation')
        })
      } else {
        document.querySelectorAll('.parallax>use').forEach(i => {
          i.classList.add('stop-animation')
        })
      }
    }, {
      root: null,
      threshold: 0.2
    }).observe(document.getElementById('waves'))

    // sakura在视口外时停止动画
    const footerIcon = document.querySelector('.with-love')
    if (!footerIcon) return
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        document.querySelectorAll('.with-love>i').forEach(i => {
          i.classList.remove('stop-animation')
        })
      } else {
        document.querySelectorAll('.with-love>i').forEach(i => {
          i.classList.add('stop-animation')
        })
      }
    }, {
      root: null,
      threshold: 0.2
    }).observe(footerIcon)
  }
  createIntersectionObserver()
}
