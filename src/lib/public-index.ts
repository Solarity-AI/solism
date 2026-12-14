import { chapterUrl, getChapters } from './codex';
import { comparisonPages } from './navigation';
import { comparisons } from './comparisons';
import { permalink, quotes } from './quotes';
import { entries, groups, sections } from './library';
import { protocols } from './lab';
import { sessions } from './practice';
import type { Hit } from './edition-search';
import { readFileSync } from 'node:fs';

export async function publicIndex(){
  const hits:Hit[]=[];
  function add(area:string,title:string,url:string,body:string,aliases:string[]=[]){hits.push({area,title,url,body,aliases});}
  for(const [title,path] of [['Principles','principles'],['Origins','about'],['Daily Rituals','rituals'],['Brotherhood','brotherhood']]){
    const copy=readFileSync('src/pages/'+path+'.astro','utf8').split('---').slice(2).join(' ')
      .replace(/<(style|script)[^>]*>[\s\S]*?<\/\1>/g,' ').replace(/<[^>]+>|\{[^}]*\}/g,' ').replace(/\s+/g,' ');
    add(path==='brotherhood'?'Brotherhood':'Teachings',title,'/'+path+'/',copy,path==='rituals'?['Meditation','Practice']:[]);
  }
  add('Teachings','The Solist Codex','/codex/','Read all eight chapters in order.',['Codex']);
  for (const ch of await getChapters()) add('Teachings',ch.data.title,chapterUrl(ch),ch.body??'');
  for (const session of sessions) add('Teachings',session.name,'/rituals/?session='+session.id+'#timer',session.reflection,[session.moment]);
  for (const page of comparisonPages) {
    const essay=comparisons[page.slug];
    add('Teachings',page.title,page.url,essay.intro+' '+essay.entries.map(e=>[e.idea,e.agreement,e.disagreement].join(' ')).join(' '),essay.entries.map(e=>e.name));
  }
  for(const q of quotes) add('Quotations',q.text,permalink(q),Object.values(q).filter(v=>typeof v==='string').join(' '),[q.id]);
  for (const s of sections) add('Library',s.name,s.path,s.purpose);
  for (const g of groups) add('Library',g.title,g.path,g.question);
  for (const e of entries) add('Library',e.title,e.url,[e.by,e.fit,e.bridge,e.limit,e.takeaway,e.theme].join(' '),[...e.aliases,...e.concepts]);
  for(const p of Object.values(protocols)) add('Lab',p.title,p.path,p.question+' '+p.outcome,[p.version]);
  add('Lab','Experimental Methods','/lab/methods/','Controls, blinding, null results, stopping rules, uncertainty and replication.');
  return hits;
}
