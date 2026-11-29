# Issue 计划

下表对应 GitHub 原生 blocked-by 关系。箭头从前置任务指向依赖它的任务。

| 里程碑 | Issue | 前置 |
| --- | --- | --- |
| M1 | [#1 基础应用、数据库与 CI](https://github.com/liwenjie200543/personal-site/issues/1) | 无 |
| M1 | [#31 CI 的 pnpm 安装步骤](https://github.com/liwenjie200543/personal-site/issues/31) | #1 |
| M1 | [#42 CSS 构建依赖更新](https://github.com/liwenjie200543/personal-site/issues/42) | #1 |
| M1 | [#2 内容模型和媒体](https://github.com/liwenjie200543/personal-site/issues/2) | #1 |
| M2 | [#40 中英文后台](https://github.com/liwenjie200543/personal-site/issues/40) | #2、#8 |
| M2 | [#3 视觉系统、首页、关于、友链](https://github.com/liwenjie200543/personal-site/issues/3) | #2 |
| M2 | [#34 公开个人资料与联系入口](https://github.com/liwenjie200543/personal-site/issues/34) | #3、#13 |
| M2 | [#4 作品浏览](https://github.com/liwenjie200543/personal-site/issues/4) | #2、#3 |
| M2 | [#5 博客阅读](https://github.com/liwenjie200543/personal-site/issues/5) | #2、#3 |
| M2 | [#24 手机长文目录](https://github.com/liwenjie200543/personal-site/issues/24) | #5 |
| M2 | [#28 响应式媒体尺寸](https://github.com/liwenjie200543/personal-site/issues/28) | #4、#13 |
| M2 | [#6 SEO、订阅、更新](https://github.com/liwenjie200543/personal-site/issues/6) | #3、#4、#5 |
| M2 | [#47 默认标签页图标](https://github.com/liwenjie200543/personal-site/issues/47) | #3、#6 |
| M2 | [#13 已核实的作品与开源贡献](https://github.com/liwenjie200543/personal-site/issues/13) | #3、#4 |
| M2 | [#27 中文缺页导航](https://github.com/liwenjie200543/personal-site/issues/27) | #3、#4、#5 |
| M2 | [#16 文章上下篇查询](https://github.com/liwenjie200543/personal-site/issues/16) | #5 |
| M2 | [#57 First-use control readiness](https://github.com/liwenjie200543/personal-site/issues/57) | #53 |
| M2 | [#53 Progressive visitor controls](https://github.com/liwenjie200543/personal-site/issues/53) | #5、#17 |
| M2 | [#17 首屏主题和导航状态](https://github.com/liwenjie200543/personal-site/issues/17) | #3 |
| M2 | [#33 KuseCode terminal cover](https://github.com/liwenjie200543/personal-site/issues/33) | #13 |
| M2 | [#23 Homepage card projections](https://github.com/liwenjie200543/personal-site/issues/23) | #3、#13 |
| M2 | [#39 Responsive image engineering note](https://github.com/liwenjie200543/personal-site/issues/39) | #5、#28 |
| M2 | [#59 Responsive article tables](https://github.com/liwenjie200543/personal-site/issues/59) | #30、#39 |
| M2 | [#30 Keyboard scrolling in articles](https://github.com/liwenjie200543/personal-site/issues/30) | #5 |
| M2 | [#48 Public detail relationship projections](https://github.com/liwenjie200543/personal-site/issues/48) | #4、#5、#23 |
| M2 | [#60 Technical card title wrapping](https://github.com/liwenjie200543/personal-site/issues/60) | #4、#5 |
| M2 | [#63 High-contrast project filters](https://github.com/liwenjie200543/personal-site/issues/63) | #4 |
| M2 | [#55 Accessible homepage and archive headings](https://github.com/liwenjie200543/personal-site/issues/55) | #3、#4、#5 |
| M3 | [#7 生产容器与 Oracle 部署准备](https://github.com/liwenjie200543/personal-site/issues/7) | #1、#2 |
| M1 | [#45 开发容器实机验证](https://github.com/liwenjie200543/personal-site/issues/45) | #1、#7 |
| M3 | [#8 整站验收与维护说明](https://github.com/liwenjie200543/personal-site/issues/8) | #6、#7 |

```mermaid
flowchart LR
  I1 --> I31["31 CI 的 pnpm 安装步骤"]
  I1 --> I42["42 CSS 构建依赖更新"]
  I1["1 基础应用"] --> I2["2 内容模型"]
  I2 --> I3["3 视觉与首页"]
  I3 --> I34["34 公开个人资料"]
  I13 --> I34
  I2 --> I4["4 作品"]
  I3 --> I4
  I2 --> I5["5 博客"]
  I3 --> I5
  I5 --> I39["39 Responsive image engineering note"]
  I28 --> I39
  I30 --> I59["59 Responsive article tables"]
  I39 --> I59
  I5 --> I30["30 Keyboard scrolling in articles"]
  I5 --> I24["24 手机长文目录"]
  I4 --> I28["28 响应式媒体尺寸"]
  I13 --> I28
  I3 --> I6["6 SEO 与订阅"]
  I4 --> I6
  I5 --> I6
  I3 --> I47["47 默认标签页图标"]
  I6 --> I47
  I1 --> I7["7 部署准备"]
  I1 --> I45["45 开发容器实机验证"]
  I7 --> I45
  I2 --> I7
  I5 --> I16["16 上下篇查询"]
  I53 --> I57["57 First-use control readiness"]
  I5 --> I53["53 Progressive visitor controls"]
  I17 --> I53
  I3 --> I17["17 首屏主题和导航"]
  I6 --> I8["8 验收"]
  I7 --> I8
  I2 --> I40["40 中英文后台"]
  I8 --> I40
  I3 --> I13["13 核实作品与贡献"]
  I4 --> I13
  I3 --> I27["27 中文缺页导航"]
  I4 --> I27
  I5 --> I27
  I13 --> I33["33 KuseCode terminal cover"]
  I3 --> I23["23 Homepage card projections"]
  I13 --> I23
  I4 --> I48["48 Detail relationship projections"]
  I5 --> I48
  I23 --> I48
  I3 --> I55["55 Accessible heading hierarchy"]
  I4 --> I55
  I5 --> I55
  I4 --> I60["60 Technical card title wrapping"]
  I5 --> I60
  I4 --> I63["63 High-contrast project filters"]
```

每个 Issue 使用 `feature/issue-编号-描述`。PR 指向 main，正文用 Closes 关联 Issue。CI 成功并取得站主授权后合并，再删除临时分支。main 现有签名规则由仓库维护者管理。
