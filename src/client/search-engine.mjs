import {catalog,linkFor,normalized,url} from './core.mjs';

let pagefind;
function engine() {
  return pagefind ??= import(/* @vite-ignore */ url('pagefind/pagefind.js')).catch(error=>{pagefind=undefined;throw error;});
}
function distance(a,b) {
  let old = Array.from({length:b.length+1},(_,i)=>i);
  for (let i=1;i<=a.length;i++) {
    const row=[i];
    for(let j=1;j<=b.length;j++) row[j]=Math.min(row[j-1]+1,old[j]+1,old[j-1]+(a[i-1]===b[j-1]?0:1));
    old=row;
  }
  return old[b.length];
}
const meta = record => ({title:record.id+' · '+record.title, url:linkFor(record), plain_excerpt:record.excerpt||record.summary||''});
function titleRank(record, query) {
  const q=normalized(query);
  if (!q) return 0;
  const id=normalized(record.id), title=normalized(record.title);
  if (id.replace(/\s/g,'')===q.replace(/\s/g,'') || (/^\d+$/.test(q) && Number(q)===record.number)) return 10;
  if (title===q) return 9;
  if (title.startsWith(q)||id.startsWith(q)) return 7;
  const words=normalized([record.id,record.title,...(record.aliases||[]),...(record.authors||[]),...(record.tags||[])].join(' '));
  if (words.includes(q)) return 5;
  if (q.length>=4 && q.length<=50 && q.split(' ').every(needle=>words.split(' ').some(w=>w.startsWith(needle)||(needle.length>=4&&distance(needle,w)<=1)))) return 1;
  return 0;
}
export async function suggestions(query) {
  return (await catalog()).map(record=>({record,score:titleRank(record,query)})).filter(r=>r.score>0).sort((a,b)=>b.score-a.score).slice(0,7).map(x=>meta(x.record));
}
export async function search(values) {
  const q=values.q?.trim() || '';
  const filtered = (await catalog()).filter(item=>(!values.kind || item.kind===values.kind)&&(!values.class||item.classification===values.class)&&(!values.tag||item.tags?.includes(values.tag)));
  const fallback = filtered.map(record=>({record,score:titleRank(record,q)})).filter(r=>!q||r.score>0).sort((a,b)=>b.score-a.score);
  const metadata = (r) => ({load:()=>Promise.resolve(meta(r)),updated:r.updated||'',key:linkFor(r)});
  if (!q) {
    if (values.sort==='latest') fallback.sort((a,b)=>(b.record.updated||'').localeCompare(a.record.updated||''));
    return fallback.map(row=>metadata(row.record));
  }
  const filters={};
  if (values.kind) filters.Kind=values.kind;
  if (values.class) filters.Class=values.class;
  if (values.tag) filters.Tag=values.tag;
  const pf=await engine();
  const sort=values.sort==='latest'?{date:'desc'}:undefined;
  const result=await pf.search(q,{ filters, sort });
  if (!result.results.length) return fallback.map(row=>metadata(row.record));
  return result.results.map(row=>({
    load:async()=> {
      const data=await row.data();
      return {title:data.meta.title, url:data.url, excerpt:data.excerpt};
    }
  }));
}
