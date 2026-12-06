import {catalog,el,linkFor,url} from './core.mjs';
import {state,update} from './storage.mjs';
const form=document.querySelector('[data-terminal]');
const input=form.elements.command;
const log=document.querySelector('.terminal-log');
const used=[];
let cursor=0;
const add=(...parts)=>{log.append(el('p',{},...parts));while(log.children.length>120)log.firstElementChild.remove();log.scrollTop=log.scrollHeight;};
const link=(name,path)=>add(el('a',{href:url(path)},name));
const dirs={DIRECTORY:['Foundation directory',''],FACILITIES:['Facility directory','Facilities'],PERSONNEL:['Personnel directory','Personnel'],MTF:['Mobile Task Forces','Task Forces'],GOI:['Groups of Interest','Groups of Interest']};
input.addEventListener('keydown',event=>{
  if(!['ArrowUp','ArrowDown'].includes(event.key))return;
  event.preventDefault();cursor=Math.max(0,Math.min(used.length,cursor+(event.key==='ArrowUp'?-1:1)));input.value=used[cursor]||'';
});
form.addEventListener('submit',async event=>{
  event.preventDefault();
  const line=input.value.trim();
  if(!line)return;
  const button=form.querySelector('button');button.disabled=true;
  used.push(line);if(used.length>60)used.shift();cursor=used.length;input.value='';
  add('> '+line);
  const [verb,...rest]=line.split(/\s+/);const command=verb.toUpperCase(), args=rest.join(' ');
  try{
    if(command==='CLEAR'){log.replaceChildren();return;}
    if(command==='HELP'){add('HELP · SEARCH <term> · OPEN <SCP number> · RANDOM · STATUS · DIRECTORY · FACILITIES · PERSONNEL · MTF · GOI · CLEAR · CLEARANCE <1–5>');return;}
    if(command in dirs){const [label,kind]=dirs[command];link(label,'directory/'+(kind?'?kind='+encodeURIComponent(kind):''));return;}
    if(command==='SEARCH'){if(args)link('Search results for '+args,'search/?q='+encodeURIComponent(args));else add('Usage: SEARCH <term>');return;}
    if(command==='CLEARANCE'){
      if(!/^[1-5]$/.test(args)){add('Usage: CLEARANCE <1–5>');return;}
      update(saved=>({...saved,clearance:Number(args)}));
      add('Fictional clearance set to level '+args+'. All records remain publicly accessible.');return;
    }
    if(!['OPEN','RANDOM','STATUS'].includes(command)){add('Unknown command. Enter HELP for the command list.');return;}
    const data=await catalog();
    const articles=data.filter(row=>row.kind==='Anomalies');
    if(command==='STATUS'){add('Archive online · '+articles.length+' SCP dossiers · '+(data.length-articles.length)+' directory entries · Fictional clearance '+state().clearance);return;}
    const raw=args.match(/^(?:SCP[- ]?)?(\d+)$/i);
    const entry=command==='RANDOM'?articles[Math.floor(Math.random()*articles.length)]:articles.find(record=>record.number===Number(raw?.[1]));
    if(entry)add(el('a',{href:linkFor(entry)},entry.id+' · '+entry.title));
    else add('Record unavailable. Use OPEN <SCP number> or SEARCH <term>.');
  }catch{add('The archive catalog could not be loaded.');}
  finally{button.disabled=false;input.focus();}
});
