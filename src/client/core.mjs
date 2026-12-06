export const base = document.documentElement.dataset.base || '/';
export const url = (path='') => base+path.replace(/^\//,'');
export const linkFor = ({kind,slug}) => url((kind==='Anomalies'?'dossier/':'entry/')+slug+'/');
export const capitalize = (text) => text.replace(/(?:^|[- ])\w/g, token=>token.replace('-',' ').toUpperCase());
export const normalized = (text) => String(text).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
export const queryMatch = (text,query) => normalized(query).split(' ').every(word=>normalized(text).includes(word));
export function el(tag, properties={}, ...children) {
  const node = document.createElement(tag);
  for (const [name,value] of Object.entries(properties)) {
    if (value !== undefined) node.setAttribute(name,value);
  }
  node.append(...children.filter(child=>child!==undefined && child!==null));
  return node;
}
export function badge(value) {
  return el('span',{class:'class-badge class-'+value},el('i'),capitalize(value));
}
export async function loadJSON(path) {
  const response = await fetch(url(path));
  if (!response.ok) throw new Error('Archive request returned '+response.status);
  return response.json();
}
let pending;
export const catalog = () => pending ??= loadJSON('data/catalog.json').catch(error=>{pending=undefined;throw error;});
export function writeQuery(params) {
  const path = new URL(location.href);
  path.search = new URLSearchParams(Object.entries(params).filter(([,value])=>value));
  history.replaceState(null,'',path);
}
export function fillForm(form) {
  const params = new URLSearchParams(location.search);
  for (const field of form.elements) {
    if (field.name && params.has(field.name)) field.value = params.get(field.name);
  }
}
