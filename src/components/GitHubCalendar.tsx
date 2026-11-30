'use client'

import Image from 'next/image'
import { useState } from 'react'
import { SiteIcon } from './SiteIcon'

export function GitHubCalendar({ profileURL }: { profileURL: string }) {
  const [failed, setFailed] = useState(false)
  const username = /^https?:\/\/(?:www\.)?github\.com\/([a-z\d](?:[a-z\d-]{0,37}[a-z\d])?)\/?(?:[?#].*)?$/i
    .exec(profileURL.trim())?.[1]
  if (!username) return null

  return <section id="github" className="home-section github-calendar" aria-labelledby="github-heading">
    <h2 id="github-heading">GitHub</h2>
    <div className="calendar-card">
      {failed ? <p role="status">贡献日历暂时无法加载，可前往 GitHub 查看。</p> :
        <div className="calendar-scroll" role="region" aria-label="近一年贡献日历，可横向滚动" tabIndex={0}>
          <Image unoptimized loading="lazy" width={663} height={104}
            src={'https://ghchart.rshah.org/2563eb/' + username}
            alt={username + ' 近一年的 GitHub 贡献日历，蓝色越深表示当天贡献越多'}
            onError={() => setFailed(true)} />
        </div>}
    </div>
    <a className="secondary" href={'https://github.com/' + username} target="_blank" rel="noopener noreferrer">
      <SiteIcon name="github"/>查看 GitHub<span className="sr-only">（在新标签页打开）</span>
    </a>
  </section>
}
