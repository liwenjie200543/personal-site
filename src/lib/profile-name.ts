import type { Translate } from './site-language'

export function profileName(name: string, { en, t }: { en: boolean; t: Translate }) {
  if (!en && ['Wenjie Li', 'Li Wenjie', '李文杰'].includes(name)) {
    return { heading: 'Li Wenjie', greeting: '你好，我是李文杰' }
  }
  return { heading: t(name), greeting: en ? 'Hi, I’m' : '你好，我是' }
}
