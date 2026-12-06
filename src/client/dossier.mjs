import {state,update} from './storage.mjs';
const record=document.querySelector('[data-dossier]');
const doc=record.querySelector('.prose');
const bookmark=document.querySelector('[data-bookmark]');
const reading=document.querySelector('[data-reading]');
const immersive=document.querySelector('[data-immersive]');
const resume=document.querySelector('[data-resume]');
const status=document.querySelector('[data-article-status]');
const item={slug:record.dataset.dossier,id:record.dataset.dossierId,title:record.dataset.dossierTitle};
const initial=state().progress[item.slug]||0;
resume.hidden=initial<=.025;
update(saved=>({...saved,history:[item,...saved.history.filter(row=>row.slug!==item.slug)]}));
function refresh(){
  const saved=state();
  const active=saved.bookmarks.some(entry=>entry.slug===item.slug);
  bookmark.setAttribute('aria-pressed',String(active));
  bookmark.querySelector('span').textContent=active?'Bookmarked':'Bookmark';
  doc.style.setProperty('--doc-size',saved.font+'px');
  doc.classList.toggle('reading',saved.mode==='reading');
  doc.classList.toggle('immersive',saved.mode==='immersive');
  reading.setAttribute('aria-pressed',String(saved.mode==='reading'));
  immersive.setAttribute('aria-pressed',String(saved.mode==='immersive'));
}
refresh();
bookmark.addEventListener('click',()=>{
  update(saved=>({...saved,bookmarks:saved.bookmarks.some(row=>row.slug===item.slug)?saved.bookmarks.filter(row=>row.slug!==item.slug):[item,...saved.bookmarks]}));
  refresh();
});
function mode(value){
  update(saved=>({...saved,mode:saved.mode===value?'archive':value}));
  refresh();
}
reading.addEventListener('click',()=>mode('reading'));
immersive.addEventListener('click',()=>mode('immersive'));
for(const button of document.querySelectorAll('[data-text]'))button.addEventListener('click',()=>{
  const saved=update(value=>({...value,font:value.font+Number(button.dataset.text)}));
  status.textContent='Text size '+saved.font+' pixels.';
  refresh();
});
document.querySelector('[data-copy]').addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(location.href);status.textContent='Dossier link copied.';}
  catch{status.textContent='Copy the dossier URL from your address bar.';}
});
document.querySelector('[data-print]').addEventListener('click',()=>window.print());
let printSections=[];
window.addEventListener('beforeprint',()=>{
  printSections=[...doc.querySelectorAll('details:not([open])')];
  for(const section of printSections)section.open=true;
});
window.addEventListener('afterprint',()=>{
  for(const section of printSections)section.open=false;
  printSections=[];
});
let pending;let moved=false;
function progress(){
  const bounds=doc.getBoundingClientRect();
  const fraction=Math.min(1,Math.max(0,-bounds.top/Math.max(1,bounds.height-innerHeight*.6)));
  document.querySelector('.progress').style.setProperty('--read',100*fraction+'%');
  return fraction;
}
function saveProgress(){
  if(moved){const fraction=progress();if(fraction>0.005)update(saved=>({...saved,progress:{...saved.progress,[item.slug]:fraction}}));}
}
window.addEventListener('scroll',()=>{moved=true;progress();clearTimeout(pending);pending=setTimeout(saveProgress,600);},{passive:true});
window.addEventListener('pagehide',saveProgress);
resume.addEventListener('click',()=>{const box=doc.getBoundingClientRect();scrollTo({top:scrollY+box.top+initial*Math.max(1,box.height-innerHeight*.6)});});
function reveal(){
  if(!location.hash)return;
  const section=document.getElementById(location.hash.slice(1));
  if(!section)return;
  for(let current=section.closest('details');current;current=current.parentElement?.closest('details'))current.open=true;
  section.scrollIntoView({block:'start'});
}
window.addEventListener('hashchange',reveal);
reveal();
progress();
