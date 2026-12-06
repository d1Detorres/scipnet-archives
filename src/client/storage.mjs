const key='scipnet.workspace.v1';
const defaults = () => ({ theme:'dark', motion:'system', mode:'archive', font:16, clearance:1, bookmarks:[], history:[], collections:[], searches:[], progress:{} });
const object = value => value && typeof value==='object' && !Array.isArray(value);
const slug = /^scp-\d{3,}$/;
const text = (value,length) => typeof value==='string' ? value.slice(0,length) : '';
const inRange = (value,min,max,fallback) => Number.isFinite(value) ? Math.min(max,Math.max(min,value)) : fallback;
const list = (value,limit) => Array.isArray(value) ? value.slice(0,limit) : [];
const chapter = (item) => {
  if (!object(item) || typeof item.slug!=='string' || !slug.test(item.slug)) return null;
  return {slug:item.slug,id:item.slug.toUpperCase(),title:text(item.title,160)};
};
export function sanitizeState(input) {
  const state=defaults();
  if (!object(input)) return state;
  state.theme=input.theme==='light'?'light':'dark';
  state.motion=input.motion==='reduce'?'reduce':'system';
  state.mode=['archive','reading','immersive'].includes(input.mode)?input.mode:'archive';
  state.font=inRange(input.font,13,28,16);
  state.clearance=Math.round(inRange(input.clearance,1,5,1));
  state.bookmarks=[...new Map(list(input.bookmarks,500).map(chapter).filter(Boolean).map(a=>[a.slug,a])).values()];
  state.history=[...new Map(list(input.history,100).map(chapter).filter(Boolean).map(a=>[a.slug,a])).values()];
  state.collections=list(input.collections,50).filter(object).map(c=>({
    name:text(c.name,64).trim(), items:list(c.items,500).map(chapter).filter(Boolean),
  })).filter(c=>c.name);
  state.searches=list(input.searches,30).filter(object).map(s=>Object.fromEntries(['q','kind','class','tag','sort'].map(k=>[k,text(s[k],200)]))).filter(s=>s.q||s.kind||s.class||s.tag);
  if (object(input.progress)) {
    state.progress=Object.fromEntries(Object.entries(input.progress).slice(-500).filter(([key,value])=>slug.test(key)&&Number.isFinite(value)).map(([key,value])=>[key,inRange(value,0,1,0)]));
  }
  return state;
}
let memory;
export function state() {
  try { return sanitizeState(JSON.parse(localStorage.getItem(key)) || memory); }
  catch { return sanitizeState(memory); }
}
export function replaceState(value) {
  memory=sanitizeState(value);
  try {localStorage.setItem(key,JSON.stringify(memory));} catch { /* Session memory remains usable. */ }
  window.dispatchEvent(new Event('workspace:change'));
  return memory;
}
export const update = (change) => replaceState(change(state()));
export function applyAppearance() {
  const value=state();
  document.documentElement.dataset.theme=value.theme;
  document.documentElement.dataset.motion=value.motion;
}
