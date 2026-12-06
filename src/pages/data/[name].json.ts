import type {APIRoute, GetStaticPaths} from 'astro';
import {articles,entities,catalog} from '../../lib/data';
export const getStaticPaths = (()=>['catalog','graph'].map(name=>({params:{name}}))) satisfies GetStaticPaths;
export const GET: APIRoute = ({params}) => {
  if (params.name === 'catalog') return Response.json(catalog);
  const nodes = catalog.map(({id,slug,title,kind})=>({id,slug,title,kind}));
  const edges = [
    ...articles.flatMap(a=>a.links.map(to=>({from:a.slug,to,evidence:a.source}))),
    ...entities.flatMap(e=>e.links.map(link=>({from:e.slug,...link}))),
  ];
  return Response.json({nodes,edges});
};
