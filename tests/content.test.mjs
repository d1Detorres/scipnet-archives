import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {test} from 'node:test';
import {load} from 'cheerio';
import {clean} from '../scripts/transform.mjs';
import {validateEntities,validateRecords} from '../scripts/validate.mjs';
const articles=JSON.parse(await readFile('content/articles.json','utf8'));
const entities=JSON.parse(await readFile('content/entities.json','utf8'));
const assets=JSON.parse(await readFile('content/assets.json','utf8'));

test('checked-in snapshot has unique attributed records and valid relationship targets',()=>{
  const ids=validateRecords(articles);
  validateEntities(entities,ids);
  assert.ok(articles.some(r=>r.id==='SCP-4000'&&r.source.endsWith('/taboo')));
  assert.equal(articles.find(r=>r.id==='SCP-173').authors[0],'Moto42');
});
test('sanitization preserves headings, links, collapsibles and text',()=>{
  const html='<h1 id="section">Test</h1><p><a href="#section">Anchor</a></p><div class="collapsible-block"><div class="collapsible-block-folded">Read log</div><div class="collapsible-block-unfolded"><div class="collapsible-block-content"><p>Found.</p></div></div></div><p><a href="/scp-087">Another dossier</a></p>';
  const result=clean(html,'scp-001',new Map([['scp-087','scp-087']]));
  assert.deepEqual(result.links,['scp-087']);
  const $=load(result.html);
  assert.equal($('h2').text(),'Test');
  assert.equal($('details summary').text(),'Read log');
  assert.equal($('a').first().attr('href'),'#scp-001-section');
});
test('sanitization removes scripting, embeds, source styling and unreviewed media',()=>{
  const html='<script>ignored markup</script><style>body{display:none}</style><iframe src="/remote"></iframe><img src="/media.png" onload="example()"><p style="display:none" onfocus="example()">Keep this text</p><a href="javascript:example()">Invalid link</a><form action="/external"></form>';
  const cleaned=clean(html,'scp-001',new Map());
  const $=load(cleaned.html);
  assert.equal($('script,style,iframe,img,form,[style],[onload],[onfocus]').length,0);
  assert.equal($('a').attr('href'),undefined);
  assert.equal($('p').text(),'Keep this text');
  assert.equal(cleaned.omitted.media,1);
});
test('failed import retains the last known good snapshot',async()=>{
  const cache=await mkdtemp(join(tmpdir(),'scipnet-test-'));
  try{
    const output=join(cache,'articles.json');
    await writeFile(output,'last good snapshot');
    const importRun=spawnSync(process.execPath,['scripts/sync.mjs','--offline'],{env:{...process.env,SCP_IMPORT_CACHE:cache,SCP_IMPORT_OUTPUT:output},encoding:'utf8'});
    assert.equal(importRun.status,1);
    assert.match(await readFile(join(cache,'last-error.log'),'utf8'),/Missing cached shard/);
    assert.equal(await readFile(output,'utf8'),'last good snapshot');
  }finally{await rm(cache,{recursive:true,force:true});}
});
test('published raster and map assets have provenance',async()=>{
  for(const asset of assets){
    assert.ok(asset.source.startsWith('https://'));
    assert.ok(asset.licenseUrl.startsWith('https://'));
    if(asset.file.startsWith('public/'))assert.ok((await readFile(asset.file)).length>0);
  }
});
