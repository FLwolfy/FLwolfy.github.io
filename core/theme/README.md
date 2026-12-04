## Drop-in use

Copy this folder to `themes/shokaX` in a Hexo 7 site. Add
`"workspaces": ["themes/shokaX"]` to the host's private `package.json` (or add
the path to its existing workspace list). Set `theme: shokaX` and
`syntax_highlighter: false` in the host's `_config.yml`. Run `npm install`
once at the host root, then `npx hexo generate`. The workspace installs the
theme's declared renderers and libraries without listing them again at the host.
On sites initialized with another Markdown renderer, remove that renderer to
use Aether exclusively.

Override theme defaults in the host's `_config.shokaX.yml`. Default cover images
come from `source/_data/images.yml` and optionally `images_index.yml`; list
local image URLs. Set `pagefind.enable` to add full-text search and highlighted
excerpts to the post wheel on sites that run the Pagefind CLI against the generated
output. Without the index, the wheel searches post metadata.

The layout renders optional widgets directly. Enable `widgets.titleTyping`,
`widgets.fish`, `widgets.osuWheel` or `widgets.postCalendar` in the host's
theme config. The post index hero uses a staggered post selector with a cover
backdrop, metadata, and search, category and tag filters.
The background shows the targeted post's cover or falls back to a theme gradient. Set
`widgets.petalsImage` to the public URL of a host-owned sprite to show petals.
These widgets are disabled by default.

Enable `widgets.pageTransition` for animated same-origin navigation. It is off
by default and respects reduced-motion preferences. The loader and ink use
`source/_data/home`'s title and intro ink configuration when provided; without
home data the loader uses the configured site brand and skips ink.
Set `font.logo.preload` to a WOFF2 URL matching the logo font to preload it
and keep the loader title hidden until the face is available.

## 公告
**[ShokaX Astro 已初步达到生产稳定](https://github.com/theme-shoka-x/astro-blog-shokax/discussions/11)**
**[关于 ShokaX Hexo 生命周期方案](https://github.com/theme-shoka-x/hexo-theme-shokaX/discussions/463)**

## ShokaX

ShokaX 是一个源自 Shoka 的派生项目，其核心目标是引入前沿技术并持续优化用户体验。

ShokaX 提供了如下改进：
- 基于 esbuild 的半现代构建体系
- 完全基于 ESM 和 Typescript 的现代代码库
- 现代 Markdown 渲染器与 CSS/JS/图片优化器
- 对上下游供应链的重写（如 Pjax、Anime.js和Mouse-firework）
- 更人性化的操作与配置
- 动画及视觉效果重构 （WIP）
- 与平台解耦的 Vue 3 UI 框架 （WIP）

## 📚子项目
- [ShokaX UIKit](https://github.com/theme-shoka-x/ShokaX-UI-Kit/tree/main/packages/shokax-uikit) ShokaX 平台无关 UI 组件库
- [ShokaX docs](https://github.com/theme-shoka-x/shokaX-docs) ShokaX 主题文档 (正在编写中，欢迎加入！)
- [HRMNMI](https://github.com/theme-shoka-x/hexo-renderer-multi-next-markdown-it) ShokaX 正在使用的 markdown 渲染器 (等待重构)
- [ShokaX Anime](https://github.com/theme-shoka-x/theme-shokax-anime) ShokaX 提供的精简版 Anime.js 实现

# [许可证](https://github.com/theme-shoka-x/hexo-theme-shokaX/blob/main/LICENSE)
许可证: AGPL 3 or later

## 特别说明
AGPL许可证主要目的是限制修改后的分发行为，避免未经许可的二次修改封装商业行为 \
仅修改源代码**需要**开源，因为根据AGPL许可，搭建网站需要开源修改部分

## 使用特殊说明
依照AGPLv3 Section 7，我们添加了一些附加条款:
请查看[使用限制](./UsageRestrictions.md)，使用ShokaX则默认您已知晓此文件内容

# 写在最后
## 赞助支持

**本项目 CDN 加速及安全防护由 Tencent EdgeOne 赞助**

[![](/images/edgeone.ai/media/34fe3a45-492d-4ea4-ae5d-ea1087ca7b4b.png)](https://edgeone.ai/zh?from=github)

## 致谢名单

__本部分由 zkz098 编写，所有的“我”均指代本人。__

ShokaX 开发团队谨向在 ShokaX 项目开发过程中做出重要贡献的所有朋友致以最诚挚的谢意。以下列表按随机顺序排列，不分先后：
- amehime：Shoka 的开发者，没有她就没有 ShokaX
- D-Sketon：ShokaX 早期用户及核心开发者，让 ShokaX 的生产就绪提早不少于 1 年完成，并让如今的 ShokaX 能建立在稳固的基础上
- Joyition：ShokaX 贡献者，Iconfont 项目提供者，让 ShokaX 用户能独立于 Shoka 自定义 Iconfont
- Lavender：Shoka 资深用户，启发了我创建 ShokaX 这个项目
- MqyGalaxy：ShokaX 维护者，为 ShokaX 提供了许多宝贵的建议
- Foryouos：ShokaX 早期用户及文档贡献者，为 ShokaX 提供了关键文档
- Argvchs：Particlex 核心维护者，直接启发了我创建 ShokaX 这个项目
- tfel-ypoc：感谢 TA 指出了 ShokaX 存在的诸多不足之处，让我们能更好地改善用户体验和优化文档
- MisakaMikoto521：ShokaX 维护者，为 ShokaX 提供了很多 Bug 反馈与改进建议

由于篇幅所限，我们无法在此一一列出所有对 ShokaX 做出贡献的朋友。在此，我们再次向所有为此项目付出努力的朋友们表达最诚挚的感谢。

## 开发者们
Hexo 主题： \
[![](https://contributors-img.web.app/image?repo=theme-shoka-x/hexo-theme-shokaX)](https://github.com/theme-shoka-x/hexo-theme-shokaX/graphs/contributors) \
ShokaX 文档： \
[![](https://contributors-img.web.app/image?repo=theme-shoka-x/shokaX-docs)](https://github.com/theme-shoka-x/shokaX-docs/graphs/contributors) \

## 其他信息
![Star history chart](https://api.star-history.com/svg?repos=theme-shoka-x/hexo-theme-shokaX&type=Date)
