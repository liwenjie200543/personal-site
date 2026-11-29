# 架构

同一个 Node.js 进程承载 Next.js App Router 与 Payload。前台使用服务端组件，后台通过 Payload 的 RootLayout、RootPage 和 REST handlers 接入。两个 route group 分开加载前后台布局和样式。

```text
浏览器 → Nginx（生产入口）→ Next.js + Payload → PostgreSQL
                                     └── 媒体持久卷
```

开发环境由 Compose 启动 PostgreSQL，宿主运行 Next.js。生产编排使用 Nginx、应用、数据库和按需执行的迁移容器。独立 CI 检查创建并还原数据库与媒体备份。公共内容查询需指定访问控制；Payload Local API 默认允许绕过访问控制，调用方需要显式使用 `overrideAccess: false`。

## 版本选择

| 依赖 | 选用版本与依据 |
| --- | --- |
| Node / pnpm | Node 24.22.3 LTS，pnpm 10.34.9；满足 Payload 包和官方模板的 engines。 |
| Next / React | 16.4.6 / 19.3.1，与模板对应，Next 位于适配器声明的兼容区间。 |
| Payload / PostgreSQL adapter / Lexical adapter | 3.94.2，同版本包组，通过适配器使用 Drizzle。 |
| PostgreSQL | 17 系列，开发容器与 CI 使用相同主版本。 |
| Tailwind / TypeScript | 4.3.5 / 5.9.3，PostCSS 构建 CSS，TypeScript 严格模式。 |

参考 [Payload 集成模板](https://github.com/payloadcms/payload/tree/v3.94.2/templates/website)、[Payload 安装](https://payloadcms.com/docs/getting-started/installation)、[Next.js 文档](https://nextjs.org/docs)、[React](https://react.dev/)、[PostgreSQL 17](https://www.postgresql.org/docs/17/)、[Tailwind CSS](https://tailwindcss.com/docs) 和 [GitHub Actions](https://docs.github.com/en/actions)。

## 目录

```text
src/app/(site)/       公开页面
src/app/(payload)/    后台与 REST
src/collections/      内容集合配置
src/lib/              配置验证和共享逻辑
src/migrations/       版本控制中的数据库迁移
src/globals/          个人资料、网站与首页设置
src/components/       前台内容、阅读和交互组件
deploy/               Nginx 生产配置
scripts/              示例内容、迁移运维辅助及备份恢复
tests/                单元、数据库集成、HTTP 和浏览器验收
.github/              PR 模板、Issue 模板、CI
docs/                 产品、模型、开发与部署说明
```

## Homepage card queries

The homepage first reads the ordered visibility settings at depth zero. It requests relationships and inline content only for the enabled modules. A hidden post or project module makes zero collection queries for its cards. Visible cards select display fields and their media, category, and tag metadata. Project pins retain editor order and fall back to three featured projects when no pins resolve. Article pins retain editor order, omit drafts, and fill remaining places with distinct latest published articles, up to four.

The PostgreSQL regression fixture in `tests/integration/homepage.test.ts` stores a 28,000-character rich-text field alongside a real upload. In a local PostgreSQL 17.12 run, serializing the same post before and after projection yielded 85,740 and 643 bytes. The same project yielded 85,682 and 512 bytes. These are UTF-8 JSON sizes returned to the server component; URL length and fixture identifiers affect the exact totals.

## Public detail queries

Article and project detail readers keep the main document and its media, including rich-text uploads. Populated article links contain the title, slug and publication status. Project links contain the title and slug. The project page selects the same article-card fields as the homepage for both explicitly related posts and posts that reference the project.

The PostgreSQL regression in `tests/integration/detail-queries.test.ts` includes three articles and one project with 28,000 Chinese characters each, a draft, an internal link, an uploaded image and a table. A local run measured the UTF-8 size of each serialized Payload Local API result:

| Result | Before (bytes) | After (bytes) |
| --- | ---: | ---: |
| Article detail | 947,723 | 8,839 |
| Project detail, including its full overview | 341,089 | 87,451 |
| Four related article cards | 689,205 | 2,482 |

The measurement covers the document objects returned to server components. Browser traffic, database traffic, process heap usage and request latency were outside the measurement.
