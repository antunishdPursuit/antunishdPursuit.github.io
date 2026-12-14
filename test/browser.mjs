import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { extname } from 'node:path';
import { once } from 'node:events';

const folder = 'dist/course-knowledge-map/';
const allowedFiles = new Set(readdirSync(folder,{recursive:true}).map(f=>f.replaceAll('\\','/')));
const types = {'.svg':'image/svg+xml','.webp':'image/webp','.css':'text/css','.html':'text/html','.js':'text/javascript'};
const server = createServer((req,res)=>{
  const path=req.url.slice('/course-knowledge-map/'.length)||'index.html';
  if (!req.url.startsWith('/course-knowledge-map/') || !allowedFiles.has(path) || !types[extname(path)]) {
    res.writeHead(404).end(); return;
  }
  res.setHeader('Content-Type',types[extname(path)]);
  res.end(readFileSync(folder+path));
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const url='http://127.0.0.1:'+server.address().port+'/course-knowledge-map/';
let browser;
try {
  browser=await chromium.launch({channel:'chrome',headless:true});
  for (const width of [1280,375]) {
    const page=await browser.newPage({viewport:{width,height:850},reducedMotion:width===375?'reduce':'no-preference'});
    const errors=[];
    page.setDefaultTimeout(4000);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(!r.ok())errors.push(r.url())});
    await page.route('**/*',route=>{
      const request=route.request();
      if (request.url().startsWith('https://fonts.googleapis.com/')) return route.fulfill({contentType:'text/css',body:''});
      if (!request.url().startsWith(url)||request.method()!=='GET'||['fetch','xhr'].includes(request.resourceType())) {
        errors.push(request.url()); return route.abort();
      }
      return route.continue();
    });
    await page.goto(url);
    const loc=s=>page.locator(s);
    const click=name=>page.getByRole('button',{name,exact:true}).click();
    const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'page overflow');
    await loc('.book-art').waitFor({state:'attached'});
    assert.ok(await loc('.book-art').evaluate(e=>e.naturalWidth>0));
    await fits();
    if(process.env.DEMO_PROOFS) await page.screenshot({path:process.env.DEMO_PROOFS+'/home-'+width+'.png',fullPage:true});
    for(const id of ['film','sql','r']) {
      const data=JSON.parse(readFileSync('src/courses/'+id+'.json','utf8'));
      const stops=data.nodes.filter(n=>!n.milestone);
      const edges=loc('.atlas-edge');
      await loc('.example-list button').filter({hasText:{film:'Film Experience',r:'Programming with R',sql:'Databases with SQL'}[id]}).click();
      await loc('.atlas-inspector').waitFor();
      assert.equal(await loc('h1').textContent(),data.title);
      assert.equal(await edges.count(),data.graph.length);
      await click('Watch from start');
      for(const [i,stop] of stops.entries()) {
        if(i) await click('Next stop');
        const visible=data.graph.filter(l=>stops.slice(0,i+1).some(n=>n.id===l.stop));
        assert.equal(await edges.count(),visible.length);
        assert.equal(await loc('.atlas-head [aria-current]').getAttribute('title'),stop.label);
        await fits();
      }
      await click('Full semester');
      const checked=new Set();
      for(let i=0;i<(width===1280?data.graph.length:1);i++) {
        await edges.nth(i).press('Enter');
        const question=await loc('.atlas-inspector p').first().textContent();
        const link=data.graph.find(l=>l.edge.question===question);
        assert.ok(link && !checked.has(question));
        checked.add(question);
        await click('Light up this link');
        assert.ok((await loc('.atlas-inspector').textContent()).includes(link.edge.claim));
        assert.equal(await loc('.atlas-edge[aria-pressed=true]').getAttribute('data-state'),'Explained');
        assert.equal(await loc('.atlas-edge[data-state=Explained]').count(),i+1);
        assert.ok(await loc('.atlas-point[data-earned=true]').count()>=2);
        await click('View evidence');
        const evidence=await loc('.atlas-readings').textContent();
        for(const ref of [link.edge,link.edge.origin].filter(Boolean)) {
          for(const q of ref.evidence) assert.ok(evidence.includes(q.quote));
        }
        await fits();
        await click('Back to graph');
      }
      if(process.env.DEMO_PROOFS) await page.screenshot({path:process.env.DEMO_PROOFS+'/'+id+'-'+width+'.png',fullPage:true});
      await click('Dim this link');
      assert.equal(await loc('.atlas-edge[data-state=Explained]').count(),checked.size-1);
      await click('Reset demo');
      assert.equal(await loc('.atlas-edge[data-state=Explained]').count(),0);
      await page.getByRole('link',{name:'All samples'}).click();
      await loc('.example-list').waitFor();
      assert.deepEqual(errors,[]);
      console.log(width,id,stops.length,'weeks,',checked.size,'connections lit and verified');
    }
    await page.close();
  }
} finally {
  await browser?.close();
  server.close();
}
