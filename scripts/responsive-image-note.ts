import type { Payload } from 'payload'
import { paragraphs } from '../src/lib/paragraphs'
import { heading, paragraph, row, sourceLink } from './article-nodes'

const slug = 'responsive-cover-sizes'

export async function seedResponsiveImageNote(cms: Payload, category: number, project: number) {
  const match = await cms.find({
    collection: 'posts',
    draft: true,
    depth: 0,
    limit: 1,
    where: { slug: { equals: slug } },
  })
  if (match.docs.length) return

  const body = paragraphs()
  body.root.children = [
    paragraph(
      '一张在手机上显示为 354 像素宽的 Personal Site 项目封面，曾让 Chromium 请求 1,920 像素宽的图片。调整响应式图片配置后，同一位置请求的宽度降到了 384 像素。卡片在屏幕上占的地方没有变。',
    ),
    heading('同一张卡片，浏览器下载了多少？'),
    paragraph(
      '下面是本站 PR #29 的本地项目测试记录。测试在导入初始内容的首页进行，Chromium 视口宽 390 个 CSS 像素，设备像素比（DPR）为 1。两张封面的显示宽度都是 354 个 CSS 像素。表中记录候选图片的请求宽度，以及各自响应正文的编码字节数。',
    ),
    {
      type: 'table',
      version: 1,
      children: [
        row(['首页封面', '请求宽度（改前 → 改后）', '编码字节（改前 → 改后）'], true),
        row(['Personal Site', '1,920 → 384 px', '29,664 → 4,012 B']),
        row(['KuseCode', '1,080 → 384 px', '24,740 → 5,368 B']),
      ],
    },
    sourceLink('查看 PR #29 的原始测量记录', 'https://github.com/liwenjie200543/personal-site/pull/29'),
    heading('为什么同样宽的图片会选中不同文件？'),
    paragraph(
      '页面通过 srcset 列出不同宽度的候选文件，通过 sizes 提示图片在布局里占多宽。旧组件只给 Next.js 图像组件传入上传图片的尺寸。改动后，项目卡片也把自己的布局宽度传给组件。在宽度不超过 740 像素的视口中，提示宽度等于视口宽度减 36 像素。测试时用 390 减去 36，正好是 354。',
    ),
    paragraph(
      '对懒加载图片，支持 sizes="auto" 的浏览器可以根据实际布局取值。其他浏览器使用后面的宽度表达式。用候选文件的像素宽度除以显示宽度，就能估算清晰度。比如 384 ÷ 354 约等于 1.08，即每个 CSS 像素约有 1.08 个图像像素。DPR 为 2 时，同一显示宽度约需 708 个图像像素。浏览器会结合这个密度目标选择候选文件。这次测试中，手机上的 KuseCode 项目图集选中了 750 像素版本，点击图片仍可打开原始 WebP。',
    ),
    sourceLink(
      '查看固定版本的 Picture 组件和项目卡片宽度',
      'https://github.com/liwenjie200543/personal-site/blob/c1052eb4d2a0e203fa7d29c70c23e85fe9c4cc61/src/components/SiteContent.tsx#L7-L30',
    ),
    sourceLink(
      'HTML 标准中的响应式图片与自动宽度',
      'https://html.spec.whatwg.org/multipage/images.html#adaptive-images',
    ),
    heading('在浏览器里复核一次'),
    paragraph(
      '在首页滚动到精选作品。打开开发者工具控制台，运行下面的代码。displayWidth 是布局宽度，requestedWidth 是本站图像优化地址中的宽度参数。切换视口与 DPR 后重新加载页面，再比较两项读数。',
    ),
    {
      type: 'block',
      version: 2,
      format: '',
      fields: {
        blockType: 'Code',
        language: 'javascript',
        code: [
          'const img = document.querySelector(".project-visual img")',
          'await img.decode()',
          'console.table({',
          '  displayWidth: img.getBoundingClientRect().width,',
          '  requestedWidth: new URL(img.currentSrc).searchParams.get("w"),',
          '  dpr: window.devicePixelRatio,',
          '})',
        ].join('\n'),
      },
    },
    paragraph(
      '同一轮桌面测试中，两张封面各显示为 564 像素宽，浏览器都选择了 640 像素版本。表格里的字节数取自 PR #29 测试时的两张封面。若要重现这些数字，需要使用当时的图片文件。换一张封面，即使宽度相同，编码后的体积也可能不同。线上访客的缓存命中和整页载入耗时还需要单独测量。',
    ),
  ]
  await cms.create({
    collection: 'posts',
    data: {
      slug,
      title: '354 像素宽的封面，为什么请求了 1,920 像素的图片？',
      summary: '项目测试记录 · 从两张首页封面的实际请求，看布局宽度、sizes 和设备像素比如何影响浏览器选图。',
      category,
      relatedProjects: [project],
      body,
      _status: 'published',
    },
  })
}
