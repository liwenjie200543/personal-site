# 本地开发

使用 .node-version 指定的 Node；通过 Corepack 或 npm 安装 package.json 指定的 pnpm。安装时运行 `pnpm install --frozen-lockfile`。

## 配置

本机可以直接运行 PostgreSQL 17。已有 PostgreSQL 服务时，用具备创建角色权限的数据库账号运行 `createuser --pwprompt personal_site` 和 `createdb --owner=personal_site personal_site`，再将 `.env` 的 `DATABASE_URL` 指向这个数据库的实际本机端口。使用已建好的专用角色和数据库时可直接填写连接串。为应用单独生成 `PAYLOAD_SECRET`，随后执行 `pnpm payload migrate`、可选的 `pnpm seed:demo` 和 `pnpm dev`。本次 Windows 验收使用回环地址上的 PostgreSQL 17.12。数据库容器与全容器开发的步骤见下文。

复制 .env.example 到 .env。两次运行 `node -p "require('node:crypto').randomBytes(32).toString('hex')"` 分别生成数据库密码与 Payload Secret。将第一个值同时填入 POSTGRES_PASSWORD 和 DATABASE_URL 的密码位置，将第二个值填入 PAYLOAD_SECRET。SITE_URL 使用浏览器实际访问的源，默认 http://localhost:3000。

用 `docker compose up -d --wait db` 启动本机数据库，仅绑定回环地址 55432。首次运行及拉取新迁移后执行 `pnpm payload migrate`，然后 `pnpm dev`。在本机打开 /admin 初始化管理员。日常停用可运行 `docker compose stop`，保留数据库卷。

## 修改数据结构

更改 Payload 配置后执行 `pnpm generate:types`、`pnpm generate:importmap`、`pnpm payload migrate:create 描述`。检查生成的 SQL、快照和迁移索引，使用独立数据库演练再提交。配置关闭自动 push，开发和 CI 都通过迁移建立数据结构。

## 检查

按顺序执行 `pnpm lint`、`pnpm typecheck`、`pnpm test`。单测无需数据库。集成测试专用库名为 personal_site_test，主机必须为 localhost 或 127.0.0.1。创建该独立数据库后，在当前 shell 设置指向它的 DATABASE_URL、PAYLOAD_SECRET 和 SITE_URL，再执行 `pnpm payload migrate`、`pnpm test:integration` 和 `pnpm build`。CI 使用临时 PostgreSQL service container，每个 job 自行生成会话密钥。

PR 触发 `Application checks` 和 `Production container checks`。前者运行代码检查、测试和生产构建，并在 Chromium 与 WebKit 中验证浏览器行为。后者在隔离的容器网络中验证开发编排、生产 HTTPS、持久化和备份还原。仓库维护者可以按这些名称选择 required checks。当前部署与 CI 分开。

## 内容编辑与示例

迁移自动创建三个文章分类。在 /admin 的文章集合中填写标题、slug、摘要、分类与正文。使用保存草稿、预览和发布操作。预览要求管理员会话；需要撤回时在后台取消发布。可在媒体库上传公开图片（单文件上限 12 MiB），并填写替代文本。MEDIA_DIR 可指定持久化目录，默认使用项目下的 media。

作品中可选填截图、技术实现、链接及关联文章。友链的显示开关控制匿名访问。全局设置分为个人资料、网站设置和首页设置，首页模块可以拖动排序。

在本地演示库运行 `pnpm seed:demo` 可创建项目资料、一篇明确标记的示例文章，以及一篇引用 PR #29 本地图片测量结果的工程手记。该命令按 slug 跳过已有内容。

## 发布、撤回和订阅

公开页面按请求读取已发布版本，React cache 只复用单次渲染内的查询。公开页面、RSS 和 sitemap 的数据查询都执行匿名访问控制；撤回文章后下一个请求即可看到更新。RSS 返回基于实际 XML 内容生成的 ETag，客户端携带 If-None-Match 可在内容未变时获得 304。RSS 展示最近 30 篇，sitemap 按页读取全部公开条目。正式运行时把 SITE_URL 设置为真实 HTTPS 源，canonical、分享链接和 XML 索引会以它为基准。

## 全容器开发

填写 .env 后也可执行以下命令。开发服务监听本机，src 目录实时挂载，上传存入 dev_media 命名卷，数据库使用 pgdata 卷。GitHub 的容器检查也会启动这个开发配置，执行迁移和示例初始化，并通过 HTTP 读取作品和上传图片。修改依赖或根配置后重新构建镜像。

```sh
docker compose --profile web build app
docker compose up --wait -d db
docker compose run --rm -T app pnpm payload migrate
docker compose --profile web up -d app
```

打开 http://localhost:3000/admin 创建本地管理员。使用 DEV_PORT 更换本机端口时需同步更新 SITE_URL。纯宿主开发与容器开发的数据库可以共用，媒体目录需使用同一套模式保存或单独复制。

首次运行 `pnpm seed:demo` 会写入 KuseCode、Personal Site、示例文章和三张截图。未编辑过的个人资料会关联公开 GitHub 账号，未编辑过的首页会预选两项作品和三条已合并的上游 PR，近期动态引用[博客功能合并记录](https://github.com/liwenjie200543/personal-site/pull/15)。已有同 slug 内容保持原值，首次成功后会记录完成标志；后续再次运行会保留改名、删除、清空、重排等编辑。新安装将 KuseCode 终端放在作品首位。截图摄于空的演示目录：构建[固定版本](https://github.com/liwenjie200543/KuseCode/tree/5bb8ec5b80540335b0bdc3b4850faa6c78c544c2)（`npm ci`、`npm run build`），运行 `node bin/kuse.mjs --model mock --repo <empty-directory>` 并输入 `/help`。截图由 xterm.js 呈现 Windows ConPTY 的原始终端输出，裁取帮助与输入区以适合窄屏展示。此次只执行了本地帮助命令。项目图库还保留[trace.ts 源码摘录](https://github.com/liwenjie200543/KuseCode/blob/5bb8ec5b80540335b0bdc3b4850faa6c78c544c2/src/runtime/trace.ts#L34-L47)。

初始个人简介、技术方向和联系邮箱取自[站主公开的 GitHub 个人说明](https://github.com/liwenjie200543/liwenjie200543/blob/d49e8abf39ea08f211b6fb1a9ab76412c18edff8/README.md)。头像是[同一账号的公开头像](https://avatars.githubusercontent.com/u/175601277?v=4)，初始化时从仓库随附的副本写入媒体库。站主可在后台「个人资料」替换头像、文案和联系渠道。教育、兴趣、简历与 LinkedIn 等待站主填写。
