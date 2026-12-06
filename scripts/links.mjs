import {readdir,readFile,stat} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {load} from 'cheerio';
const output=resolve('dist');
const base=(process.env.SITE_BASE||'/').replace(/\/$/,'');
const origin='https://local.invalid';
async function files(directory){
  const items=await readdir(directory,{withFileTypes:true});
  return (await Promise.all(items.map(item=>item.isDirectory()?files(join(directory,item.name)):[join(directory,item.name)]))).flat();
}
const documents=(await files(output)).filter(path=>path.endsWith('.html'));
const failures=new Set();
let checked=0;
async function exists(path){return (await stat(path).catch(()=>null))?.isFile();}
for(const file of documents){
  const rel=file.slice(output.length).replaceAll('\\','/').replace(/index\.html$/,'');
  const $=load(await readFile(file,'utf8'));
  const entries=$('a[href],link[href],img[src],script[src]').toArray();
  for(const entry of entries){
    const raw=entry.attribs.href||entry.attribs.src;
    if(!raw||raw.startsWith('data:'))continue;
    const parsed=new URL(raw,origin+base+rel);
    if(parsed.origin!==origin)continue;
    if(base&&!parsed.pathname.startsWith(base+'/')){failures.add(rel+' escaped base path through '+raw);continue;}
    const path=resolve(output,'.'+parsed.pathname.slice(base.length));
    if(!path.startsWith(output))throw new Error('Invalid output path '+path);
    const candidate=await exists(path)?path:join(path,'index.html');
    if(!await exists(candidate)){failures.add(rel+' links to '+raw);continue;}
    if(parsed.hash&&candidate.endsWith('.html')){
      const doc=candidate===file?$:load(await readFile(candidate,'utf8'));
      const id=decodeURIComponent(parsed.hash.slice(1));
      if(!doc('[id]').toArray().some(el=>el.attribs.id===id))failures.add(rel+' has missing anchor '+raw);
    }
    checked++;
  }
}
if(failures.size){console.error([...failures].join('\n'));process.exitCode=1;}
else console.log(checked+' local links and assets verified across '+documents.length+' HTML pages at '+(base||'/')+'.');
