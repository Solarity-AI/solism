import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import taxonomy from '../../docs/solism/taxonomy.json' with { type: 'json' };
import introductions from '../data/library-introductions.json' with { type: 'json' };
import reflections from '../data/pop-culture-reflections.json' with { type: 'json' };
import corrections from '../data/source-corrections.json' with { type: 'json' };

export type Citation = { title: string; locator: string; url: string };
const experiments={
  psychic:['Binary prediction','/lab/psychic/'],
  cognitive:['Color and word interference','/lab/cognitive/'],
  consciousness:['A comparison of attention conditions','/lab/consciousness/'],
  methods:['Planning an experiment','/lab/methods/'],
} as const;
export type Practice = {
  protocol?: Exclude<keyof typeof experiments,'methods'>;
  level: string; purpose: string; provenance: string; prerequisites: string; materials: string[];
  minutes: number; frequency: string; steps: string[]; stop: string; experiences: string;
  limitations: string; risks: string; record: string; test: string;
};
export type Entry = {
  id: string; title: string; by: string; period: string; aliases: string[]; fit: string; bridge: string;
  limit: string; takeaway: string; concepts: string[]; sources: Citation[]; practice?: Practice;
  rank?: number; theme?: string; stance?: string; reach?: string; reachUrl?: string; reachChecked?: string;
};
type Seed = Pick<Entry, 'id'|'title'|'by'|'fit'|'bridge'|'limit'> & {
  section: string; rank: number; theme: string; stance: string; reach: string; reachUrl: string; url: string; locator?: string; further?: Citation[];
};
type Group = typeof taxonomy.sections[number]['categories'][number];
const read = (p: string) => JSON.parse(readFileSync(resolve(p), 'utf8'));
const check = (ok: unknown, context: string) => { if (!ok) throw new Error('Library validation failed for ' + context); };
const meaningful = (s: unknown) => typeof s === 'string' && s.trim() && !/\b(?:lorem ipsum|placeholder|TKTK|TBD|TODO)\b/i.test(s);
const web = (s: string) => {
  const u = new URL(s);
  return u.protocol === 'https:' && !u.username && !u.password && !/^(localhost|example\.)/.test(u.hostname);
};
const serial = (n: number) => String(n).padStart(2, '0');
const ids = new Set<string>(), passages = new Set<string>(), paths = new Set<string>();
const prompts: Record<string, string> = reflections;
const notes: Record<string, Partial<Seed>> = corrections;
// One approved theme is preserved per supplied work. Related ideas can span several shelves.
const relatedThemes:Record<string,string[]>={
  '01.03':['immortality','rivalry'], '08.03':['immortality','memory'],
  '09.03':['immortality','rivalry'], '10.02':['immortality','discipline']
};
const variants: Record<string, string[]> = {
  amrita: ['amṛta','amrita'], siddhi: ['siddhi','siddhis'], 'the matrix':['matrix']
};
function aliases(r: Entry) {
  const text = [r.title, ...r.aliases, ...r.concepts].join(' ').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  return [...new Set([...r.aliases, ...Object.entries(variants).filter(([key]) => text.includes(key)).flatMap(([,a]) => a)])];
}

export function practiceLink(p: Practice) {
  return experiments[p.protocol??'methods'];
}

function category(g: Group, section: string) {
  check(!paths.has(g.path) && g.path === '/library/' + section + '/' + g.slug + '/', g.code);
  paths.add(g.path);
  const pop = 'seedCategory' in g;
  let items: Entry[];
  let question: string;
  if (pop) {
    const data: { number:number; slug:string; question:string; items: Seed[] } = read('docs/solism/catalog/'+g.slug+'.json');
    check(data.slug===g.slug && data.number===g.seedCategory && data.question===g.question, g.code);
    question=data.question;
    items=data.items.map((original,idx) => {
      const r={...original,...notes[original.id]};
      check(r.id===serial(data.number)+'.'+serial(idx+1) && r.rank===idx+1 && r.section===(idx<10?'original':'new') &&
        [r.theme,r.stance,r.reach].every(meaningful) && web(r.reachUrl),r.id);
      return {...r, reachChecked:'2026-12-14', id:'pc-'+r.id.replace('.','-'), period:'', aliases:[], concepts:[r.theme,...(relatedThemes[r.id]??[])],
        takeaway:prompts[r.id], sources:[{title:r.title,url:r.url,locator:r.locator || r.by},
          ...(r.further??[]),
          ...(r.id==='12.14'?[{title:'No Game No Life',url:'https://ngnl.jp/tv/story/story2.html',locator:'Official adaptation · episode 2, Tet and the Ten Covenants'}]:[])]};
    });
  } else {
    const path='src/data/library/'+g.code+'.json';
    items=read(path);
    question=(introductions as Record<string,string>)[g.code];
    check(meaningful(question),g.code+' introduction');
  }
  check(Array.isArray(items) && items.length===30 && new Set(items.map(r=>r.title.toLowerCase().trim())).size===30,g.code);
  const entries=items.map((r,i) => {
    check(r.id===g.code+'-'+serial(i+1) && !ids.has(r.id),g.code);
    ids.add(r.id);
    check((pop || meaningful(r.period)) && [r.title,r.by,r.fit,r.bridge,r.limit,r.takeaway].every(meaningful) &&
      Array.isArray(r.aliases) && r.aliases.every(meaningful) && r.concepts.length && r.concepts.every(meaningful) &&
      r.sources.length && r.sources.every(s=>meaningful(s.title)&&meaningful(s.locator)&&web(s.url)),r.id);
    for (const text of [r.fit,r.bridge,r.limit,r.takeaway]) {
      const key=text.toLowerCase().replace(/\W+/g,' ').trim();
      check(!passages.has(key),r.id+' repeated explanation');
      passages.add(key);
    }
    if (section==='practical-magic') {
      const p=r.practice;
      check(p && (!p.protocol||['psychic','cognitive','consciousness'].includes(p.protocol)) &&
        taxonomy.practiceLevels.includes(p.level) && Number.isSafeInteger(p.minutes) && p.minutes>0 &&
        Array.isArray(p.steps) && p.steps.length && Array.isArray(p.materials) &&
        p.steps.every(meaningful) && p.materials.every(meaningful) &&
        [p.purpose,p.provenance,p.prerequisites,p.frequency,p.stop,p.experiences,p.limitations,p.risks,p.record,p.test].every(meaningful),r.id);
    }
    return {...r, aliases:aliases(r), url:g.path+'#'+r.id, category:g.title, section};
  });
  return {...g,question,entries,section};
}
export const sections=taxonomy.sections.map(s=>{
  const groups=s.categories.map(g=>category(g,s.slug));
  return {...s,groups,count:groups.reduce((sum,g)=>sum+g.entries.length,0)};
});
export const groups=sections.flatMap(s=>s.groups);
export const entries=groups.flatMap(g=>g.entries);
export type Article=typeof entries[number];
export type Category=typeof groups[number];
export const concepts=[...new Map(entries.flatMap(e=>e.concepts).map(c=>[c.toLowerCase(),c])).values()].sort((a,b)=>a.localeCompare(b,'en'));
export const conceptId=(s:string)=>'topic-'+encodeURIComponent(s.toLowerCase()).replaceAll('%','_');
export function paragraphs(e:Article): [string,string][] {
  const p=e.practice;
  const lines:[string,string][]=[];
  if(p) {
    lines.push(['Purpose',p.purpose],['Level',p.level],['Time',p.minutes+' minutes · '+p.frequency],
      ['Materials',p.materials.join(', ')||'None'],['Before you begin',p.prerequisites],
      ...p.steps.map((s,i):[string,string]=>['Step '+(i+1),s]),['When to stop',p.stop],['Keep a record',p.record],
      ['Check the result',p.test],['Origins',p.provenance],['Reported experiences',p.experiences],
      ['Limits',p.limitations],['Risks',p.risks]);
  }
  lines.push([e.rank?'The example':'The account',e.fit],['Connection to Solism',e.bridge],
    ['Where it differs',e.limit],['Consider',e.takeaway]);
  if (e.reach) lines.push(['Cultural reach',e.reach+(e.reachChecked?' Checked '+e.reachChecked+'.':'')]);
  return lines;
}
const md = (text:string) => text.replace(/([\\\x60*_[\]<>])/g,'\\$1').replace(/\r?\n/g,' ');
export const mdPath=(g:Category)=>'/library/markdown/'+g.code+'.md';
export function markdown(g:Category) {
  const records=g.entries.map(e=>[
    '## '+md(e.title)+' · '+e.id,md([e.by,e.period,e.theme,e.stance].filter(Boolean).join(' · ')),
    ...paragraphs(e).map(([title,body])=>'**'+title+'**\n\n'+md(body)),
    ...(e.practice?['[Lab · '+practiceLink(e.practice)[0]+'](https://solism.solarityai.com'+practiceLink(e.practice)[1]+')']:[]),
    'Concepts · '+md(e.concepts.join(', ')),
    ...e.sources.map(s=>'['+md(s.title+' · '+s.locator)+'](<'+s.url+'>)'),
    ...(e.reachUrl?['[Source for cultural reach](<'+e.reachUrl+'>)']:[]),
    '[Read online](https://solism.solarityai.com'+e.url+')'
  ].join('\n\n'));
  return ['# '+md(g.title),md(g.question),...records].join('\n\n')+'\n';
}
