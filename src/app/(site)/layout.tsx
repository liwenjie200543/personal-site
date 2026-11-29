import type { ReactNode } from 'react'
import './site.css'

export const metadata = { title: 'Li Wenjie · 个人网站', description: '作品、技术写作与个人近况。' }
export default function SiteLayout({ children }: { children: ReactNode }) {
  return <html lang="zh-CN"><body>{children}</body></html>
}
