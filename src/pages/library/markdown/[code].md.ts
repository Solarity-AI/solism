import type { APIRoute } from 'astro';
import { groups, markdown, mdPath } from '../../../lib/library';
export const getStaticPaths=()=>['index',...groups.map(g=>g.code)].map(code=>({params:{code}}));
export const GET:APIRoute=({params})=>{
  const body=params.code==='index'
    ? '# Solism Library\n\n'+groups.map(g=>'- ['+g.title+'](.'+mdPath(g).slice('/library/markdown'.length)+')').join('\n\n')+'\n'
    : markdown(groups.find(g=>g.code===params.code)!);
  return new Response(body,{headers:{'Content-Type':'text/markdown; charset=utf-8'}});
};
