import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import assert from 'node:assert/strict';

// Only the static course site and a link from the account homepage are deployable.
const folder = 'dist/course-knowledge-map';
const files = readdirSync('dist',{recursive:true,withFileTypes:true})
  .filter(entry=>!entry.isDirectory())
  .map(entry=>relative('dist',join(entry.parentPath,entry.name)).replaceAll('\\','/'));
const expected = ['atlas.webp','favicon.svg','index.html','assets/index.css','assets/index.js'];
const demo = files.filter(path=>path!=='index.html');
assert.deepEqual(demo.map(path=>path.replace(/assets\/index-[\w-]+\./,'assets/index.')).sort(),
  expected.map(name=>'course-knowledge-map/'+name).sort());
for (const name of demo.filter(file=>!file.endsWith('.webp'))) {
  const text = readFileSync(join('dist',name),'utf8');
  assert.doesNotMatch(text,/\/api\/|\.replit\.app|api\.openai\.com|DATABASE_URL|OPENAI_API_KEY|postgres(?:ql)?:\/\//i);
}
const html = readFileSync(join(folder,'index.html'),'utf8');
assert.match(html,/connect-src 'none'/);
assert.match(html,/src="\.\/assets\/index-/);
writeFileSync('dist/index.html',`<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="refresh" content="0; url=./course-knowledge-map/">
<title>Course Knowledge Map</title></head>
<body><a href="./course-knowledge-map/">Explore Course Knowledge Map</a></body></html>`);
console.log('Verified static site files and relative asset paths.');
