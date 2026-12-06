import {el,url} from './core.mjs';
import {applyAppearance,replaceState,state,update} from './storage.mjs';
const settings=document.querySelector('[data-workspace-settings]');
const status=document.querySelector('[data-workspace-status]');
const collections=document.querySelector('[data-collections]');
const importDialog=document.querySelector('[data-import-dialog]');
const dossier=item=>el('a',{href:url('dossier/'+item.slug+'/')},item.id+' · '+item.title);
const button=(name,action)=>{const node=el('button',{type:'button',class:'button'},name);node.addEventListener('click',action);return node;};
function render(){
  const saved=state();
  for(const field of settings.elements)field.value=saved[field.name];
  for(const group of ['bookmarks','history']){
    const target=document.querySelector('[data-'+group+']');
    target.replaceChildren(...saved[group].map(item=>{
      const progress=group==='history'&&saved.progress[item.slug];
      const remove=group==='bookmarks'?button('Remove '+item.id,()=>update(s=>({...s,bookmarks:s.bookmarks.filter(row=>row.slug!==item.slug)}))):null;
      return el('li',{},dossier(item),progress?' · '+Math.round(progress*100)+'% read':'',remove);
    }));
    if(!saved[group].length)target.append(el('li',{},group==='history'?'No reading activity.':'No bookmarks.'));
  }
  const searches=document.querySelector('[data-saved-searches]');
  searches.replaceChildren(...saved.searches.map((item,i)=>el('li',{},el('a',{href:url('search/?'+new URLSearchParams(item))},[item.q,item.kind,item.class,item.tag].filter(Boolean).join(' · ')),
    button('Remove saved search',()=>update(s=>({...s,searches:s.searches.filter((_,j)=>i!==j)}))))));
  if(!saved.searches.length)searches.append(el('li',{},'No saved searches.'));
  function modify(i,action){update(s=>({...s,collections:s.collections.map((c,j)=>i===j?action(c):c)}));}
  collections.replaceChildren(...saved.collections.map((collection,i)=>{
    const options=saved.bookmarks.filter(row=>!collection.items.some(item=>item.slug===row.slug));
    const choose=el('select',{'aria-label':'Bookmark for '+collection.name},...options.map(row=>el('option',{value:row.slug},row.id+' · '+row.title)));
    const append=button('Add bookmark',()=>{const row=options.find(record=>record.slug===choose.value);if(row)modify(i,c=>({...c,items:[...c.items,row]}));});
    const remove=button('Remove collection',()=>update(s=>({...s,collections:s.collections.filter((_,j)=>i!==j)})));
    return el('section',{class:'entry-copy'},el('h3',{},collection.name),
      el('ul',{},...collection.items.map(item=>el('li',{},dossier(item),button('Remove '+item.id,()=>modify(i,c=>({...c,items:c.items.filter(row=>row.slug!==item.slug)})))))),
      el('div',{class:'article-tools'},...(options.length?[choose,append,remove]:[remove])));
  }));
}
window.addEventListener('workspace:change',render);
settings.addEventListener('submit',event=>event.preventDefault());
settings.addEventListener('change',event=>{
  const field=event.target;
  update(s=>({...s,[field.name]:field.type==='number'||field.name==='clearance'?Number(field.value):field.value}));
  applyAppearance();
});
document.querySelector('[data-clear-history]').addEventListener('click',()=>{update(s=>({...s,history:[],progress:{}}));status.textContent='Reading history cleared.';});
document.querySelector('[data-collection-form]').addEventListener('submit',event=>{
  event.preventDefault();const input=event.target.elements.name;const name=input.value.trim();
  if(!name)return;
  if(state().collections.some(c=>c.name.toLowerCase()===name.toLowerCase())){status.textContent='A collection with that name already exists.';return;}
  update(s=>({...s,collections:[...s.collections,{name,items:[]}]}));input.value='';
});
document.querySelector('[data-export]').addEventListener('click',()=>{
  const blob=new Blob([JSON.stringify({version:1,workspace:state()},null,2)],{type:'application/json'});
  const path=URL.createObjectURL(blob);
  el('a',{href:path,download:'scipnet-workspace.json'}).click();
  setTimeout(()=>URL.revokeObjectURL(path),1000);
});
document.querySelector('[data-open-import]').addEventListener('click',()=>importDialog.showModal());
document.querySelector('[data-cancel-import]').addEventListener('click',()=>importDialog.close());
document.querySelector('[data-import-form]').addEventListener('submit',async event=>{
  event.preventDefault();const file=event.target.querySelector('input').files[0];
  const message=event.target.querySelector('[data-import-status]');
  try{
    if(!file||file.size>2_000_000)throw new Error('Choose a workspace JSON file under 2 MB.');
    const data=JSON.parse(await file.text());
    if(data.version!==1||!data.workspace||Array.isArray(data.workspace)||typeof data.workspace!=='object')throw new Error('Unsupported workspace file.');
    replaceState(data.workspace);applyAppearance();event.target.reset();message.textContent='';importDialog.close();
    status.textContent='Workspace imported.';
  }catch(error){message.textContent=error.message;}
});
render();
