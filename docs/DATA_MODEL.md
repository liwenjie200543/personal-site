# 内容模型

Payload 注册以下七个集合和三个 Globals。迁移创建数据库结构，并写入三条可编辑的初始分类。

| 集合 | 数据与关系 | 访问规则 |
| --- | --- | --- |
| Users | Payload email/password 认证及会话 | 首个管理员初始化，之后仅管理员管理用户 |
| Posts | 标题、唯一 slug、摘要、封面 Media、正文 Lexical、分类、多个标签、发布状态与日期、精选、SEO、相关文章和项目 | 管理员写，访客读已发布版本；草稿仅管理员预览 |
| Projects | 名称、唯一 slug、简介、案例章节、Media 封面和截图库、技术栈、分类、状态、在线/源码 URL、精选、排序、SEO | 管理员维护，公开案例可读 |
| Categories | 名称、唯一 slug | 后台可改；初始文章分类为技术实践、项目与开源、生活与思考 |
| Tags | 名称、唯一 slug，与文章多对多 | 管理员维护，公开可读 |
| Friends | 名称、URL、Logo Media、简介、排序、可见性 | 访客仅读可见记录 |
| Media | 文件、MIME、尺寸、替代文本 | 管理员上传；公开素材可读取，私密资料不应上传为公开媒体 |

| Global | 编辑内容 |
| --- | --- |
| Profile | 姓名、头像、介绍、定位、教育、技术方向与能力、兴趣、简历、GitHub、LinkedIn、Email |
| SiteSettings | 站名、Logo、favicon、导航、页脚、默认 SEO |
| HomePage | 模块顺序和开关、精选 Projects 与 Posts、近期动态、开源贡献说明/PR/成果 |

数据库存储元数据与关系，媒体卷存储字节。两者需配套备份。
