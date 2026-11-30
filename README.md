# Personal Site

李文杰 / Wenjie Li 的个人网站，包含公开作品集、博客、关于、友链和内容管理后台。站主在同一个 Payload 后台维护页面、图片和发布状态，访客可以在桌面或手机上浏览。

## 本地启动

需要 Node.js 24.22.3、pnpm 10.34.9 和 Docker Compose。复制 `.env.example` 为 `.env`。分别生成数据库密码和 Payload 会话密钥，将数据库密码同时填入 `POSTGRES_PASSWORD` 和 `DATABASE_URL`，将会话密钥填入 `PAYLOAD_SECRET`。本地 `SITE_URL` 默认为 `http://localhost:3000`。

```sh
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```

独立运行两次上面的命令，然后启动。

```sh
pnpm install --frozen-lockfile
docker compose up --wait -d db
pnpm payload migrate
pnpm dev
```

打开[本地首页](http://localhost:3000)和[管理后台](http://localhost:3000/admin)。首次在后台创建站主账号。可以在另一个终端运行 `pnpm seed:demo` 加载可替换的示例文章及本仓库的项目资料。

后台会根据浏览器语言显示简体中文或英文。登录后可在个人账号设置里切换界面语言。

![桌面首页，展示站主介绍与 KuseCode 实机封面](docs/qa/redesign/home-desktop.webp)

查看[手机深色模式截图](docs/qa/redesign/home-mobile-dark.webp)，查看[改版截图与展示说明](docs/qa/redesign/README.md)，或阅读[整站验收记录](docs/ACCEPTANCE.md)。

## 页面入口

| 路径 | 访问内容 |
| --- | --- |
| `/` | 个人介绍、精选作品、开源贡献、文章和近期动态 |
| `/projects`、`/projects/[slug]` | 项目分类筛选、案例正文、技术栈、截图、演示和关联文章 |
| `/blog`、`/blog/[slug]` | 文章归档、富文本正文、目录、代码复制和相邻文章 |
| `/blog/category/[slug]`、`/blog/tag/[slug]` | 分类与标签归档 |
| `/about`、`/friends` | 作者资料、联系渠道、简历入口、公开友链 |
| `/rss.xml`、`/sitemap.xml`、`/robots.txt` | 订阅最新文章和发现公开内容 |
| `/admin` | 管理员登录、上传、编辑、预览、发布和站点设置 |

## 内容与维护

- **写文章**。在文章集合创建草稿，填写标题、slug、摘要和分类。Lexical 正文支持标题、代码块、表格、图片与引用。通过 Preview 校对，再点击 Publish changes。
- **展示项目**。在作品集合填写简介、状态、技术栈及需要展示的案例章节。上传带替代文本的封面和截图，并关联文章、演示或源码。
- **切换语言**。公开页面顶部的 English / 中文链接切换当前页面的语言。英文地址使用 /en，原有地址继续提供中文。界面与已发布内容的英文译文保存在 src/lib/english.json，新增 CMS 文案可按原文添加翻译，缺少译文的内容显示原文。
- **调整首页**。在全局设置里维护个人资料、站标、导航与页脚。在首页设置里选择精选内容、拖动模块顺序或切换显示状态。仅填入可公开的简历、社交账号和联系方式。
- **验证变更**。每个 Issue 使用独立 feature 分支和英文 PR。GitHub Actions 分别验证应用及生产容器，两个检查名称为 `Application checks` 与 `Production container checks`。

## 工程与部署

应用使用 Next.js、React、TypeScript、Tailwind CSS、Payload CMS、Lexical 和 PostgreSQL。生产流量由 Nginx TLS 入口转发至应用，数据库和媒体分别持久化。发布前需备份、执行单独的版本迁移，并验证还原流程。

| 文档 | 用途 |
| --- | --- |
| [产品需求](docs/PRD.md) · [架构与目录](docs/ARCHITECTURE.md) · [数据模型](docs/DATA_MODEL.md) | 核对每个页面、运行边界和内容关系 |
| [开发指南](docs/DEVELOPMENT.md) | 宿主机或全容器启动、变更模型、测试命令 |
| [生产部署](docs/DEPLOYMENT.md) | Oracle 主机核实、Nginx、HTTPS、迁移、备份恢复 |
| [任务依赖图](docs/ISSUE_PLAN.md) · [GitHub Issues](https://github.com/liwenjie200543/personal-site/issues) | 开发顺序、验收标准及当前进度 |
| [验收记录](docs/ACCEPTANCE.md) | 测试环境、覆盖范围、截图及实际 CI 运行 |
