# 前台视觉改版验收

本目录记录首页 PR #67 及后续内页改版。截图来自本机运行的 Next.js 应用和 PostgreSQL 展示库，桌面视口为 1440 × 900，手机为 390 × 844，窄屏为 320 × 740。长截图保留相应视口宽度。代码版本可沿本目录的 Git 历史追溯。

| 页面 | 桌面 | 手机 |
| --- | --- | --- |
| 首页浅色 | [首屏](home-desktop.webp) · [全页](home-full.webp) | [首屏](home-mobile.webp) · [全页](home-mobile-full.webp) · [320px](home-narrow.webp) |
| 首页深色 | [首屏](home-desktop-dark.webp) | [首屏](home-mobile-dark.webp) |
| 作品列表 | [浅色](projects-desktop.webp) | [深色](projects-mobile.webp) · [空筛选](projects-empty.webp) |
| KuseCode 详情 | [浅色](kusecode-desktop.webp) | [深色](kusecode-mobile.webp) |
| 博客归档 | [浅色](blog-desktop.webp) | [深色](blog-mobile.webp) |
| 响应式图片工程手记 | [浅色](article-desktop.webp) | [深色](article-mobile.webp) · [320px 阅读](article-narrow.webp) |
| 关于 | [浅色](about-desktop.webp) | [深色](about-mobile.webp) |
| 友链 | [浅色](friends-desktop.webp) | [深色](friends-mobile.webp) |

首页的 KuseCode 源码摘录和离线终端来自项目图库。Personal Site 封面使用本次实拍，旧版截图保留在详情图库。三条开源贡献沿用编辑记录。展示库有一篇工程手记和一篇示例文章，首页选取工程手记，博客归档展示两篇。首页排序与精选文章已通过原有全局设置配置。

检查时打开了浅深色截图，调整了首屏重复用图和曲线背景。最终采集等待页面交互就绪、图片解码、主题过渡结束。文章 320px 的三列表格完整显示，宽代码使用独立滚动区。

两张窄屏边界截图来自临时 CMS 记录，使用仓库依赖名、现有文章标题和摘要检查换行、无封面与无头像。截图后已移除临时记录。公开展示库当前没有友链。[缺封面作品](qa-project-missing.webp) · [缺头像友链](qa-friend-missing.webp)

## 展示页与 CMS 应用

[公开展示地址](https://li-wenjie-portfolio.upperscarf16.chatgpt.site/) 使用独立的 Sites 静态版本。更新时从本地应用匿名读取已发布页面、媒体、RSS 与 sitemap，在原 Sites 源仓库保存并发布新版本。后台、媒体上传、草稿和预览在 Next.js、Payload、PostgreSQL 应用中运行。GitHub Actions 检查应用及容器，每次更改公开内容后需要单独刷新静态展示版。
