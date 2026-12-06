import {el,fillForm,writeQuery} from './core.mjs';
import {search} from './search-engine.mjs';
import {update} from './storage.mjs';
const form=document.querySelector('[data-search-form]');
const output=document.querySelector('[data-search-output]');
const label=document.querySelector('[data-search-status]');
const nav=document.querySelector('[data-search-pages]');
const pageSize=10;
let result=[],page=0,serial=0;
fillForm(form);
function card(hit){
  const node=el('li',{class:'search-result'},el('a',{href:hit.url},hit.title));
  const summary=el('p');
  if(hit.excerpt) summary.innerHTML=hit.excerpt; // Pagefind HTML-escapes source text and only inserts highlight markup.
  else summary.textContent=hit.plain_excerpt||'';
  node.append(summary);
  return node;
}
async function render(){
  const current=++serial;
  const chunk=await Promise.all(result.slice(page*pageSize,(page+1)*pageSize).map(row=>row.load()));
  if(serial!==current)return;
  const hits=chunk.filter(Boolean);
  output.replaceChildren(...hits.map(card));
  nav.hidden=result.length<=pageSize;
  nav.querySelector('[data-search-prev]').disabled=page<=0;
  nav.querySelector('[data-search-next]').disabled=(page+1)*pageSize>=result.length;
  nav.querySelector('[data-search-page]').textContent='Page '+(page+1);
}
async function run(){
  const current=++serial;
  const values=Object.fromEntries(new FormData(form));
  writeQuery(values);
  page=0;
  label.textContent='Searching…';output.replaceChildren();nav.hidden=true;
  try {
    result=await search(values);
    if(current!==serial)return;
    label.textContent=result.length?'Matching records':'No matching records. Try a different term or remove a filter.';
    await render();
  } catch { if(current===serial||current+1===serial)label.textContent='The search index is unavailable. Try again or browse the database.'; }
}
form.addEventListener('submit',event=>{event.preventDefault();run();});
for(const select of form.querySelectorAll('select')) select.addEventListener('change',run);
nav.querySelector('[data-search-prev]').addEventListener('click',()=>{page--;render();});
nav.querySelector('[data-search-next]').addEventListener('click',()=>{page++;render();});
document.querySelector('[data-save-search]').addEventListener('click',()=>{
  const values=Object.fromEntries(new FormData(form));
  if(!values.q&&!values.kind&&!values.class&&!values.tag){label.textContent='Enter a term or choose a filter to save.';return;}
  update(saved=>({...saved,searches:[values,...saved.searches.filter(row=>JSON.stringify(values)!==JSON.stringify(row))]}));
  label.textContent='Search saved to My Workspace.';
});
if(location.search)run();
