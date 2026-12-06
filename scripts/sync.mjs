import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { transform } from './transform.mjs';
import { validateRecords } from './validate.mjs';

const origin = 'https://scp-data.tedivm.com/data/scp/items/';
const cache = resolve(process.env.SCP_IMPORT_CACHE || '.scipnet-cache');
const destination = resolve(process.env.SCP_IMPORT_OUTPUT || 'content/articles.json');
const reviewed = JSON.parse(await readFile('content/selection.json','utf8'));
const included = new Map();
const groups = new Map();
let nextRequest = 0;
await mkdir(cache,{ recursive:true });
async function atomic(path, contents) {
  const temporary = path+'.'+process.pid+'.tmp';
  await writeFile(temporary,contents);
  await rename(temporary,path);
}
async function getSnapshot(file) {
  if (!/^(index|content_[a-z0-9.-]+)\.json$/.test(file)) throw new Error('Invalid snapshot file: '+file);
  const path = resolve(cache,file);
  const cached = await readFile(path,'utf8').catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  if (process.argv.includes('--offline')) {
    if (cached === null) throw new Error('Missing cached shard '+file);
    return JSON.parse(cached);
  }
  const metadataPath = path+'.headers';
  const metadata = await readFile(metadataPath,'utf8').then(JSON.parse).catch(()=>({}));
  if (Date.now() < nextRequest) await new Promise(done=>setTimeout(done,nextRequest-Date.now()));
  nextRequest = Date.now()+1500;
  const headers = { 'user-agent':'SCiPNET-Archives/1.0 (SCP Data API bulk consumer)' };
  if (cached && metadata.etag) headers['if-none-match'] = metadata.etag;
  if (cached && metadata.modified) headers['if-modified-since'] = metadata.modified;
  const response = await fetch(origin+file,{ headers, signal:AbortSignal.timeout(90_000), redirect:'error' });
  if (response.status === 304 && cached) return JSON.parse(cached);
  if (!response.ok) throw new Error(file+' returned '+response.status);
  const source = await response.text();
  const parsed = JSON.parse(source);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Invalid shard '+file);
  await atomic(path,source);
  await atomic(metadataPath,JSON.stringify({etag:response.headers.get('etag'),modified:response.headers.get('last-modified')}));
  return parsed;
}

try {
  const index = await getSnapshot('index.json');
  for (const id of Object.keys(reviewed)) {
    const row = index[id];
    if (!row || row.domain !== 'scp-wiki.wikidot.com' || !/^[a-z][a-z0-9-]+$/.test(row.link)) {
      throw new Error('Reviewed record missing or inconsistent: '+id);
    }
    included.set(row.link,id.toLowerCase());
    if (!groups.has(row.content_file)) groups.set(row.content_file,[]);
    groups.get(row.content_file).push(id);
  }
  const imported = [];
  for (const [file, ids] of groups) {
    const contents = await getSnapshot(file);
    for (const id of ids) {
      const raw = contents[id];
      if (raw?.link !== index[id].link || raw.page_id !== index[id].page_id || typeof raw.raw_content !== 'string') throw new Error('Incomplete article: '+id);
      imported.push(transform(raw,reviewed[id],included));
    }
    console.log(file+': '+ids.length+' reviewed records');
  }
  imported.sort((a,b)=>a.number-b.number);
  validateRecords(imported);
  const previous = await readFile(destination,'utf8').catch(error=>{if(error.code!=='ENOENT') throw error; return '';});
  const output = JSON.stringify(imported,null,2)+'\n';
  if (output !== previous) await atomic(destination,output);
  console.log(imported.length+' valid records. '+(output===previous ? 'Snapshot unchanged.' : 'Snapshot updated.'));
} catch (error) {
  console.error('Snapshot retained. '+error.message);
  await writeFile(resolve(cache,'last-error.log'),new Date().toISOString()+' '+error.stack+'\n');
  process.exitCode = 1;
}
