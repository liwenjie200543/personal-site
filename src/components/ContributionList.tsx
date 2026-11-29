import type { HomePage } from '../payload-types'

export function ContributionList({items}: {items: NonNullable<HomePage['contributions']>}) {
  return <ul className="contributions">
    {items.map(item => {
      const number = item.prURL?.match(/^https:\/\/github\.com\/[^/]+\/[^/]+\/pull\/(\d+)\/?(?:[?#].*)?$/i)?.[1]
      const label = number ? 'PR #'+number : '查看 PR'
      return <li key={item.id || item.prURL || item.project}>
        <div className="contribution-project"><h3>{item.project}</h3>{item.result && <p>{item.result}</p>}</div>
        <p className="contribution-summary">{item.summary}</p>
        {item.prURL && <a className="contribution-link" href={item.prURL} aria-label={item.project+' · '+label}>{label}</a>}
      </li>
    })}
  </ul>
}
