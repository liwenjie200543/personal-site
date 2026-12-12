'use client'

import Image from 'next/image'
import { useState } from 'react'
import { SiteIcon } from './SiteIcon'

export function GitHubCalendar({ profileURL, en = false }: { profileURL: string; en?: boolean }) {
  const [failed, setFailed] = useState(false)
  const username = /^https?:\/\/(?:www\.)?github\.com\/([a-z\d](?:[a-z\d-]{0,37}[a-z\d])?)\/?(?:[?#].*)?$/i
    .exec(profileURL.trim())?.[1]
  if (!username) return null

  return <section id="github" className="github-calendar" aria-labelledby="github-heading">
    <div className="calendar-heading">
      <h3 id="github-heading">{en ? 'A year on GitHub' : '在 GitHub 的这一年'}</h3>
      <a href={'https://github.com/' + username} target="_blank" rel="noopener noreferrer">
        <SiteIcon name="github"/>{en ? 'View GitHub' : '查看 GitHub'}
        <span className="sr-only">{en ? ' (opens in a new tab)' : '（在新标签页打开）'}</span>
      </a>
    </div>
    <div className="calendar-card">
      {failed ? <p role="status">{en ? 'The calendar is unavailable. View contributions on GitHub.' : '贡献日历暂时无法加载，可前往 GitHub 查看。'}</p> :
        <div className="calendar-scroll" role="region" aria-label={en ? 'Contribution calendar for the past year, scroll horizontally' : '近一年贡献日历，可横向滚动'} tabIndex={0}>
          <Image unoptimized loading="lazy" width={663} height={104}
            src={'https://ghchart.rshah.org/2563eb/' + username}
            alt={en ? username + '’s GitHub contributions over the past year. Darker blue means more contributions.' : username + ' 近一年的 GitHub 贡献日历，蓝色越深表示当天贡献越多'}
            onError={() => setFailed(true)} />
        </div>}
    </div>
  </section>
}
