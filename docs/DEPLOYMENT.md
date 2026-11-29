# Oracle 部署准备

生产目标为单台 Oracle Cloud 主机。CPU 架构、核数、内存、磁盘、发行版、Docker 版本、域名与证书均待站主核实。在授权部署前保持生产主机独立。

目标流量路径为访客经 HTTPS 到 Nginx，代理访问 Next.js 与 Payload，应用通过容器内网连接 PostgreSQL。数据库与上传目录使用持久卷。生产配置、受控迁移和可执行的备份恢复演练由 [Issue #7](https://github.com/liwenjie200543/personal-site/issues/7) 交付。

首次建立管理员应先使用本地或私有入口，确认账号后再开放反向代理。
