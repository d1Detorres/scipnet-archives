import {catalog,el,linkFor} from './core.mjs';
import {suggestions} from './search-engine.mjs';
import {applyAppearance,update} from './storage.mjs';
const menu=document.querySelector('.mobile-toggle');
const sidebar=document.querySelector('#sidebar');
function toggleNav(isOpen) {
  sidebar.classList.toggle('open',isOpen);
  menu.setAttribute('aria-expanded',String(isOpen));
  menu.setAttribute('aria-label',isOpen?'Close navigation':'Open navigation');
}
menu.addEventListener('click',()=>toggleNav(menu.getAttribute('aria-expanded')!=='true'));
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && sidebar.classList.contains('open')) {toggleNav(false);menu.focus();}
});
document.addEventListener('click',event=>{
  if(sidebar.classList.contains('open') && !sidebar.contains(event.target) && !menu.contains(event.target)) toggleNav(false);
});
const kind=new URLSearchParams(location.search).get('kind');
if(kind) for(const anchor of sidebar.querySelectorAll('a')) {
  const target=new URL(anchor.href);
  if(target.pathname!==location.pathname || target.searchParams.get('kind')!==kind) continue;
  anchor.classList.add('active');
  anchor.setAttribute('aria-current','page');
}
document.querySelector('[data-theme-toggle]').addEventListener('click',()=>{
  update(saved=>({...saved,theme:saved.theme==='dark'?'light':'dark'}));
  applyAppearance();
});
const dialog=document.querySelector('#global-search');
const input=dialog.querySelector('[data-quick-input]');
const matches=dialog.querySelector('.suggestions');
const status=dialog.querySelector('[data-quick-status]');
let last;
const openSearch=()=>{
  if(!dialog.open) { dialog.showModal(); input.focus(); }
};
document.querySelector('[data-open-search]').addEventListener('click',openSearch);
document.querySelector('[data-close-search]').addEventListener('click',()=>dialog.close());
document.addEventListener('keydown',event=>{
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k') { event.preventDefault();openSearch(); }
});
input.addEventListener('input',()=>{
  const q=input.value.trim();clearTimeout(last);matches.replaceChildren();
  if(q.length<2){status.textContent='Enter two or more characters for suggestions.';return;}
  last=setTimeout(async()=>{
    try {
      const results=await suggestions(q);
      if(input.value.trim()!==q)return;
      matches.replaceChildren(...results.map(row=>el('li',{},el('a',{href:row.url},row.title))));
      status.textContent=results.length?results.length+' suggestions. Use the arrow keys to navigate.':'No title suggestions. Submit to search document text.';
    } catch {status.textContent='Suggestions unavailable. Submit to search the archive.';}
  },125);
});
dialog.addEventListener('keydown',event=>{
  if(event.key!=='ArrowDown'&&event.key!=='ArrowUp') return;
  const links=[...matches.querySelectorAll('a')];
  if(!links.length)return;
  event.preventDefault();
  const current=links.indexOf(document.activeElement);
  const next=current+(event.key==='ArrowDown'?1:-1);
  (links[next] || input).focus();
});
for(const button of document.querySelectorAll('[data-random]')) button.addEventListener('click',async()=>{
  button.disabled=true;
  try {
    const dossiers=(await catalog()).filter(item=>item.kind==='Anomalies');
    location.assign(linkFor(dossiers[Math.floor(Math.random()*dossiers.length)]));
  } catch {location.assign(button.dataset.fallback);}
  finally{button.disabled=false;}
});
