// A shallow strip above the footer. Only the water stretches on narrow screens.
export function FooterCoast() {
  return (
    <div className="footer-coast" aria-hidden="true">
      <svg className="footer-islands" viewBox="0 0 1440 68" preserveAspectRatio="none">
        <path fill="var(--distant)" d="M0 15 Q49 20 86 34 T180 43 L225 51 295 47 328 48 408 58 740 58 Q850 52 956 55 T1140 45 L1240 39 Q1292 34 1319 21 L1380 14 1440 1V68H0Z"/>
        <path fill="var(--near)" d="M0 28 Q68 33 110 47 T275 59 Q435 52 637 62 T1122 58 Q1188 55 1229 47 T1300 42 L1386 26 1440 23V68H0Z"/>
        <path fill="var(--sea)" d="M0 52 Q219 75 498 61 T956 60 Q1100 70 1440 47V68H0Z"/>
      </svg>
      <div className="wrap">
        <svg viewBox="0 0 194 65" fill="none">
          <circle cx="117" cy="35" r="16" fill="var(--sunset)"/>
          <path stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" d="M8 20q6 -2 10 3 2 -6 9 -7m8 -7q4 -1 7 2 1 -4 6 -5M30 30q4 0 6 3 1 -4 6 -4"/>
          <path fill="currentColor" d="M77 7v38H54zM80 18l15 27H80zM51 48h47l-9 7H59z"/>
          <path fill="var(--sunset)" d="M77 7V2l-12 3z"/>
          <path fill="var(--sea)" d="M0 56Q50 53 79 55T194 51V65H0Z"/>
          <path d="M59 58h28m-13 3h9m17 -5h20m-5 4h13m11 -5h11" stroke="currentColor" opacity=".6" strokeLinecap="round"/>
        </svg>
      </div>
    </div>
  )
}
