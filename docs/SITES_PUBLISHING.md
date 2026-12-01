# 公开展示快照发布

当前公开地址为 [Li Wenjie Portfolio](https://li-wenjie-portfolio.upperscarf16.chatgpt.site/)。这是独立的 Sites 静态版本；GitHub 合并不会自动更新它。Next/Payload 的后台、PostgreSQL、鉴权、草稿和发布仍按 [生产部署手册](DEPLOYMENT.md) 运行。

## 导出公开内容

先启动经过验证的 Next 应用，连接需要展示的 CMS 数据。导出只读取匿名公开页面和发现文件，不读取管理员会话、草稿或数据库。不要用测试库代替真实展示内容。输出目录必须是新建的发布产物目录，不可指向仓库根目录、媒体目录或数据库目录。

在已有 ego-browser 任务空间中调用仓库脚本：

```js
import { exportPublicSite } from '/absolute/repository/scripts/export-sites.mjs'
const task = await taskSpace(existingTaskId)
const page = task.page(existingPageId)
await exportPublicSite({
  page,
  origin: 'http://127.0.0.1:3000',
  hosted: 'https://li-wenjie-portfolio.upperscarf16.chatgpt.site',
  outDir: '/absolute/artifacts/new-release/dist',
  repoRoot: '/absolute/repository',
  nodeExecutable: '/absolute/path/to/node',
})
```

Windows 使用 UTF-8 `.mjs` 文件和 `file:///F:/...` 导入地址。`nodeExecutable` 使用项目锁定的 Node 版本；图片处理在独立进程执行。导出会遍历双语公开路由、分类和分页，保存优化 WebP、字体、样式及轻量交互脚本，重写 canonical、hreflang、OG、RSS、sitemap 和 robots。生成的 `export-report.json` 记录实际路由数量。

网站内容继续由 CMS 管理。更新内容后重新导出和发布，不直接修改生成 HTML。项目分类查询在静态版本映射为 `/projects/category/<slug>`，分页映射为 `/page/<number>`；原查询地址在启用 JavaScript 时转至相应静态地址。Next 的原有查询路由不变。

Mermaid 在导出时预渲染两套主题 SVG；静态访客无需下载 Mermaid。没有脚本时仍可阅读源码、正文、代码、目录和图片原图。复制、移动菜单和图片弹窗由 `scripts/sites-runtime.js` 增强；无脚本时导航直接展开，复制按钮隐藏。

## 验证与发布

```sh
node scripts/verify-sites.mjs /absolute/artifacts/new-release/dist https://li-wenjie-portfolio.upperscarf16.chatgpt.site /absolute/artifacts/links.json
```

验证器检查导出的页面、站内链接、锚点、资源、标题层级、canonical 和本地地址泄露。再用本地静态 HTTP 服务检查菜单、复制、主题、语言切换、图片查看、键盘滚动和无脚本回退；保存指定视口和主题截图。外部链接另行检查，不能把站内验证计数当成外站可用性结果。

1. 使用 Sites 的 source repository workflow 打开现有源仓库。读取 `.openai/hosting.json`，确认 `project_id` 为 `appgprj_6b0d20d793b88191b7e9428509b7d860`，保留当前 public audience。
2. 将验证完成的输出同步到该源仓库的 `dist`。使用仓库工作流提交、推送确切源状态并打包；凭据仅通过标准输入传入，不写入文件或日志。
3. 用返回的完整 `commit_sha` 和产物压缩包调用 `save_site_version`，再以返回的版本 ID 调用 `deploy_site_version`。若结果未终结，按返回的 deployment ID 查询状态。
4. 在真实公开域名检查页面、导航、主题、语言、复制、图片和发现文件。保存版本、部署 ID、提交及结果。失败时保留上个已知版本，不以 GitHub 合并代替上线结果。

静态站不提供 `/admin`、登录、实时草稿预览或数据库写入；这些能力保留在原 Next/Payload 应用。本轮发布不包含 Oracle 主机部署。
