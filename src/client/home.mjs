import {el,badge,url} from './core.mjs';
import {state} from './storage.mjs';
for(const button of document.querySelectorAll('[data-recents]')) button.addEventListener('click',()=>{
  for(const entry of document.querySelectorAll('[data-recents]')) entry.setAttribute('aria-pressed',String(button===entry));
  for(const panel of document.querySelectorAll('[data-recents-list]')) panel.hidden=panel.dataset.recentsList!==button.dataset.recents;
});
const now = new Date();
const records = JSON.parse(document.querySelector('#daily-records').textContent);
const start=Date.UTC(2026,11,5);
const epoch=Math.floor((Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())-start)/86_400_000);
const daily=records[((epoch%records.length)+records.length)%records.length];
if(daily){
  document.querySelector('[data-feature-id]').textContent=daily.id;
  document.querySelector('[data-feature-title]').textContent=daily.title;
  document.querySelector('[data-feature-excerpt]').textContent=daily.excerpt;
  document.querySelector('[data-feature-class]').replaceChildren(badge(daily.className));
  for(const link of document.querySelectorAll('[data-feature-link]')) link.href=daily.href;
}
function activity(){
  const saved=state();
  for(const list of document.querySelectorAll('[data-local-preview]')) {
    const recent=saved[list.dataset.localPreview].slice(0,3);
    if(recent.length) list.replaceChildren(...recent.map(item=>el('li',{},el('a',{href:url('dossier/'+item.slug+'/')},item.id+' · '+item.title))));
  }
}
activity();
window.addEventListener('pageshow',activity);
