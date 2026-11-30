import { getSiteLanguage } from '@/lib/site-language'
import type { HomePage } from '../payload-types'
import { SiteIcon } from './SiteIcon'

export async function ContributionList({items}: {items: NonNullable<HomePage['contributions']>}) {
  const { t } = await getSiteLanguage()
  return <ul className="contributions">
    {items.map(item => {
      const number = item.prURL?.match(/^https:\/\/github\.com\/[^/]+\/[^/]+\/pull\/(\d+)\/?(?:[?#].*)?$/i)?.[1]
      const label = number ? 'PR #'+number : '查看 PR'
      return <li key={item.id || item.prURL || item.project}>
        <h3>{t(item.project)}</h3>
        <p className="contribution-summary">{t(item.summary)}</p>
        <div className="contribution-result">{item.result && <span>{t(item.result)}</span>}
          {item.prURL && <a href={item.prURL} aria-label={t(item.project)+' · '+t(label)}><SiteIcon name="branch"/>{t(label)}</a>}
        </div>
      </li>
    })}
  </ul>
}
