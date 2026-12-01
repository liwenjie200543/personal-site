# 整站验收

验收使用本地隔离的 PostgreSQL 17 和 GitHub Actions 的一次性服务容器。生产构建在 GitHub 托管的 Linux runner 上运行。Oracle 主机规格与正式上线状态留待站主授权后核实。

## 验证路径

新版视觉验收与对应截图见[前台视觉改版验收](qa/redesign/README.md)。

2026-12-02 的完整前端重构、84 张新旧截图、CI 与实际 Sites 发布记录见 [starter 改版验收](qa/starter/README.md)。

首次整站验收时，在桌面[浏览当时的首页](qa/homepage-desktop.webp)，或查看[390 像素宽的深色手机版](qa/homepage-mobile.webp)。首个精选作品 KuseCode 使用真实终端中的离线帮助画面。博客包含一篇明确标注的示例文章，以及基于本站浏览器测量的中文工程手记。

| 对象 | 验证方式 |
| --- | --- |
| 站主登录与媒体上传 | Playwright 在 Chromium 中提交登录表单，通过媒体库上传现场生成的 PNG，匿名读取上传结果，并解码验证尺寸 |
| 文章发布 | 在真实 Lexical 编辑器输入正文，等待数据库出现自动保存版本；匿名打开草稿及预览地址得到 404，登录会话可阅读预览；在后台发布后匿名访问正文与分类归档 |
| 作品与友链 | 在管理员界面创建资料，再从访客列表点击进入；按具体链接、标题和正文核对持久化内容 |
| 个人资料与首页 | 在个人资料页保存一句话介绍并在首页读取；在首页设置关闭精选作品，确认公开首页移除该模块 |
| 手机视口与阅读 | Chromium 390px 视口验证导航和深色模式；博客专项检查目录、代码高亮复制、分享、表格横向滚动和未发布内容隔离 |
| 工程与容器 | ESLint、TypeScript、单元及 PostgreSQL 集成测试、生产构建、真实 HTTP 和浏览器测试；独立生产栈工作流演练 TLS、迁移、容器重建及数据库与媒体恢复 |

## 可核实记录

### 2026 年 11 月 30 日整合验证

| 对象 | 实际结果 |
| --- | --- |
| 无障碍与布局 | Chromium 使用 320、390、768、1440 像素视口检查 10 个公开页面，共 40 组。稳定显示后，所运行的 axe WCAG A/AA 规则均未报告违规，页面均无横向溢出。长文里的表格和代码块另用键盘验证。[阅读修复](https://github.com/liwenjie200543/personal-site/pull/35) |
| 公开页面复验 | 从示例首页的可见链接遍历出 15 个站内页面和筛选地址。禁用脚本时核对了页面标题、canonical、RSS 入口、页内锚点和 9 个图片地址。另在 320×700、740×360、1024×768、1440×1000 视口逐一测试浅色和深色。120 次检查中，axe 默认启用的规则均未报告违规，均无页面级横向溢出。作品过滤器另在模拟系统强制配色下验证了选中标记与键盘焦点。[过滤器截图及 CI](https://github.com/liwenjie200543/personal-site/pull/64) |
| 浏览器兼容性 | 在 Windows 的 Playwright Firefox 155.0 和 WebKit 26.6 中，分别以 390 和 1280 像素视口打开同一组 10 个页面。检查了图片解码、键盘进入作品目录、中文后台首次注册页，以及关闭脚本后从未知文章返回首页。共 40 组公开页面检查。WebKit 测试使用桌面端引擎。[缺页验收](https://github.com/liwenjie200543/personal-site/pull/36) |
| 无脚本与手动复制 | 关闭 JavaScript 后验证了原生链接、系统深色和正文可读。在 320 像素触摸视口拒绝剪贴板写入，用键盘实际复制完整的分享链接、多行代码、邮箱，并核对剪贴板与原文一致。关闭弹窗后焦点返回原按钮。[浏览器用例与 CI](https://github.com/liwenjie200543/personal-site/pull/54) |
| 首页与归档标题 | Chromium 中验证介绍置顶、后移、隐藏和全部模块关闭四种首页配置，均有唯一且位于首位的主标题。作品、博客、分类及标签归档使用连续的一级、二级标题。[浏览器用例与 CI](https://github.com/liwenjie200543/personal-site/pull/56) |
| 首次交互 | 在 Chromium 和 WebKit 中延迟加载应用脚本。文章锚点可立即使用；脚本到达后，复制与主题按钮保持原位置，首次操作生效。Windows Firefox 和 WebKit 另验证手动复制弹窗的完整选区与关闭后的焦点。[双引擎 CI](https://github.com/liwenjie200543/personal-site/pull/58) |
| 窄屏阅读 | 390 像素视口下，工程手记的三列表格由 480 像素宽收至 354 像素，首次呈现即可读全三列。含长标识的技术表格仍可用键盘和触摸横滚。320 像素视口下，以真实 CMS 记录验证含长技术名称的作品和博客卡片，作品归档宽度从 433 恢复至 320 像素。[表格改前](qa/article-table-before.png) · [改后](qa/article-table-after.png) · [表格验证](https://github.com/liwenjie200543/personal-site/pull/62) · [卡片验证](https://github.com/liwenjie200543/personal-site/pull/61) |
| 较大目录 | 独立 PostgreSQL 测试库内有 205 篇已发布文章和 4 篇草稿。18 页归档返回 205 个唯一 slug，站点地图跨越单次 200 条查询边界收录全部公开文章。RSS 包含最近 30 篇，三处均无草稿。已发布文章另存新草稿时，匿名详情与 RSS 均保留已发布版本的信息，明确发布后才切换到新版。 |
| 图片与关联内容 | 390 像素视口、DPR 1 下，原测试的两张封面由合计 54,404 降至 9,380 字节。另一项带长文的数据库测试中，主文章查询对象由 947,723 降至 8,839 字节。前一个数字是原封面的浏览器响应体，后一个是 CMS 服务端对象的 UTF-8 序列化大小。[图片测量](https://github.com/liwenjie200543/personal-site/pull/29) · [查询测量](https://github.com/liwenjie200543/personal-site/pull/50) |
| 开发与生产容器 | Linux CI 从开发 Compose 配置启动 PostgreSQL 和 Next.js，执行迁移及可选内容初始化，从宿主读取真实作品和上传图片，并检查回环端口。另一套生产项目演练 HTTPS、后台登录、容器重建、备份及在独立卷中恢复。[容器运行记录](https://github.com/liwenjie200543/personal-site/actions/runs/46302720616) |
| 构建依赖 | 更新 PostCSS 后，在冻结的 lockfile 上分别运行完整审计与仅生产依赖审计，两次均报告未发现已知漏洞。[依赖更新](https://github.com/liwenjie200543/personal-site/pull/44) |

本机预览和浏览器观测使用开发服务。Linux CI 中的生产构建通过了 HTTP 及浏览器用例，包括 Chromium 和 WebKit 的首次交互。本轮运行记录显示 12 项单元测试、6 项 PostgreSQL 集成测试、16 项浏览器检查全部通过。站主可在后台添加教育经历、简历、LinkedIn、友链和真实文章。正式域名、TLS 证书及 Oracle 实例容量由站主在部署时核实。[应用检查](https://github.com/liwenjie200543/personal-site/actions/runs/46316536144) · [容器检查](https://github.com/liwenjie200543/personal-site/actions/runs/46316536175)

生产构建成功，Next.js 会输出 `Compiled with warnings`。在独立本地构建中读取 Webpack 的编译记录，确认 Payload 后台的 Sass 样式报告了 `Future import deprecation is not yet active`。当前 lockfile 使用 Sass 1.77.4，Payload 的 Next 集成为 `import` 配置了弃用提示静默选项。

### 11 月 30 日上午的本地运行记录

北京时间 03:12 至 09:24，每轮访问 13 个本机地址，覆盖首页、作品、博客、关于、友链、RSS、站点地图、robots、图片和预期返回 404 的地址。75 轮共完成 975 次路径检查，各轮均符合预期，RSS 的条件请求也均返回 304。

Chrome 使用新会话交替检查桌面与手机视口，共 12 轮。Firefox 在同一会话中完成 6 轮作品导航、浏览器后退、阅读文章和刷新后的主题保持检查。隔离测试数据库另完成 6 轮草稿、发布和撤回，RSS、站点地图和 ETag 均随发布状态更新。任务暂停后至 10:00 的时段没有连续采样记录。

### 分项运行记录

| 交付 | 结果证据 |
| --- | --- |
| 基础应用和 CI | [PR #9](https://github.com/liwenjie200543/personal-site/pull/9) · [运行记录](https://github.com/liwenjie200543/personal-site/actions/runs/46294959077) |
| CMS、草稿、权限与媒体 | [PR #10](https://github.com/liwenjie200543/personal-site/pull/10) · [运行记录](https://github.com/liwenjie200543/personal-site/actions/runs/46295600630) |
| 首页、个人资料、友链 | [PR #11](https://github.com/liwenjie200543/personal-site/pull/11) · [运行记录](https://github.com/liwenjie200543/personal-site/actions/runs/46296622724) · [桌面](qa/home-desktop.webp) · [手机](qa/home-mobile.webp) |
| 项目归档与案例 | [PR #14](https://github.com/liwenjie200543/personal-site/pull/14) · [应用检查](https://github.com/liwenjie200543/personal-site/actions/runs/46297616313) · [桌面](qa/projects-desktop.webp) · [手机](qa/project-mobile.webp) |
| 博客归档与阅读 | [PR #15](https://github.com/liwenjie200543/personal-site/pull/15) · [运行记录](https://github.com/liwenjie200543/personal-site/actions/runs/46297189495) · [桌面](qa/blog-desktop.webp) · [手机](qa/blog-mobile.webp) |
| SEO、RSS、sitemap 与发布刷新 | [PR #18](https://github.com/liwenjie200543/personal-site/pull/18) · [应用检查](https://github.com/liwenjie200543/personal-site/actions/runs/46298076327) |
| 生产容器、数据库与媒体备份恢复 | [PR #12](https://github.com/liwenjie200543/personal-site/pull/12) · [容器运行记录](https://github.com/liwenjie200543/personal-site/actions/runs/46297027631) |
| 已发布文章的相邻文章查询 | [PR #19](https://github.com/liwenjie200543/personal-site/pull/19) · [应用检查](https://github.com/liwenjie200543/personal-site/actions/runs/46298183443) |
| 首屏主题与导航状态 | [PR #20](https://github.com/liwenjie200543/personal-site/pull/20) · [应用检查](https://github.com/liwenjie200543/personal-site/actions/runs/46298442434) |
| 作品、开源贡献与可重复初始化 | [PR #21](https://github.com/liwenjie200543/personal-site/pull/21) · [应用检查](https://github.com/liwenjie200543/personal-site/actions/runs/46298786698) · [生产容器检查](https://github.com/liwenjie200543/personal-site/actions/runs/46298786671) · [实机截图](qa/contributions-desktop.webp) |
| 新安装的 KuseCode 离线终端封面 | [Issue #33](https://github.com/liwenjie200543/personal-site/issues/33) · [桌面 1440 × 900](qa/terminal-cover-desktop.webp) · [手机视口 390 × 844](qa/terminal-cover-mobile.webp) |
| 首页展示模块及公开卡片查询 | [PR #25](https://github.com/liwenjie200543/personal-site/pull/25) · [应用检查](https://github.com/liwenjie200543/personal-site/actions/runs/46299220338) |
| 移动端长文章与目录 | [PR #26](https://github.com/liwenjie200543/personal-site/pull/26) · [应用检查](https://github.com/liwenjie200543/personal-site/actions/runs/46299318953) |
| 整站浏览器验收与生产容器演练 | [PR #22](https://github.com/liwenjie200543/personal-site/pull/22) · [生产应用与 Chromium](https://github.com/liwenjie200543/personal-site/actions/runs/46298587143) · [容器与恢复](https://github.com/liwenjie200543/personal-site/actions/runs/46298587155) · [最新提交检查](https://github.com/liwenjie200543/personal-site/pull/22/checks) |

首次整站验收（PR #22）在 Windows 上使用 Node.js 24.22.3、pnpm 10.34.9、本机 Google Chrome、独立 PostgreSQL 和 Next.js 开发服务。当时的五条浏览器用例全部通过，涵盖从后台 Preview 链接打开草稿并在新窗口阅读正文。保持开发服务运行时，另一个终端执行 `pnpm test:integration` 后正常退出。对应的 Linux CI 通过了这五条用例，独立容器检查完成了 HTTPS、数据持久化、备份和还原。

## 在独立环境复验

在本机创建名为 `personal_site_test` 的专用 PostgreSQL 库。当前 shell 的 `DATABASE_URL` 必须指向这个库，`SITE_URL` 必须与实际启动的本机 HTTP 服务一致。设置独立的 `PAYLOAD_SECRET` 及仅供测试的 `MEDIA_DIR`。应用进程与测试进程需要相同的环境变量。

```sh
pnpm install --frozen-lockfile
pnpm payload migrate
pnpm seed:demo
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm build
pnpm exec playwright install chromium webkit
pnpm start
```

保留服务，在第二个终端使用同一组测试环境变量运行 `pnpm test:browser`。Linux runner 使用 `pnpm exec playwright install --with-deps chromium webkit` 同时安装浏览器系统库。测试创建独立账号和随机内容，读取渲染结果后清理测试记录。若本机已安装 Google Chrome，可将 `PLAYWRIGHT_CHANNEL` 设置为 `chrome` 复验。完整生产编排和还原过程见[部署手册](DEPLOYMENT.md)。

生产主机上的证书、容量、域名解析及网络规则需要上线负责人检查。真实个人资料和外部网站的可用性由站主管理。
