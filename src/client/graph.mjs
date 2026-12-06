import {el,fillForm,linkFor,loadJSON,writeQuery} from './core.mjs';
import {viewport} from './viewport.mjs';
const form=document.querySelector('[data-graph-controls]');
const panel=document.querySelector('[data-graph-detail]');
const svg=document.querySelector('.graph-frame svg');
const canvas=svg.querySelector('g');
const control=viewport(svg,740,440);
for(const button of document.querySelectorAll('[data-graph-zoom]'))button.addEventListener('click',()=>control.zoom(Number(button.dataset.graphZoom)));
document.querySelector('[data-graph-reset]').addEventListener('click',control.reset);
fillForm(form);
function shape(tag,attributes,text){
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [name,value] of Object.entries(attributes))node.setAttribute(name,value);
  if(text)node.textContent=text;
  return node;
}
try{
  const graph=await loadJSON('data/graph.json');
  const indexed=new Map(graph.nodes.map(node=>[node.slug,node]));
  function go(record){form.elements.record.value=record;form.elements.kind.value='';control.reset();render();canvas.querySelector('.root')?.focus();}
  function render(){
    const params=Object.fromEntries(new FormData(form));
    const center=indexed.get(params.record)||indexed.get('scp-055')||graph.nodes[0];
    const linked=new Map();
    for(const edge of graph.edges){
      const slug=edge.from===center.slug?edge.to:edge.to===center.slug?edge.from:null;
      const node=indexed.get(slug);
      if(node&&(!params.kind||node.kind===params.kind)&&!linked.has(slug))linked.set(slug,{node,evidence:edge.evidence});
    }
    const neighbors=[...linked.values()];
    const visible=neighbors.slice(0,18);
    canvas.replaceChildren();
    function nodeFor(record,x,y,root=false){
      const group=shape('g',{transform:'translate('+x+' '+y+')',class:'graph-node'+(root?' root':''),tabindex:0,role:'button','aria-label':record.title});
      group.append(shape('circle',{r:root?19:13}),shape('text',{y:root?38:28},record.id));
      const activate=()=>root?location.assign(linkFor(record)):go(record.slug);
      group.addEventListener('click',activate);
      group.addEventListener('keydown',event=>{if(['Enter',' '].includes(event.key)){event.preventDefault();activate();}});
      return group;
    }
    const mapNodes=visible.map(({node},i)=>{
      const radians=-Math.PI/2+(i/visible.length)*Math.PI*2;
      const x=370+Math.cos(radians)*255,y=218+Math.sin(radians)*151;
      canvas.append(shape('line',{x1:370,y1:218,x2:x,y2:y}));
      return nodeFor(node,x,y);
    });
    canvas.append(nodeFor(center,370,218,true),...mapNodes);
    panel.replaceChildren(el('h2',{},center.title),el('p',{},el('a',{href:linkFor(center)},'Open selected record')),el('p',{class:'fine',role:'status'},neighbors.length+' documented connections'+(neighbors.length>visible.length?' · '+visible.length+' shown on graph':'')));
    if(neighbors.length)panel.append(el('ul',{class:'graph-neighbors'},...neighbors.map(({node,evidence})=>{
      const select=el('button',{class:'button',type:'button'},node.id+' · '+node.title);
      select.addEventListener('click',()=>go(node.slug));
      return el('li',{},select,' ',el('a',{href:evidence},'Evidence'));
    })));
    else panel.append(el('p',{},'No documented connections match this selection.'));
    writeQuery({...params,record:center.slug});
  }
  form.addEventListener('submit',event=>event.preventDefault());
  form.addEventListener('change',()=>{control.reset();render();});
  render();
}catch{panel.replaceChildren(el('p',{},'The relationship index could not be loaded.'));}
