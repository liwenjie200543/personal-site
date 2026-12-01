# 前端重构设计与实施记录

日期：2026-12-02。现有基线：`0d0b693`。参考仓库：[`Jaxon1216/homepage-starter`](https://github.com/Jaxon1216/homepage-starter)，研究版本 `93b421ee0aabc629d9d7cb57905b56ad553ddd61`。

## 许可与实现边界

参考仓库的完整文件树没有 LICENSE，GitHub license 元数据为 null；README 也要求作者分享前添加许可。因此仅研究布局、交互与组件职责，不复制源码、SVG、图片、演示个人资料或文章。本站新组件独立编写，继续使用现有真实 CMS 数据与本站图片。临时参考 checkout 不进入交付仓库。

## 架构差异

| 方面 | homepage-starter | personal-site 与本轮决策 |
| --- | --- | --- |
| 应用 | Next App Router / React / TS / Tailwind | 保留当前版本、锁文件和前后台 route groups |
| 内容 | `site-config.ts`、MDX、简历 TS、书架记录 | PostgreSQL + Payload，七集合、三 Globals；不新增内容源 |
| 首页 | 居中大字身份介绍、角色、社交、贡献、项目、Motto | 采用居中身份与留白；项目仅出现一次；简介、模块顺序、隐藏与精选仍由 CMS 控制 |
| 主题 | next-themes，class 切换 | 保留既有 data-theme + 首屏脚本，无第二套主题系统 |
| 导航 | 固定轻量导航、移动折叠菜单 | 独立实现轻量响应式导航，保留 CMS 链接及语言切换 |
| 博客 | MDX 编译、Shiki、Mermaid、目录、图片灯箱 | Lexical 内容继续由现有 renderer 读取；保留 highlight.js 和目录，新增阅读时间、按需 Mermaid 与原生 dialog 图片放大 |
| 动效 | Framer Motion、粒子背景、逐字入场 | CSS 短时入场/悬停，尊重 reduced-motion；无粒子、持续循环或阻塞内容的动画 |
| About | 硬编码技能示例 | Profile 的实际内容，空教育/简历不渲染 |
| Resume / Inner World | 多版本简历与阶段书架 | 仅研究排版；不新增空路由或阅读栏目 |
| GitHub | 按视口加载第三方贡献日历 | 复用既有日历与失败提示；贡献说明仍取 HomePage |
| SEO / i18n | 基础 Metadata、单一主要语言 | 保留 `/en` rewrite、词典回退、canonical、OG、RSS、sitemap、robots |
| 发布 | Next 服务，无现成静态导出 | 保留 Next/Payload 生产容器；独立 Sites 从公开页面导出快照并刷新现有 project ID |

参考依赖研究：Hero → 配置/社交/Framer Motion；FeaturedProjects → 配置中的项目；Navbar → pathname/主题；Blog → MDX parser → renderer/TOC/Mermaid/灯箱；Resume → 本地版本配置；Inner World → reading/stage/bookshelf。Tailwind utility 为主，阅读与深浅色使用 CSS 变量。断点切换项目列数、导航和目录。本站原有样式已有全局 token、阅读样式和项目样式，应重写其视觉体系而非并排引入 starter CSS。

## 数据与组件边界

```text
Payload / PostgreSQL
  → public-content + homepage + blog-queries + project-queries（服务端，访问控制与投影）
  → content-adapter（关系解析、媒体校验、公开视图模型）
  → Hero / ProjectEntry / PostEntry / Footer / Article（仅接收 UI 契约）
  → 同一页面公开 HTML → Sites 静态快照（发布产物，不可编辑内容源）
```

公开查询继续 `overrideAccess:false`；文章指定已发布版本。管理员 preview 保留鉴权和 draft 查询。媒体沿用上传、尺寸与 Next Image；适配器仅接受本站媒体路径。数据库无 schema 变更，无迁移、删库或生产数据写入。

| 原组件/页面 | 新职责与映射 |
| --- | --- |
| 首页 hero + spotlight | `HeroSection`：姓名、角色、简介、社交；移除重复 spotlight 查询与展示 |
| ProjectEntry | 适配后项目模型、真实封面、标签与详情入口 |
| PostEntry | 适配后文章模型、日期、摘要、分类与标签 |
| SiteNavigation / SiteControls | 单套导航、语言、主题，保留当前状态和无脚本能力 |
| SiteFooter | 适配后站点设置/个人联系；空友链栏省略 |
| ContributionList / GitHubCalendar | 真实 PR 记录与外部贡献日历，加载失败可降级 |
| `/projects` / `[slug]` | 原 URL、筛选与分页不变；重新组织案例头部、章节与图库 |
| `/blog` / `[slug]` / category / tag | 原归档查询不变，阅读宽度、目录与增强内容统一 |
| `/about` / `/friends` | Profile / Friends 实际内容；无内容时清晰空状态 |
| `/preview/posts/[id]` | 沿用管理员鉴权，复用同一 Article 视图 |

## 实施阶段与验收

四个阶段各一个 feature 分支和 PR，main 为唯一长期分支。每个 PR 核对对应 SHA 的两项 CI 后合并。Issues：[Phase 1 #72](https://github.com/liwenjie200543/personal-site/issues/72) → [Phase 2 #73](https://github.com/liwenjie200543/personal-site/issues/73) → [Phase 3 #74](https://github.com/liwenjie200543/personal-site/issues/74) → [Phase 4 #75](https://github.com/liwenjie200543/personal-site/issues/75)。

| 阶段 | 涉及模块 | 依赖 | 验收 |
| --- | --- | --- | --- |
| 1 架构适配 | 本文、content-adapter、视图类型、适配测试 | 无 | 架构/许可/路由映射明确；保留匿名权限、投影及 CMS 模型 |
| 2 首页与公共组件 | home、SiteContent、Navbar、Footer、site.css | 1 | 无重复项目、无空首页模块、CMS 排序/开关有效；双语与主题有效 |
| 3 内容体验 | projects、blog、about、friends、阅读增强 | 2 | 路由/筛选/草稿保留；目录、代码、图片放大、Mermaid 与阅读时间可用 |
| 4 质量与发布 | tests、docs/qa/starter、静态导出脚本、部署文档 | 3 | 42 组页面/视口/主题截图与检查；测试/CI；现有 Sites 刷新及线上复验 |

视觉检查：1440×900、390×844、320×740；各自浅/深色；首页、项目列表/详情、博客列表/详情、关于、友链。检查溢出、图片、中文、内容重复、空模块、控制台、内部链接、移动操作。保存旧线上与新页面截图；另测 `/en`、分类、标签、RSS、sitemap、robots、404 和无脚本导航。

工程检查：`pnpm lint`、`pnpm typecheck`、`pnpm test`、专用 `personal_site_test` 的 `pnpm test:integration`、`pnpm build`；已有 HTTP/浏览器与容器检查交由 CI 验证。新增回归应覆盖适配丢失字段、空媒体/关系、首页去重和新增阅读行为。

## 发布边界

公开地址：https://li-wenjie-portfolio.upperscarf16.chatgpt.site/ 。Sites ID：`appgprj_6b0d20d793b88191b7e9428509b7d860`，当前 public，保留 audience。GitHub main 更新不会刷新此站；必须从同一 CMS 的公开路由导出、核对链接与交互、通过 Sites source workflow 保存并部署。静态版不提供后台写入；Next/Payload 原生产流程保留。本轮没有 Oracle 主机部署。

依赖策略：保留 highlight.js、主题和图标实现；CSS 足以实现所需动效。Mermaid 是现有依赖缺少的能力，可单独新增锁定版本并按需加载，不引入 MDX、next-themes、Framer Motion 或第二套导航。

字体：独立选用 Google Fonts 的 Manrope，字体文件本地托管，SIL OFL 许可证一并保存于 `public/fonts/OFL-Manrope.txt`。中文使用设备现有的雅黑/苹方/Noto Sans CJK 字体，不加载阻塞首屏的大型远程中文字体包。
