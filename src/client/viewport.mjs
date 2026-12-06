export function viewport(svg,width,height,onZoom=()=>{}) {
  let x=0,y=0,scale=1,drag=null;
  const update=()=>{svg.setAttribute('viewBox',[x,y,width/scale,height/scale].join(' '));onZoom(scale);};
  const reset=()=>{x=0;y=0;scale=1;update();};
  const zoom=direction=>{
    const old=scale;
    scale=Math.min(6,Math.max(1,scale*(direction>0?1.32:1/1.32)));
    if(scale===1){reset();return;}
    x+=(width/old-width/scale)/2;y+=(height/old-height/scale)/2;
    update();
  };
  svg.setAttribute('tabindex','0');
  svg.addEventListener('pointerdown',event=>{
    if(event.target.closest('[data-marker],.graph-node')||event.button!==0)return;
    const box=svg.getBoundingClientRect();
    const ratio=Math.min(box.width/width,box.height/height)*scale;
    drag={id:event.pointerId,sx:event.clientX,sy:event.clientY,x,y,ratio};
    svg.setPointerCapture(event.pointerId);
  });
  svg.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId||!drag.ratio)return;
    x=drag.x-(event.clientX-drag.sx)/drag.ratio;y=drag.y-(event.clientY-drag.sy)/drag.ratio;update();
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(type,()=>{drag=null;});
  svg.addEventListener('keydown',event=>{
    if(event.target!==svg)return;
    const offsets={ArrowRight:[20,0],ArrowLeft:[-20,0],ArrowDown:[0,20],ArrowUp:[0,-20]};
    if(offsets[event.key]){event.preventDefault();const [dx,dy]=offsets[event.key];x+=dx/scale;y+=dy/scale;update();}
    if(['+','=','-'].includes(event.key)){event.preventDefault();zoom(event.key==='-'?-1:1);}
    if(event.key==='Home'){event.preventDefault();reset();}
  });
  return {zoom,reset};
}
