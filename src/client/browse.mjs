import {badge,capitalize,catalog,el,fillForm,linkFor,queryMatch,writeQuery} from './core.mjs';
const form=document.querySelector('[data-browser]');
const output=document.querySelector('[data-list-output]');
const label=document.querySelector('[data-list-status]');
const nav=document.querySelector('[data-list-pagination]');
const groups=document.querySelector('[data-groups]');
const isDatabase=form.dataset.browser==='articles';
const size=20;
let page=0;
let request=0;
fillForm(form);
function card(row) {
  return el('a',{class:'entry-card',href:linkFor(row)},el('span',{class:'mono'},row.id+' · '+(row.series?'Series '+row.series:row.kind)),el('h2',{},row.title),row.classification?badge(row.classification):null,el('p',{},row.excerpt||row.summary||''));
}
function table(rows) {
  const headings=['Record','Designation','Class','Revised'];
  const head=el('thead',{},el('tr',{},...headings.map(title=>el('th',{scope:'col'},title))));
  const body=el('tbody',{},...rows.map(row=>el('tr',{},el('td',{},el('a',{href:linkFor(row)},row.id)),el('td',{},row.title),el('td',{},badge(row.classification)),el('td',{class:'table-date'},row.updated?.slice(0,10)||'Undated'))));
  return el('table',{class:'record-table'},head,body);
}
function groupIndex(rows, params) {
  if(!groups) return;
  const options={series:['series','Series '],classes:['class',''],tags:['tag','']};
  const config=options[params.mode];
  groups.hidden=!config;
  if(!config)return;
  const [field,prefix]=config;
  const values=new Map();
  for(const row of rows) {
    for(const value of field==='tag'?row.tags:[field==='class'?row.classification:row.series]){
      values.set(value,(values.get(value)||0)+1);
    }
  }
  const link=(value,count)=>{
    const search=new URLSearchParams(Object.entries({...params,[field]:String(value)}).filter(([,v])=>v));
    return el('a',{href:'?'+search},prefix+(field==='class'?capitalize(String(value)):value),el('b',{},String(count)));
  };
  groups.replaceChildren(...[...values].sort(([a],[b])=>typeof a==='number'?a-b:String(a).localeCompare(b)).map(([v,n])=>link(v,n)));
}
async function render() {
  const check=++request;
  const params=Object.fromEntries(new FormData(form));
  try {
    const data=(await catalog()).filter(row=>isDatabase?row.kind==='Anomalies':row.kind!=='Anomalies');
    if(check!==request)return;
    groupIndex(data,params);
    const rows=data.filter(row=>(!params.kind||row.kind===params.kind)&&(!params.class||row.classification===params.class)&&(!params.series||String(row.series)===params.series)&&(!params.tag||row.tags?.includes(params.tag))&&queryMatch([row.id,row.title,row.summary,row.authors?.join(' '),row.aliases?.join(' ')].join(' '),params.q));
    if(params.mode==='updated') rows.sort((a,b)=>b.updated.localeCompare(a.updated));
    const pageCount=Math.max(1,Math.ceil(rows.length/size));
    page=Math.min(page,pageCount-1);
    const visible=rows.slice(page*size,(page+1)*size);
    label.textContent=rows.length+(isDatabase?' records':' entries');
    const view=!isDatabase?'cards':params.mode;
    output.className=visible.length?(view==='cards'?'cards':view==='numerical'?'group-index':'panel table-wrap'):'';
    output.replaceChildren(...(!visible.length?[el('p',{},'No matching records.')]:view==='cards'?visible.map(card):view==='numerical'?visible.map(row=>el('a',{href:linkFor(row)},row.id,el('span',{},row.title))):[table(visible)]));
    nav.hidden=pageCount<=1;
    nav.querySelector('[data-previous]').disabled=page<=0;
    nav.querySelector('[data-next]').disabled=page>=pageCount-1;
    nav.querySelector('[data-page-label]').textContent='Page '+(page+1)+' of '+pageCount;
  }catch{label.textContent='Live filters are unavailable. The static records remain below.';}
}
function refresh(){page=0;writeQuery(Object.fromEntries(new FormData(form)));render();}
form.addEventListener('submit',event=>{event.preventDefault();refresh();});
form.addEventListener('input',refresh);
nav.querySelector('[data-previous]').addEventListener('click',()=>{page--;render();});
nav.querySelector('[data-next]').addEventListener('click',()=>{page++;render();});
render();
