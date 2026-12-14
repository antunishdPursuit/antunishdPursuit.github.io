import { useLayoutEffect, useRef, useState } from 'react';
import type { Link } from './KnowledgeMap';
import { lane, layout, linkKey, pair, titleFor } from './semester';
import './semester.css';

type Stop = {id:string; label:string};
export const shortStop = (name:string) => name.match(/^(?:week|session|unit|module|lesson|lecture|topic)\s+\d+\b/i)?.[0] ?? name;
export function Semester({stops, current, links, selected, select, move, through, materials}: {
  stops:Stop[]; current?:string; links:Link[]; selected?:Link; select:(l:Link)=>void;
  move:(s:string)=>void; through:number; materials:Set<string>
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = useState(false);
  const {columns,lines,points,height,incoming} = layout(stops,links,through);
  // Scrolling a demonstrated link into view can move a different line under the pointer.
  const active = lines.find(l=>l.link===selected);
  const visible = active?.link;
  const width = lane * stops.length;
  const lit = new Set<(typeof points)[number]>();
  const joined = new Set<(typeof points)[number]>();
  for (const l of lines) {
    joined.add(l.a);joined.add(l.b);
    if (l.link.status==='Explained') { lit.add(l.a);lit.add(l.b); }
  }
  const solo = points.filter(p=>!joined.has(p));
  useLayoutEffect(()=>{
    const box=viewport.current;
    if(!box) return;
    const locate=()=>{
    if(!box.clientWidth) return;
    setOverflows(box.scrollWidth > box.clientWidth + 4);
    const ix=stops.findIndex(s=>s.id===current);
    const right=(ix+1)*box.scrollWidth/stops.length;
    if (ix<0) box.scrollLeft=0;
    else if(right>box.scrollLeft+box.clientWidth || right-box.scrollWidth/stops.length<box.scrollLeft)
      box.scrollLeft=right-box.clientWidth;
    };
    locate();
    const observer=new ResizeObserver(locate);
    observer.observe(box);
    return ()=>observer.disconnect();
  },[current,stops.length]);
  return <div className="atlas">
    {overflows && <span className="atlas-hint">Scroll sideways to see all course stops ↔</span>}
    <div className="atlas-scroll" ref={viewport} tabIndex={0} role="region" aria-label="Scrollable course map">
      <div className="atlas-sheet" style={{minWidth:width,maxWidth:Math.max(420,width*1.3)}}>
        <div className="atlas-head">
          {stops.map((s,i)=>{
            const rows=columns.get(s.id) ?? [];
            const count=rows.filter(l=>l.status==='Explained').length;
            return <button key={s.id} aria-current={s.id===current?'step':undefined} title={s.label}
              onClick={()=>move(s.id)}>
              <strong>{shortStop(s.label)}</strong>
              <span>{i>through?'Upcoming':rows.length?rows.length+(rows.length===1?' link':' links'):incoming.has(s.id)?'In a later reading':materials.has(s.id)?'Reading only':'No reading'}</span>
              {count>0 && <span className="earned-count">✓ {count} lit</span>}
            </button>;
          })}
        </div>
        <div className="atlas-field" style={{height,backgroundSize:(100/Math.max(1,stops.length))+'% 100%,16px 16px'}}>
          <svg width="100%" height={height} viewBox={'0 0 '+Math.max(width,1)+' '+height} preserveAspectRatio="none"
            aria-label="Select a line to explore a connection" role="group">
            {lines.map(({link,d})=>{
              const key=linkKey(link);
              const earlier=link.edge.origin?.stopLabel;
              const name=(earlier?shortStop(earlier)+' and ':'')+shortStop(stops.find(s=>s.id===link.stop)!.label)+' · '+pair(link)+' · '+(link.status==='Explained'?'Demo lit':'Unlit');
              return <g key={key} className="atlas-edge" data-state={link.status}
                aria-label={name} role="button" tabIndex={0} aria-pressed={link===selected}
                onClick={()=>{select(link)}} onKeyDown={e=>{
                  if(e.key==='Enter'||e.key===' '){e.preventDefault();select(link);}
                }}>
                <title>{name}</title>
                <path className="atlas-hit" d={d}/>
                <path className="atlas-stroke" pathLength={100} d={d}/>
              </g>;
            })}
          </svg>
          {points.map((p,i)=><span key={i} className="atlas-point" style={{left:p.x*100/width+'%',top:p.y}}
            data-earned={lit.has(p)} data-chosen={active?.a===p||active?.b===p}/>)}
          {solo.map((p,i)=><span className="atlas-note atlas-solo" key={i} title={p.label}
            style={{left:p.x*100/width+'%',top:p.y+12}}>
            <span className="atlas-sr">{stops[Math.floor(p.x/lane)].label}, unconnected idea · </span>{p.label}
          </span>)}
          {active && [active.a,active.b].map((p,i)=>
            <span className="atlas-note" key={i} title={p.label}
              style={{left:(Math.floor(p.x/lane)+.5)*100/stops.length+'%',top:p.y+(i && active.b.y>=active.a.y || !i && active.a.y>active.b.y?12:-36)}}>{p.label}</span>)}
        </div>
      </div>
    </div>
    <div className="atlas-key">
      <span className="atlas-symbol" data-state="Idea">Idea</span>
      <span className="atlas-symbol" data-state="Ready">Unlit</span>
      <span className="atlas-symbol" data-state="Explained">Demo lit</span>
      <span className="atlas-caption">{visible ? pair(visible) : 'Choose a week'}</span>
    </div>
  </div>;
}

export function Explore({current,links,select,stop}:{
  current:Link;links:Link[];select:(l:Link)=>void;stop:(l:Link)=>string
}) {
  const {edge,source}=current;
  const neighbors=links.filter(l=>l!==current && [edge.from,edge.to].some(c=>c.id===l.edge.from.id||c.id===l.edge.to.id));
  return <div className="atlas-explore">
    <div className="atlas-pair" data-state={current.status} data-lit={current.status==='Explained'}>
      <strong>{titleFor(edge.from)}</strong>
      <span>{edge.relationType || 'connects to'}</span>
      <strong>{titleFor(edge.to)}</strong>
    </div>
    <div className="atlas-readings">
      {[...(edge.origin?[edge.origin]:[]),{label:source,stopLabel:stop(current),evidence:edge.evidence}].map((ref,i)=>
        <div key={i}><strong>{ref.stopLabel}</strong><p>{ref.label}</p>
          {ref.evidence.map((r,j)=><blockquote key={j}><small>{r.locator}</small>{r.quote}</blockquote>)}
        </div>)}
    </div>
    {neighbors.length>0 && <details><summary>Connected ideas · {neighbors.length}</summary>
      {neighbors.map(l=><button className="trail" key={linkKey(l)} onClick={()=>select(l)}>
        {shortStop(stop(l))} · {pair(l)} · {l.status==='Explained'?'Demo lit':'Unlit'}</button>)}</details>}
  </div>;
}
