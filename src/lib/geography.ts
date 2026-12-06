import {readFileSync} from 'node:fs';

const world: {features:{geometry:{type:string;coordinates:number[][][]|number[][][][]}}[]} = JSON.parse(readFileSync('public/media/world.geojson','utf8'));
export const width=720, height=340;
export const project=(lon:number,lat:number)=>[(lon+180)/360*width,(83-lat)/153*height];
const land=world.features.flatMap(({geometry})=>geometry.type==='Polygon'?[geometry.coordinates as number[][][]]:geometry.coordinates as number[][][][]);
export const landPath=land.map(poly=>poly.map(ring=>ring.map(([lon,lat],i)=>(i===0?'M':'L')+project(lon,lat).map(n=>n.toFixed(1)).join(' ')).join('')+'Z').join(' ')).join(' ');
