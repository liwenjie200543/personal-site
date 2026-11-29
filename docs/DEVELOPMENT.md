# 本地开发

使用 .node-version 指定的 Node；通过 Corepack 或 npm 安装 package.json 指定的 pnpm。安装时运行 `pnpm install --frozen-lockfile`。

## 配置

复制 .env.example 到 .env。两次运行 `node -p "require('node:crypto').randomBytes(32).toString('hex')"` 分别生成数据库密码与 Payload Secret。将第一个值同时填入 POSTGRES_PASSWORD 和 DATABASE_URL 的密码位置，将第二个值填入 PAYLOAD_SECRET。SITE_URL 使用浏览器实际访问的源，默认 http://localhost:3000。

用 `docker compose up -d --wait db` 启动本机数据库，仅绑定回环地址 55432。首次运行及拉取新迁移后执行 `pnpm payload migrate`，然后 `pnpm dev`。在本机打开 /admin 初始化管理员。日常停用可运行 `docker compose stop`，保留数据库卷。

## 修改数据结构

更改 Payload 配置后执行 `pnpm generate:types`、`pnpm generate:importmap`、`pnpm payload migrate:create 描述`。检查生成的 SQL、快照和迁移索引，使用独立数据库演练再提交。配置关闭自动 push，开发和 CI 都通过迁移建立数据结构。

## 检查

按顺序执行 `pnpm lint`、`pnpm typecheck`、`pnpm test`。单测无需数据库。集成测试专用库名为 personal_site_test，主机必须为 localhost 或 127.0.0.1。创建该独立数据库后，在当前 shell 设置指向它的 DATABASE_URL、PAYLOAD_SECRET 和 SITE_URL，再执行 `pnpm payload migrate`、`pnpm test:integration` 和 `pnpm build`。CI 使用临时 PostgreSQL service container，每个 job 自行生成会话密钥。

PR 检查名称为 `Application checks`。该名称可供仓库维护者今后选择 required check。部署与 CI 分开。
