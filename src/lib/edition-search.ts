import {normalizeSearch} from './search-text.ts';
export type Hit = {title:string; area:string; url:string; body:string; aliases:string[]};
const aliases:Record<string,string>={siddhis:'siddhi',amrta:'amrita','daily meditation':'daily rituals','practice':'daily rituals'};
const fold=(v:string)=>normalizeSearch(v).split(/\s+/).map(word=>aliases[word]??word).join(' ');
export function searchIndex(items:Hit[]){
  const index=items.map(item=>({item,names:[item.title,...item.aliases].map(fold),body:fold(item.body)}));
  return (input:string, area='')=>{
    const term=fold(input);
    if(!term) return [];
    return index.filter(({item})=>!area||area===item.area).map(({item,names,body})=>{
      const rank=names.includes(term)?0:names.some(s=>s.startsWith(term))?1:
        names.some(s=>s.includes(term))?2:body.includes(term)?3:4;
      return {item,rank};
    }).filter(hit=>hit.rank<4).sort((a,b)=>a.rank-b.rank||a.item.title.localeCompare(b.item.title,'en'));
  };
}
