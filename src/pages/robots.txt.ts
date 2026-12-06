import type {APIRoute} from 'astro';
import {url} from '../lib/data';
export const GET: APIRoute = ({site}) => new Response('User-agent: *\nAllow: /\nSitemap: '+new URL(url('sitemap-index.xml'),site)+'\n',{headers:{'Content-Type':'text/plain'}});
