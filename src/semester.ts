import exampleTitles from './example-titles.json';
import type { Link } from './KnowledgeMap';
type Idea = {id:string;label:string;material:string};

export const linkKey = (link: Link) => link.material + link.edge.id;
// Sample titles are keyed by the original example's concept IDs, never by subject or vocabulary.
const labels:Record<string,string> = exampleTitles;
export function titleFor(concept:{id:string;label:string;title?:string}) {
  return concept.title || labels[concept.id] || concept.label;
}
export const pair = (l: Link) => [l.edge.from, l.edge.to].map(titleFor).join('  ·  ');

type Point = { x:number; y:number; label:string; id:string };
type Curve = { a:Point; b:Point; d:string; link:Link };
export const lane = 138;
export function layout(stops: {id:string}[], links: Link[], through=stops.length-1) {
  // A repeated concept gets a place in each week. Only a cited origin can reach back.
  const materials = new Map<string, Map<string, Point>>();
  const lines: Curve[] = [];
  const points: Point[] = [];
  let height = 226;
  const columns = new Map<string, Link[]>();
  // Build anchor points only from links visible at this moment in the semester.
  // An earlier reading can support an idea without having its own local pair.
  const anchors = new Map<string,Idea[]>();

  const incoming = new Set<string>();
  const available = new Set(stops.slice(0,through+1).map(s=>s.id));
  for (const link of links) {
    if (!available.has(link.stop)) continue;
    if (!columns.has(link.stop)) columns.set(link.stop, []);
    columns.get(link.stop)!.push(link);
    const ref=link.edge.origin;
    const prior=ref?.stopId;
    if (prior && available.has(prior) && ref?.materialId && ref.concept) {
      if (!anchors.has(prior)) anchors.set(prior,[]);
      anchors.get(prior)!.push({id:ref.concept.id,label:titleFor(ref.concept),material:ref.materialId});
      incoming.add(prior);
    }
  }
  const repeats = new Map<string,number>();
  for (const [i, stop] of stops.entries()) {
    if(i>through) break;
    const here = columns.get(stop.id) ?? [];
    const local = new Map<string,Point>();
    const firstY = 48 + (i % 3) * 8 + Math.max(0,7-here.length)*18;
    height = Math.max(height, firstY + Math.max(0,here.length-1)*46 + 46);
    for (const [row,link] of here.entries()) {
      const {edge,material} = link;
      const origin = edge.origin;
      const point = (idea:typeof edge.from, side:number) => {
        if (origin?.materialId && origin.concept?.id === idea.id) {
          const earlier = materials.get(origin.materialId)?.get(idea.id);
          if (earlier) {
            if (!materials.has(material)) materials.set(material,new Map());
            materials.get(material)!.set(idea.id,earlier);
            return earlier;
          }
        }
        let p = local.get(idea.id);
        if (!p) {
          p = {x: lane*i + (side ? lane-25 : 25), y:firstY + row*46 + (side ? (row%2 ? -9 : 9) : 0),
            id:idea.id, label:titleFor(idea)};
          local.set(idea.id,p);
          points.push(p);
        }
        if (!materials.has(material)) materials.set(material,new Map());
        materials.get(material)!.set(idea.id,p);
        return p;
      };
      const a = point(edge.from,0), b = point(edge.to,1);
      const key = [a.x+','+a.y,b.x+','+b.y].sort().join('/');
      const n = repeats.get(key) ?? 0;
      repeats.set(key,n+1);
      const dx = b.x-a.x;
      const bend = n ? (n%2 ? -1:1)*Math.ceil(n/2)*32 : row%2 ? 8 : -8;
      const inset = dx===0 ? (a.x%lane<lane/2 ? 42 : -42) : 0;
      const curve = (offset:number) => 'M'+a.x+' '+a.y+' C'+[a.x+dx*.42+inset,a.y+offset,b.x-dx*.42+inset,b.y+offset,b.x,b.y].join(' ');
      lines.push({a,b,d:curve(bend),link});
    }
    // Leave room on both sides for a selected pair's labels and for names of
    // ideas without a link. Use the same slot when an idea gets its first line.
    let nextY=here.length ? firstY+(here.length-1)*46+82 : 64;
    for (const idea of anchors.get(stop.id)??[]) {
      let point=local.get(idea.id);
      if (!point) {
        point={x:lane*i+lane/2,y:nextY,id:idea.id,label:idea.label};
        nextY+=76;
        local.set(idea.id,point);
        points.push(point);
        height=Math.max(height,point.y+46);
      }
      if (!materials.has(idea.material)) materials.set(idea.material,new Map());
      materials.get(idea.material)!.set(idea.id,point);
    }
  }
  // Keep a passing curve clear of unrelated nodes. For a cross-week curve
  // x(t) is monotone, so there is just one crossing per column of points.
  for (const line of lines) {
    const {a,b}=line;
    const dx=b.x-a.x;
    if (Math.abs(dx)<lane || (repeats.get([a.x+','+a.y,b.x+','+b.y].sort().join('/')) ?? 0)>1) continue;
    const blocked: {t:number;hit:number}[]=[];
    for (const p of points) {
      const fraction=(p.x-a.x)/dx;
      if (fraction<=0 || fraction>=1) continue;
      let lo=0,hi=1;
      for(let j=0;j<10;j++) {
        const t=(lo+hi)/2;
        if(t*t*(3-2*t)+1.26*t*(1-t)*(1-2*t)<fraction) lo=t;
        else hi=t;
      }
      const t=(lo+hi)/2;
      const y=a.y+(b.y-a.y)*t*t*(3-2*t);
      blocked.push({t,hit:(p.y-y)/(3*t*(1-t))});
    }
    // Prefer a clear departure from short links that share the same end.
    const offsets=[-68,56,-36,32,-12,86,-106,120,-146,0];
    let best=-Infinity, start=0, end=0;
    for (const k of offsets) for (const j of offsets) {
      if (Math.min(a.y+k,b.y+j)<6 || Math.max(a.y+k,b.y+j)>height-6) continue;
      const clearance=blocked.reduce((min,{t,hit})=>Math.min(min,3*t*(1-t)*Math.abs(hit-k*(1-t)-j*t)),24);
      const score=clearance - Math.abs(k-j)/80 - Math.abs(Math.abs(k)-68)/45;
      if (score>best) {best=score;start=k;end=j}
    }
    line.d='M'+a.x+' '+a.y+' C'+[a.x+dx*.42,a.y+start,b.x-dx*.42,b.y+end,b.x,b.y].join(' ');
  }
  // Short paths must remain selectable even when a long path shares their start.
  const span=({a,b}:Curve)=>Math.hypot(a.x-b.x,a.y-b.y);
  lines.sort((x,y)=>span(y)-span(x));
  return {points,lines,columns,height,incoming};
}
