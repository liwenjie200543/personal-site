const symbols = {
  sail: (
    <g shapeRendering="geometricPrecision">
      <path d="M8.2.6 1.4 11l6.8-.9z" />
      <path fill="var(--pixel-mid)" d="m9.15 2 5.2 8.7-5.2-.6z"/>
      <path d="M.6 12.1q6.1-.4 14.8-.95l-2.6 2.75q-4.5 1.65-10.25.1z"/>
      <circle cx="12.9" cy="3.2" r="1.45" fill="#ed8948"/>
    </g>
  ),
  folder: (
    <>
      <path d="M1 2h6v1h1v1h7v2h1v7h-1v1H1v-1H0V3h1z" />
      <path fill="var(--pixel-light)" d="M1 3h5v1h1v1h7v1H1z" />
      <path fill="var(--pixel-mid)" d="M1 7h14v6H1z" />
      <path fill="var(--pixel-light)" d="M2 7h12v1H2z" />
    </>
  ),
  branch: (
    <>
      <path fillRule="evenodd" d="M1 1h5v5H4v4h2v5H1v-5h1V6H1zm2 2v1h1V3zm0 9v1h1v-1zM10 2h5v5h-2v2h-1v1H7V8h4V7h-1zm2 2v1h1V4z" />
    </>
  ),
  note: (
    <>
      <path d="M2 1h9v1h1v1h1v1h1v11H2z" />
      <path fill="var(--pixel-light)" d="M3 2h7v3h3v9H3z" />
      <path d="M5 5h3v1H5zm0 3h6v1H5zm0 3h5v1H5z" />
    </>
  ),
  letter: (
    <>
      <path d="M1 4h14v1h1v9h-1v1H1v-1H0V5h1z"/>
      <path fill="var(--pixel-light)" d="M1 5h14v9H1z"/>
      <path d="M1 6h2v1H1zm2 1h2v1H3zm2 1h6v1H5zm6-1h2v1h-2zm2-1h2v1h-2z"/>
      <path fill="#ff8154" d="M5 1h2v1h2V1h2v1h1v3h-1v1h-1v1H9v1H7V7H6V6H5V5H4V2h1z"/>
    </>
  ),
  message: (
    <>
      <path d="M2 1h12v1h1v1h1v7h-1v1h-1v1H8v1H7v1H6v1H3v-3H2v-1H1v-1H0V3h1V2h1z" />
      <path fill="var(--pixel-light)" d="M2 3h12v7H6v1H5v-1H2z" />
      <path d="M4 6h2v2H4zm3 0h2v2H7zm3 0h2v2h-2z" />
    </>
  ),
}

export type PixelIconName = keyof typeof symbols

export function PixelIcon({ name }: { name: PixelIconName }) {
  return (
    <svg aria-hidden="true" className="pixel-icon" viewBox="0 0 16 16" fill="currentColor" shapeRendering="crispEdges">
      {symbols[name]}
    </svg>
  )
}
