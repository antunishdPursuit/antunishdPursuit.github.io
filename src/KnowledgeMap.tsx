import { useState } from 'react';
import { Semester, Explore, shortStop } from './SemesterCanvas';
import { linkKey, pair } from './semester';

type Stop = {id:string;label:string;milestone:boolean};
type Concept = {id:string;label:string;title?:string};
type Evidence = {locator:string;quote:string}[];
export type Link = {
  material:string;stop:string;source:string;status:string;
  edge:{id:string;from:Concept;to:Concept;question:string;claim:string;relationType?:string;
    evidence:Evidence;origin?:{concept?:Concept;materialId:string;stopId:string;stopLabel:string;label:string;evidence:Evidence}};
};

export function KnowledgeMap({nodes,graph,materials}:{nodes:Stop[];graph:Link[];materials:Set<string>}) {
  const [lit,setLit] = useState(new Set<string>());
  const [index,setIndex] = useState<number>();
  const [only,setOnly] = useState(false);
  const [selected,setSelected] = useState('');
  const [explore,setExplore] = useState(false);
  const stops = nodes.filter(n=>!n.milestone);
  const week = index === undefined ? undefined : stops[index];
  const through = index ?? stops.length-1;
  const visible = stops.slice(0,through+1);
  const links = graph.filter(l=>only ? l.stop===week?.id : visible.some(s=>s.id===l.stop))
    .map(l=>lit.has(linkKey(l))?{...l,status:'Explained'}:l);
  const candidates = week ? links.filter(l=>l.stop===week.id) : links;
  const current = links.find(l=>linkKey(l)===selected) ?? candidates.find(l=>l.edge.origin) ?? candidates[0] ?? links[0];
  const label = (l:Link)=>stops.find(s=>s.id===l.stop)!.label;
  const move = (position?:number, single=false) => {
    setIndex(position);
    setOnly(single);
    setSelected('');
    setExplore(false);
  };
  function select(link:Link) {
    setSelected(linkKey(link));
    requestAnimationFrame(()=>document.querySelector('.atlas-inspector')?.scrollIntoView({block:'nearest'}));
  }
  function toggle(link:Link) {
    const key = linkKey(link);
    const next = new Set(lit);
    if (!next.delete(key)) next.add(key);
    setSelected(key);
    setLit(next);
    requestAnimationFrame(()=>{
      document.querySelector('.atlas-inspector')?.scrollIntoView({block:'start'});
      const edge = document.querySelector('.atlas-edge[aria-pressed=true]');
      const box = edge?.closest('.atlas-scroll');
      if(edge && box) {
        const path=edge.getBoundingClientRect(), frame=box.getBoundingClientRect();
        box.scrollLeft+=path.left+path.width/2-frame.left-frame.width/2;
        box.scrollTop+=path.top+path.height/2-frame.top-frame.height/2;
      }
    });
  }
  return <section className="panel knowledge" aria-label="Concept graph">
    <div className="atlas-bar">
      <button aria-pressed={!explore} onClick={()=>setExplore(false)}>Semester</button>
      <button aria-pressed={explore} disabled={!current} onClick={()=>setExplore(true)}>Explore</button>
      <strong role="status">{links.filter(l=>lit.has(linkKey(l))).length} of {links.length} lit in demo</strong>
    </div>
    <div className="route-navigation">
      <h2>{explore?'Explore a connection':!week?'Semester graph':only?shortStop(week.label)+' only':'Through '+shortStop(week.label)}</h2>
      {!explore && <div className="route-controls">
        {index===undefined ? <button className="btn small ghost" onClick={()=>move(0)}>Watch from start</button> : <>
          <button className="btn small ghost" disabled={!index} onClick={()=>move(index-1,only)}>Previous stop</button>
          <button className="btn small sel" disabled={index===stops.length-1} onClick={()=>move(index+1,only)}>Next stop</button>
          {only && <button className="btn small ghost" onClick={()=>move(index)}>Build through {shortStop(week!.label)}</button>}
          <button className="btn small ghost" onClick={()=>move()}>Full semester</button>
        </>}
      </div>}
    </div>
    {current && <div className="atlas-inspector" data-state={current.status}>
      <div>
        <small>{current.edge.origin && current.edge.origin.stopLabel+' → '}{label(current)} · {current.status==='Explained'?'✓ Demo lit':'Example question'}</small>
        <h3>{pair(current)}</h3>
        <p>{current.edge.question}</p>
        {current.status==='Explained' && <p aria-live="polite"><strong>Sample explanation · </strong>{current.edge.claim}</p>}
      </div>
      <div className="route-controls">
        {links.length>1 && <button className="btn small ghost" onClick={()=>select(links[(links.indexOf(current)+1)%links.length])}>Next link →</button>}
        <button className="btn small ghost" onClick={()=>setExplore(!explore)}>{explore?'Back to graph':'View evidence'}</button>
        <button className="btn small sel" aria-pressed={current.status==='Explained'} onClick={()=>toggle(current)}>
          {current.status==='Explained'?'Dim this link':'Light up this link'}
        </button>
      </div>
    </div>}
    {explore && current ? <Explore current={current} links={links} select={select} stop={label}/> : <>
      <Semester stops={only && week?[week]:stops} current={week?.id??current?.stop} links={links}
        selected={current} select={select} move={id=>move(stops.findIndex(s=>s.id===id))}
        through={through} materials={materials}/>
      <div className="atlas-nav">
        <select aria-label="Graph stop" value={week?.id??''} onChange={e=>move(stops.findIndex(s=>s.id===e.target.value))}>
          {!week && <option value="" disabled>Choose a stop</option>}
          {stops.map(n=><option key={n.id} value={n.id}>{n.label}</option>)}
        </select>
        {!only && current && <button className="btn small ghost" onClick={()=>move(index??stops.findIndex(s=>s.id===current.stop),true)}>
          Show {shortStop(week?.label??label(current))} only</button>}
      </div>
    </>}
    <details className="atlas-list"><summary>Browse all visible connections · {links.length}</summary>
      {links.map(l=><button className="trail" key={linkKey(l)} onClick={()=>select(l)}>
        {shortStop(label(l))} · {pair(l)} · {lit.has(linkKey(l))?'Demo lit':'Unlit'}
      </button>)}
    </details>
  </section>;
}
