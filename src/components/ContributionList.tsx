import { getSiteLanguage } from '@/lib/site-language'
import type { ContributionModel } from '../lib/content-models'
import { SiteIcon } from './SiteIcon'

export async function ContributionList({items}: {items: ContributionModel[]}) {
  const { t } = await getSiteLanguage()
  return <ul className="contributions">
    {items.map(item => {
      const number = item.prURL?.match(/^https:\/\/github\.com\/[^/]+\/[^/]+\/pull\/(\d+)\/?(?:[?#].*)?$/i)?.[1]
      const label = number ? 'PR #' + number : t('查看 PR')
      return <li key={item.id || item.prURL || item.project}>
        <span className="contribution-node" aria-hidden="true"><SiteIcon name="branch"/></span>
        <div className="contribution-heading">
          <h3>{t(item.project)}</h3>
          {item.result && <span className="contribution-result">{t(item.result)}</span>}
        </div>
        <p className="contribution-summary">{t(item.summary)}</p>
        {item.prURL && <a href={item.prURL} aria-label={t(item.project) + ' · ' + label}>
          {label}<SiteIcon name="external"/>
        </a>}
      </li>
    })}
  </ul>
}
