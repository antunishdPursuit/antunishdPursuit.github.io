export function CourseArt({kind}: {kind:'r'|'sql'|'film'}) {
  return <svg className="course-art" viewBox="0 0 132 108" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
    {kind === 'sql' ? <>
      <path d="M49 51H70V20H83M70 51V82H86" strokeDasharray="4 3"/>
      {[9,68].map(y=><g key={y} transform={'translate(82 '+y+')'}>
        <rect width="42" height="30" rx="3" fill="var(--paper)"/><path d="M0 8H42M0 19H42M15 8V30" />
        <path d="M4 4H38" stroke="var(--gold)" strokeWidth="4"/>
      </g>)}
      {[63,43,23].map(y=><g key={y} transform={'translate(5 '+y+')'}>
        <path d="M0 9V29C0 41 50 41 50 29V9" fill="var(--paper)"/>
        <ellipse cx="25" cy="9" rx="25" ry="9" fill="var(--honey)"/>
        {[5,9,13,17,21].map(x=><path key={x} d={'M'+x+' '+(17+Math.sqrt(x))+'v11'} opacity=".5"/>)}
      </g>)}
    </> : kind === 'film' ? <>
      <rect x="12" y="18" width="108" height="72" rx="4" fill="var(--paper)"/>
      <path d="M12 32H120M12 76H120M44 32V76M88 32V76"/>
      {[20,36,52,68,84,100,112].map(x=><g key={x}><rect x={x-3} y="22" width="6" height="6" rx="1" fill="var(--honey)"/><rect x={x-3} y="80" width="6" height="6" rx="1" fill="var(--honey)"/></g>)}
      <circle cx="66" cy="54" r="11" fill="var(--gold)" opacity=".28"/>
      <path d="M62 48L73 54L62 60Z" fill="var(--gold)"/>
    </> : <>
      <path d="M5 90H128M10 94V13" />
      {[12,22,39,58,45,27,15].map((h,i)=><g key={i} transform={'translate('+(21+i*14)+' '+(90-h)+')'}>
        <rect width="10" height={h} fill="var(--paper)"/>
        <path d={'M3 2v'+(h-3)+'M6 2v'+(h-3)} opacity=".45"/>
      </g>)}
      <path d="M12 76C51 74 45 18 68 18S92 74 126 73" strokeWidth="2.5"/>
      <circle cx="68" cy="18" r="5" fill="var(--gold)"/>
    </>}
  </svg>
}
