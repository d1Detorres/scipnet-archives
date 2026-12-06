import {catalog,el,fillForm,linkFor,queryMatch,writeQuery} from './core.mjs';
import {viewport} from './viewport.mjs';
const form=document.querySelector('[data-map-filters]');
const detail=document.querySelector('[data-map-detail]');
const list=document.querySelector('[data-map-list]');
const svg=document.querySelector('.world');
const control=viewport(svg,720,340);
for(const button of document.querySelectorAll('[data-map-zoom]'))button.addEventListener('click',()=>control.zoom(Number(button.dataset.mapZoom)));
document.querySelector('[data-map-reset]').addEventListener('click',control.reset);
fillForm(form);
let selected=new URLSearchParams(location.search).get('site');
try{
  const all=await catalog();
  const sites=all.filter(row=>row.kind==='Facilities');
  const markers=new Map([...svg.querySelectorAll('[data-marker]')].map(node=>[node.dataset.marker,node]));
  const show=(site)=>{
    selected=site.slug;
    const loc=site.location;
    const linked=[...site.links,...all.filter(row=>row.links?.some(edge=>edge.to===site.slug)).map(row=>({to:row.slug}))].map(edge=>all.find(row=>row.slug===edge.to)).filter(Boolean);
    detail.replaceChildren(el('h2',{},site.title),el('p',{},site.summary),el('p',{class:'fine'},loc.label+' · '+loc.precision),el('p',{},el('a',{href:linkFor(site)},'Open facility dossier')));
    if(linked.length)detail.append(el('h3',{},'Documented links'),el('ul',{},...[...new Set(linked)].map(e=>el('li',{},el('a',{href:linkFor(e)},e.id+' · '+e.title)))));
    render();
  };
  function render(){
    const params=Object.fromEntries(new FormData(form));
    const visible=sites.filter(site=>(!params.region||site.location.region===params.region)&&(!params.type||site.location.type===params.type)&&queryMatch(site.title+' '+site.location.label,params.q));
    for(const [slug,node] of markers) {
      const available=visible.some(site=>site.slug===slug);
      node.style.display=available?'':'none';
      node.setAttribute('aria-pressed',String(selected===slug));
    }
    list.replaceChildren(...visible.map(site=>{
      const button=el('button',{type:'button',class:'button','aria-pressed':String(selected===site.slug)},site.title+' · '+site.location.precision);
      button.addEventListener('click',()=>{show(site);[...list.querySelectorAll('button')].find(b=>b.getAttribute('aria-pressed')==='true')?.focus();});
      return el('li',{},button);
    }));
    if(!visible.length)list.append(el('li',{},'No facilities match these filters.'));
    writeQuery({...params,site:selected});
  }
  for(const [slug,node] of markers){
    const activate=()=>show(sites.find(site=>site.slug===slug));
    node.addEventListener('click',activate);
    node.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();activate();}});
  }
  form.addEventListener('submit',event=>event.preventDefault());
  form.addEventListener('input',render);
  const initial=sites.find(site=>site.slug===selected);
  if(initial)show(initial);else render();
}catch{detail.replaceChildren(el('p',{},'Map details could not load. Facility dossiers are available in the list.'));}
