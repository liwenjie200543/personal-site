# 前端改版验收记录

日期：2026-12-02（Asia/Shanghai）。架构、许可检查、迁移边界与组件映射见 [FRONTEND_REDESIGN.md](../../FRONTEND_REDESIGN.md)。发布方法见 [SITES_PUBLISHING.md](../../SITES_PUBLISHING.md)。

## 范围与事实

保留 Next.js / React / TypeScript / Tailwind、Payload、PostgreSQL、原路由、双语、SEO、后台、草稿、预览和发布。没有数据库 schema 变更，没有生产数据删除或 Oracle 主机部署。参考项目未发现明确许可证，因此本轮独立实现视觉和交互，没有复制其源码或素材；本地 Manrope 字体保留 OFL 许可。

首页改为居中身份介绍、单一精选项目区、行式开源记录和统一页脚。空首页模块按实际内容省略；CMS 继续控制模块顺序、显示开关、精选内容和个人信息。项目、博客、关于、友链共用同一套导航、字体、间距、颜色与深浅主题。

文章增加阅读时间、活动目录项、图片放大和 Mermaid。保留已有代码高亮、代码/分享复制、表格与代码键盘滚动、分类标签、相邻文章、关联项目及鉴权预览。有效/无效图表、主题变更、图片键盘操作和无脚本回退由独立测试库验证；图表导出也验证了两套不同主题 SVG，见 [diagram-export.json](diagram-export.json)。测试样本已清理，未发布到展示站。

## 截图矩阵

`before/` 来自更新前的真实公开 Sites；`after/` 来自发布后的真实公开 Sites。每个目录各 42 张完整页面截图，按 `<页面>-<视口>-<主题>.png` 命名。视口为 desktop 1440×900、mobile 390×844、narrow 320×740，主题为 light / dark。截图使用 DPR 1；完整页面图片高度超过视口高度。

| 页面 | 路径 | 核对重点 |
| --- | --- | --- |
| home | `/` | 主标题、真实头像、两项不同项目、开源行、外部日历、无空首页区块 |
| projects | `/projects` | 分类换行、完整标题、项目封面与入口 |
| project | `/projects/kusecode` | 案例头部、正文层级、图库和放大入口 |
| blog | `/blog` | 日期、摘要、分类、示例文章标识 |
| article | `/blog/responsive-cover-sizes` | 中文长标题、右侧/移动目录、正文、表格和代码 |
| about | `/about` | 实际简介、关注方向、技能和联系；空教育与简历字段不展示 |
| friends | `/friends` | 无公开友链的真实空状态，不填充虚构条目 |

42 组新截图已逐组查看，另放大核对首页、文章和窄屏项目卡。记录中的页面均无横向溢出、缺失图片和浏览器控制台错误。长代码与宽表格在自己的区域内滚动，不撑宽页面。原项目封面保留为真实历史截图，没有为改版伪造项目素材。

原始结果见 [after/checks.json](after/checks.json) 和 [before/checks.json](before/checks.json)。首次开发态截图脚本在水合前修改 `loading` 引发的告警已通过改为等待水合和原生滚动消除；这里保存的是重拍结果。截图浏览器发生的单次抓图超时已补拍，不计为站点故障。

## 交互和链接

本地静态版本的 12 项交互验收见 [static-interactions.json](static-interactions.json)：菜单开合与 Esc 焦点恢复、跨页主题保持、目录锚点、语言保留路径/锚点、英文分享 URL、复制失败手动回退、图片 150% 放大与关闭、旧分类查询跳转、无脚本阅读导航。复制成功分支通过捕获 Clipboard API 调用验证内容；真实 Clipboard API 和移动手动复制另由现有浏览器回归覆盖。

30 个静态双语内容页、2 个中英文 404 页，以及 973 处站内页面/锚点/资源引用检查通过，未发现 localhost 或 Next 开发资源残留，见 [static-links.json](static-links.json)。9 个外部地址 HTTP 200；OpenHands PR 的直连请求出现网络失败，已通过 GitHub REST 确认该 PR 存在且已合并，见 [external-links.json](external-links.json)。外站检查只是本次采样，不保证后续可用性。

现有 HTTP/浏览器测试继续覆盖 `/en`、分类与标签、RSS、sitemap、robots、404、后台与鉴权预览。当前真实展示内容无标签条目，标签路径在独立测试数据下验证，不新增空内容凑页面。

## 工程检查与修复

`pnpm lint`、`pnpm typecheck`、17 项单元测试、6 项独立 PostgreSQL 集成测试和生产构建均通过。构建使用 Node 24.22.3 / pnpm 10.34.9；浏览器实测使用 Edge Chromium 和 Playwright WebKit。

完整浏览器回归发现的 WebKit 菜单 Esc 问题已改为展开期间监听窗口按键；文章缩略图恢复原有移动比例；HTTP 英文首页断言更新为实际 CTA 文案。修复后相关 16 项浏览器/HTTP 测试全部通过。管理员登录、真实图片上传、Lexical 自动保存、私密预览、发布、个人资料、友链、模块排序/开关、长技术标题均在独立测试库实际执行。

每个阶段在 feature 分支通过 PR 进入 main，合并前核对该提交的 Application checks 和 Production container checks。Issues 依赖为 [#72](https://github.com/liwenjie200543/personal-site/issues/72) → [#73](https://github.com/liwenjie200543/personal-site/issues/73) → [#74](https://github.com/liwenjie200543/personal-site/issues/74) → [#75](https://github.com/liwenjie200543/personal-site/issues/75)。阶段 PR：[架构 #76](https://github.com/liwenjie200543/personal-site/pull/76)、[首页 #77](https://github.com/liwenjie200543/personal-site/pull/77)、[阅读 #78](https://github.com/liwenjie200543/personal-site/pull/78)。

前三阶段已在两项检查通过后合并。首页应用 CI：[46723572294](https://github.com/liwenjie200543/personal-site/actions/runs/46723572294)；容器 CI：[46723572335](https://github.com/liwenjie200543/personal-site/actions/runs/46723572335)。阅读应用 CI：[46723579501](https://github.com/liwenjie200543/personal-site/actions/runs/46723579501)，完整浏览器回归 17/17；容器 CI：[46723579458](https://github.com/liwenjie200543/personal-site/actions/runs/46723579458)。

## 发布边界与已知限制

公开地址：[Li Wenjie Portfolio](https://li-wenjie-portfolio.upperscarf16.chatgpt.site/)。这是从同一 CMS 公开内容生成的静态快照。后台编辑、数据库、鉴权和实时预览保留在 Next/Payload 服务，未嵌入 Sites。后续 CMS 更新需要再次导出发布。

Sites 第 5 版已于北京时间 2026-12-02 03:23 发布成功，保留 public audience。确切版本、源提交和部署 ID 见 [publication.json](publication.json)。线上 12 项交互复验通过，见 [online-interactions.json](online-interactions.json)。Sites 会给目录 URL 添加尾斜杠，语言切换仍保留相同页面和锚点。

发布后的浏览器同源 HTTP 检查 9/9 符合预期，含 RSS、sitemap、robots、分类与真实 404，见 [online-http.json](online-http.json)。本机 Node 裸 HTTP 请求被 Cloudflare 返回 403（页面标题为 `Attention Required! | Cloudflare`），记录保存在 [online-http-node.json](online-http-node.json)。这与正常浏览器的页面可用性分开记录；没有据此声称验证了搜索爬虫的外部访问能力，也没有修改平台防护策略。

没有公开简历和友链时保持真实空状态；GitHub 贡献日历依赖外站，失败时显示说明与 GitHub 入口；当前 CMS 英文采用已有词典及原文回退，不自动翻译未来新增内容。既有控制台邮件适配器及 Oracle 部署条件见原部署手册，未声称完成这些范围之外的配置。
