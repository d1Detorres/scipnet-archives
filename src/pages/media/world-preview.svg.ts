import type {APIRoute} from 'astro';
import {landPath,project,width,height} from '../../lib/geography';
import {facilities} from '../../lib/data';

export const GET: APIRoute = () => {
  const markers=facilities.flatMap(({location})=>{
    if(location?.longitude===undefined||location.latitude===undefined)return [];
    const [x,y]=project(location.longitude,location.latitude);
    return '<g transform="translate('+x+' '+y+')"><circle r="7" fill="#a7483833" stroke="#f19484"/><circle r="2.6" fill="#f19484"/></g>';
  });
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'">'+
    '<defs><pattern id="grid" width="31" height="31" patternUnits="userSpaceOnUse"><path d="M0 31V0h31" fill="none" stroke="#7d838c" stroke-opacity=".23"/></pattern></defs>'+
    '<rect width="720" height="340" fill="#151a1f"/><rect width="720" height="340" fill="url(#grid)"/>'+
    '<path fill="#272f34" stroke="#4b555d" stroke-width=".6" fill-rule="evenodd" d="'+landPath+'"/>'+markers.join('')+'</svg>';
  return new Response(svg,{headers:{'Content-Type':'image/svg+xml'}});
};
