import type { APIRoute } from 'astro';
import { publicIndex } from '../../lib/public-index';
export const GET:APIRoute=async()=>new Response('window.solismIndex='+JSON.stringify(await publicIndex())+';\n',{
  headers:{'Content-Type':'application/javascript; charset=utf-8'}
});
