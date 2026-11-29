import type {Post} from '../src/payload-types'
import {paragraphs} from '../src/lib/paragraphs'

const paragraph = (text:string) => paragraphs(text).root.children[0]
const heading = (text:string) => ({...paragraph(text), type:'heading', tag:'h2'})

function row(texts:string[], header=false) {
  return {type:'tablerow',version:1,children:texts.map(text=>({
    type:'tablecell',version:1,headerState:header ? 1 : 0,colSpan:1,rowSpan:1,children:[paragraph(text)],
  }))}
}

export function demoArticle(): Post['body'] {
  const state=paragraphs()
  state.root.children=[
    paragraph('这是一篇可替换的示例文章。以本站的文章为例，从编辑者和访客两侧看一次完整的发布流程。'),
    heading('先把想法保存下来'),
    paragraph('创建文章时填写标题、摘要与分类。编辑器会自动保存草稿，管理员也可以主动保存，在预览页检查段落、图片和代码。'),
    heading('草稿、预览与公开版本'),
    {type:'table',version:1,children:[
      row(['状态','编辑者看到的内容','访客看到的内容'],true),
      row(['首次保存草稿','最新草稿','文章尚未公开']),
      row(['发布文章','已发布版本','可从博客归档进入正文']),
      row(['发布后继续编辑','最新草稿及已发布版本','最近一次发布的版本']),
    ]},
    heading('公开查询怎样读取文章'),
    paragraph('访客打开博客时，应用使用公开访问权限查询已发布文章。这个精简示例保留了决定可见范围的参数。'),
    {type:'block',version:2,format:'',fields:{blockType:'Code',language:'typescript',code:[
      'const posts = await cms.find({', "  collection: 'posts',", '  draft: false,', '  overrideAccess: false,',
      "  where: { _status: { equals: 'published' } },", '})',
    ].join('\n')}},
    {type:'quote',version:1,children:paragraph('发布后再修改文章时，先保存草稿，等新内容准备好之后再发布。').children},
  ]
  return state
}
