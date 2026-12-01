# 单机生产部署

公开 Sites 静态展示的独立更新流程见 [SITES_PUBLISHING.md](SITES_PUBLISHING.md)。本文件描述完整 Next/Payload/PostgreSQL 服务部署，两者独立发布。

生产流量经过 Nginx TLS 入口，转发给 Next.js 和 Payload。PostgreSQL 的端口仅在后端 Docker 网络内可用。数据库和媒体分别位于 Compose 的 `database` 与 `media` 命名卷。应用镜像以 Node 用户启动；迁移使用相同提交构建的 `operations` 镜像，由维护者单独执行。

## 上线前核实主机

Oracle 实例的真实规格、域名、证书和剩余容量由站主在授权部署时核实。下表给出在目标主机本地记录的事实与用途。

| 检查 | 本机命令或控制台位置 | 用途 |
| --- | --- | --- |
| 系统与架构 | `cat /etc/os-release`、`uname -m`、`nproc` | 确认 Linux 发行版、amd64/arm64 镜像和可用核数 |
| 内存、交换空间 | `free -h`、`swapon --show` | 对照相同架构试构建的峰值；内存紧张时在充足资源的同架构构建机预建镜像 |
| 磁盘与文件系统 | `df -hT`、`docker system df`、`docker info --format '{{.DockerRootDir}}'` | 为镜像、数据库增长、媒体和恢复演练同时预留空间 |
| 容器运行时 | `docker version`、`docker compose version`、`docker buildx version` | 验证 Engine、BuildKit、Compose v2，手册使用 Compose 2.30 或更高 |
| 网络与域名 | `ss -ltn`、DNS 的 A/AAAA 记录、OCI VCN 的安全列表或 NSG、操作系统防火墙 | 为代理开放确实使用的 80/443；管理访问限指定来源，数据库和应用无公网端口 |
| TLS 证书 | `openssl x509 -in fullchain.pem -noout -dates -ext subjectAltName` | 确认证书链、域名和过期日，记录签发与续签负责人 |

更改规则前先核实当前 SSH 管理路径。首次放行公网前，应通过私有网络或 SSH 转发完成管理员初始化和 HTTPS 试访问。参考 [OCI 安全列表](https://docs.oracle.com/en-us/iaas/Content/Network/Concepts/securitylists.htm)、[Compose 生产配置](https://docs.docker.com/compose/how-tos/production/)。

## 文件与环境

检出经过 CI 的确切提交，在仓库根目录执行命令。先复制 `.env.production.example` 为 `.env.production`，使用 `chmod 600 .env.production` 限制访问。

| 变量 | 值 |
| --- | --- |
| POSTGRES_PASSWORD | `openssl rand -hex 32`，为数据库初始化和内部连接共用。修改已有卷的密码需同时在 PostgreSQL 中轮换。 |
| PAYLOAD_SECRET | 单独生成的随机值，至少 32 字符。将原值安全归档，恢复时使用同一值。 |
| SITE_URL | 公开 HTTPS 源，如 `https://portfolio.example.org`。包含使用的非标准端口，无路径和尾随斜杠。 |
| SITE_IMAGE_TAG | 当前发布提交，例如 `git rev-parse --short=12 HEAD` 的输出，回滚时用对应提交。 |
| TLS_DIR | 宿主绝对目录，内含可用的 `fullchain.pem`、`privkey.pem`。私钥仅允许证书维护者及 Nginx 主进程读取。 |
| PROXY_BIND_ADDRESS | 缺省为 127.0.0.1，通过私有入口验证完成后按需改为公网监听地址。 |
| HTTP_PORT / HTTPS_PORT | 对外 HTTP / HTTPS 端口，默认 80 / 443。 |

Compose 根据这些值生成容器内的 DATABASE_URL 和 MEDIA_DIR。应用和数据库通信使用服务名 `db`。首次部署、备份和恢复脚本需要在同一个 shell 声明目标项目和环境文件。

```bash
export COMPOSE_PROJECT_NAME=personal-site
export COMPOSE_FILE=compose.production.yml
export COMPOSE_ENV_FILES=.env.production
docker compose config --quiet
docker compose --profile operations build app migrate
docker compose up --wait -d db
docker compose run --rm -T migrate
docker compose up --wait -d app
bash scripts/create-admin.sh
docker compose up --wait -d nginx
docker compose ps
```

演示环境需要样例作品时，可在迁移后运行 `docker compose run --rm -T migrate pnpm seed:demo`。这会把项目截图写入应用共享的媒体卷。

管理员脚本将凭据从终端标准输入送入应用容器，通过回环接口初始化账号。已有管理员的实例直接使用后台登录。使用域名和受信任证书验证 `/`、`/admin` 以及上传图片读取；HTTP 应重定向到 SITE_URL 的 HTTPS 地址。需要修改监听地址时，调整配置后执行 `docker compose up -d nginx`。

站主使用首次初始化时设置的账号密码登录。当前配置使用 Payload 的控制台邮件适配器，重置邮件写入应用日志。若上线后需要通过邮箱找回密码，应先配置真实邮件传输服务，并在隔离环境完成一次收件和重置验证。访问这类日志的权限应限于维护者。

## 更新与证书

1. 记录当前 Git 提交、镜像标签和环境文件位置，先按下节备份。
2. 在受控环境审阅新的数据库迁移，使用备份恢复到隔离项目演练新版本。
3. 切换到目标提交、更新 SITE_IMAGE_TAG，构建 app 与 migrate。数据库更新期间执行 `docker compose stop app`，再运行 `docker compose run --rm -T migrate`。迁移失败时保持流量关闭，检查日志与数据库状态。
4. 执行 `docker compose up --wait -d app nginx`，检查页面、登录和媒体。若只有应用发生变化，回滚到兼容的旧镜像即可。涉及不兼容的数据迁移时，应恢复备份到独立卷，再切换流量。
5. 证书建议通过受控 ACME 客户端或站主的证书管理流程续签。将完整文件部署至 TLS_DIR，避免引用容器不可达的宿主软链接，运行 `docker compose exec -T nginx nginx -t`，再执行 `docker compose exec -T nginx nginx -s reload`。设定到期告警并试验续签。

GitHub Actions 的 `Production container checks` 会构建镜像、验证隔离栈及恢复。生产主机的镜像传输、迁移、启动均由授权运维流程触发。构建机与目标实例架构不同时，应先构建匹配平台的镜像并完成该架构验证；CI 的 Ubuntu x64 结果只验证当前 CI 平台。

## 一致备份与隔离恢复

在仓库根目录使用生产环境的 COMPOSE_* 变量。脚本默认以运行者权限创建仅本人可读的备份，先暂停应用对数据库和媒体的写入，随后执行 pg_dump 与媒体归档，两者完成后恢复原本运行的应用。维护窗口内访客可能短暂收到 502。备份期间应暂停其他能写入数据库或媒体卷的作业。每次选取新的备份目录。

```bash
backup="/var/backups/personal-site/$(date -u +%Y%m%dT%H%M%SZ)"
bash scripts/backup.sh "$backup"
(cd "$backup" && sha256sum --strict -c SHA256SUMS)
```

备份包含 `database.dump`、`media.tar.gz` 和 `SHA256SUMS`。将完整目录加密复制到另一存储位置，同时通过独立的密钥保管方式保存环境变量、证书和版本信息。可以在服务器定时任务中使用绝对仓库路径和 COMPOSE_* 变量调用该脚本，并监控退出状态、保留周期和可用磁盘。

恢复前选择可验证来源的备份以及与备份一致的镜像和密钥。复制环境文件到受限的恢复文件，更换测试域名、端口和 TLS_DIR。选择独立且尚未使用的 COMPOSE_PROJECT_NAME 以获得全新卷。

```bash
export COMPOSE_PROJECT_NAME=personal-site-restore
export COMPOSE_ENV_FILES=.env.restore
export COMPOSE_FILE=compose.production.yml
docker compose up --wait -d db
bash scripts/restore.sh /absolute/path/to/backup
docker compose up --wait -d app nginx
```

恢复脚本检查校验和、目标库、媒体卷和应用运行状态。pg_restore 在单事务中执行。如果媒体恢复中断，保留失败现场，另选全新项目重试。核对已知管理员登录、文章数量、上传图片及其字节校验后再切换流量。备份后的新增数据需要单独核对。日常停机使用 `docker compose down`，保留命名卷。还原工具说明见 [PostgreSQL pg_restore](https://www.postgresql.org/docs/17/app-pgrestore.html)。
