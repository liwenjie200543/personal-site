import './project-entry.css'

// Thin bathymetric contours frame the image without covering its pixels.
export function ProjectTides() {
  return (
    <svg className="project-tides" viewBox="0 0 600 340" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <path fill="currentColor" opacity=".11" d="M0 237C96 188 81 334 203 295S361 363 491 295Q556 268 600 302V340H0Z"/>
      <g stroke="currentColor" opacity=".33">
        {[0, 1, 2, 3, 4, 5, 6].map(i => (
          <path key={i} transform={'translate(' + i * 5 + ' ' + i * 9 + ')'}
            d="M-50 224C42 169 80 309 178 287S307 313 369 315S529 228 619 302M234 -76C355 19 379 102 503 44S595 112 630 146"/>
        ))}
      </g>
    </svg>
  )
}
