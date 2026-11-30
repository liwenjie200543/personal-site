import type { HomePage } from '../payload-types'
import { SiteIcon } from './SiteIcon'

export function ContributionList({items}: {items: NonNullable<HomePage['contributions']>}) {
  return <ul className="contributions">
    {items.map(item => {
      const number = item.prURL?.match(/^https:\/\/github\.com\/[^/]+\/[^/]+\/pull\/(\d+)\/?(?:[?#].*)?$/i)?.[1]
      const label = number ? 'PR #'+number : '查看 PR'
      return <li key={item.id || item.prURL || item.project}>
        <h3>{item.project}</h3>
        <p className="contribution-summary">{item.summary}</p>
        <div className="contribution-result">{item.result && <span>{item.result}</span>}
          {item.prURL && <a href={item.prURL} aria-label={item.project+' · '+label}><SiteIcon name="branch"/>{label}</a>}
        </div>
      </li>
    })}
  </ul>
}

