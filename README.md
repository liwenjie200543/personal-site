# Personal Site

Li Wenjie 的个人网站。使用 Next.js App Router、Payload CMS 和 PostgreSQL。当前基础分支包含前台入口和后台认证；各内容功能的进度可在 [GitHub Issues](https://github.com/liwenjie200543/personal-site/issues) 查看。

## 本地运行

使用 Node.js 24.22.3、pnpm 10.34.9 和 Docker Compose。复制 `.env.example` 为 `.env`，按[开发说明](docs/DEVELOPMENT.md)填写三个连接与认证变量。

```sh
pnpm install --frozen-lockfile
docker compose up -d --wait db
pnpm payload migrate
pnpm dev
```

前台位于 [localhost:3000](http://localhost:3000)，首次访问 [管理后台](http://localhost:3000/admin) 建立站主账号。

## 项目导航

- [产品与验收范围](docs/PRD.md)
- [架构与依赖版本](docs/ARCHITECTURE.md)
- [内容模型](docs/DATA_MODEL.md)
- [本地开发与 CI](docs/DEVELOPMENT.md)
- [Issue 依赖图](docs/ISSUE_PLAN.md)
- [生产准备](docs/DEPLOYMENT.md)
