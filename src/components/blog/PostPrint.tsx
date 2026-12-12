import './post-print.css'

// The same little bay appears inside the wide and narrow crops.
function Bay() {
  return <>
    <rect width="150" height="88" fill="var(--sky)"/>
    <circle cx="101" cy="30" r="15" fill="var(--coral)"/>
    <path d="M0 38 26 23 49 37 61 32 92 52 126 42 150 31V60H0Z" fill="var(--mist)"/>
    <path d="M0 48H150V88H0Z" fill="var(--water)"/>
    <path d="M0 32 27 43 35 55 59 62H0ZM150 38l-19 5-13 11h32Z" fill="var(--deep)"/>
    <path d="M0 75Q29 68 61 74T150 67V88H0Z" fill="var(--blue)"/>
    <path d="M85 54h26m-20 6h13m-5 7h14M16 69h20m-5 11h22m65-2h12" stroke="var(--foam)" strokeWidth="2"/>
    <path d="M71 36 56 59H71ZM74 39V59H84Z" fill="var(--foam)"/>
    <path d="M54 62h32l-5 5H59Z" fill="var(--deep)"/>
    <path d="M48 14q5-1 8 4 2-5 7-6m-31 7q4 0 6 3 2-4 6-4" fill="none" stroke="var(--deep)" strokeWidth="2"/>
  </>
}

function Viewports() {
  return <>
    <path d="M40 18v164m131-164v164m60-164v164M14 63h272M14 148h272" fill="none" stroke="var(--line)" strokeDasharray="4 5"/>
    <g transform="translate(42 39) rotate(-6 84 60)">
      <rect width="170" height="123" x="6" y="7" rx="9" fill="var(--shade)"/>
      <rect width="170" height="123" rx="9" fill="var(--sheet)" stroke="var(--deep)" strokeWidth="3"/>
      <circle cx="13" cy="12" r="3" fill="var(--coral)"/>
      <path d="M23 12h.1m10 0h.1" stroke="var(--blue)" strokeWidth="6"/>
      <path d="M132 12h27" stroke="var(--mist)" strokeWidth="3"/>
      <g transform="translate(10 25)"><Bay/></g>
    </g>
    <g transform="translate(187 60) rotate(8 34 57)">
      <rect width="68" height="113" x="5" y="6" rx="11" fill="var(--shade)"/>
      <rect width="68" height="113" rx="11" fill="var(--sheet)" stroke="var(--deep)" strokeWidth="3"/>
      <path d="M26 8h16m-14 98h12" stroke="var(--deep)" strokeWidth="3"/>
      <svg x="6" y="15" width="56" height="83" viewBox="52 0 59 88" overflow="hidden"><Bay/></svg>
    </g>
    <path d="M41 29h126M41 25v8m126-8v8m103 33v82m-4-82h8m-8 82h8" stroke="var(--blue)" strokeWidth="2"/>
  </>
}

function Manuscript() {
  return <>
    <path d="M0 149Q59 115 123 143T300 117V200H0Z" fill="var(--sky)"/>
    <path d="M0 179Q53 147 128 169T300 147V200H0Z" fill="var(--mist)"/>
    <path d="M0 194Q61 170 119 187T300 171V200H0Z" fill="var(--water)"/>
    <g transform="translate(65 34) rotate(-11 55 67)">
      <rect x="-8" y="9" width="107" height="134" rx="5" fill="var(--blue)" transform="rotate(-5 54 68)"/>
      <path d="M0 0H82L108 26V134H0Z" fill="var(--sheet)" stroke="var(--deep)" strokeWidth="3"/>
      <path d="M82 0V26H108" fill="var(--mist)" stroke="var(--deep)" strokeWidth="3"/>
      <path d="M17 25h40" stroke="var(--coral)" strokeWidth="7"/>
      <path d="M17 45h69M17 58h54M17 71h60M17 84h31" stroke="var(--line)" strokeWidth="4"/>
      <path d="M18 110q17-29 13-9t9 0q4-8 7 0t17 1" stroke="var(--blue)" strokeWidth="3" fill="none"/>
    </g>
    <path d="M146 137c45 30 97-12 75-25-19-11-40 27-15 31 24 4 43-23 51-41"
      fill="none" stroke="var(--deep)" strokeWidth="2.5" strokeDasharray="5 6"/>
    <g stroke="var(--deep)" strokeWidth="3">
      <path d="M153 69 268 24 220 109 199 80Z" fill="var(--coral)"/>
      <path d="M188 79 268 24 199 80 187 103Z" fill="var(--sheet)"/>
      <path d="M187 103 199 80 206 90Z" fill="var(--deep)"/>
    </g>
    <path d="M32 67h15m-7-7v15m145-51h9m-4-4v9m79 97h11m-6-5v10" stroke="var(--coral)" strokeWidth="3"/>
  </>
}

function Lighthouse() {
  return <>
    <circle cx="88" cy="83" r="44" fill="var(--coral)"/>
    <path d="M0 113 45 95 107 118 162 91 232 105 300 71V135H0Z" fill="var(--mist)"/>
    <path d="M0 119h300v81H0Z" fill="var(--water)"/>
    <path d="M0 160Q70 130 150 157T300 138V200H0Z" fill="var(--blue)"/>
    <path d="M0 182Q80 158 180 178T300 164V200H0Z" fill="var(--deep)"/>
    <path d="M44 128h87m-65 10h27m7 30h36M33 174h35m139 17h51" stroke="var(--foam)" strokeWidth="3"/>
    <g stroke="var(--deep)" strokeWidth="3">
      <path d="M171 134 181 60H207L218 134Z" fill="var(--sheet)"/>
      <path d="M179 80h31l3 20h-37Z" fill="var(--coral)"/>
      <path d="M182 62V40h24v22m-31 0h38" fill="var(--sheet)"/>
      <path d="M176 40 194 25 212 40Z" fill="var(--coral)"/>
      <path d="M126 147 164 127H223L269 106 300 109V155Z" fill="var(--deep)"/>
    </g>
  </>
}

export function PostPrint({ slug }: { slug: string }) {
  const manuscript = slug === 'draft-to-publication'
  return <svg className="post-print" data-manuscript={manuscript || undefined}
    aria-hidden="true" viewBox="0 0 300 200" strokeLinecap="round" strokeLinejoin="round">
    {slug === 'responsive-cover-sizes' ? <Viewports/> : manuscript ? <Manuscript/> : <Lighthouse/>}
  </svg>
}
