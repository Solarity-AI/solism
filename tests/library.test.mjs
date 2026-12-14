import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load } from 'cheerio';
import { entries, sections, groups, mdPath, markdown, paragraphs, conceptId, practiceLink } from '../src/lib/library.ts';
import { searchIndex } from '../src/lib/edition-search.ts';
const read=p=>readFileSync('dist'+p,'utf8');
const taxonomy=JSON.parse(readFileSync('docs/solism/taxonomy.json'));
const normalized=s=>s.replace(/\s+/g,' ').trim();

test('catalog preserves every approved ID and explanation with independently traceable corrections',()=>{
  const pop=sections.find(s=>s.slug==='pop-culture');
  assert.equal(pop.groups.length,12);
  const changes=new Set(),ids=new Set();
  for(const g of pop.groups){
    const source=JSON.parse(readFileSync('docs/solism/catalog/'+g.slug+'.json'));
    assert.equal(g.question,source.question);
    assert.equal(g.entries.length,30);
    for (const [index,e] of g.entries.entries()){
      const r=source.items[index];
      assert.equal(e.id,'pc-'+r.id.replace('.','-'));
      ids.add(e.id);
      assert.equal(e.reachChecked,'2026-12-14');
      for(const k of ['rank','title','by','stance','theme']) assert.equal(e[k],r[k]);
      if(['fit','bridge','limit','reach','reachUrl'].some(k=>e[k]!==r[k])||e.sources[0].url!==r.url||e.sources[0].locator!==r.by||e.sources.length>1) changes.add(r.id);
    }
  }
  assert.equal(ids.size,360);
  const documented=JSON.parse(readFileSync('src/data/source-corrections.json'));
  assert.deepEqual([...changes].sort(),Object.keys(documented).sort());
  for(const id of ['03.08','12.13','12.14','12.24']) assert.ok(changes.has(id));
  assert.match(entries.find(e=>e.id==='pc-02-13').reach,/at least 2,500/);
  assert.match(entries.find(e=>e.id==='pc-02-24').limit,/18 hours/);
  assert.match(entries.find(e=>e.id==='pc-03-08').reach,/2017 Emmy/);
  const lesson=entries.find(e=>e.id==='pc-05-07');
  assert.match(lesson.sources[0].locator,/season 2, episode 9/);
  assert.match(lesson.sources[0].url,/\/bitter-work\//);
  const edition=entries.find(e=>e.id==='pc-08-26');
  assert.match(edition.reach,/volume 1 of The Perfect Edition/);
  assert.match(edition.reachUrl,/\/series\/195611-/);
});
test('every indexed entry is unique and has matching HTML and Markdown prose and citations',()=>{
  assert.equal(new Set(entries.map(e=>e.id)).size,entries.length);
  assert.equal(new Set(entries.map(e=>e.url)).size,entries.length);
  for(const group of groups){
    const $=load(read(group.path+'index.html'));
    const md=read(mdPath(group));
    assert.equal(md,markdown(group));
    const mdText=normalized(md.replace(/\\([\\\x60*_[\]<>])/g,'$1'));
    assert.equal($('article[data-entry]').length,30);
    for(const e of group.entries){
      const article=$('#'+e.id);
      assert.equal(article.length,1);
      const htmlText=normalized(article.text());
      for(const [,value] of paragraphs(e)){
        assert.ok(htmlText.includes(normalized(value)),e.id+' HTML');
        assert.ok(mdText.includes(normalized(value)),e.id+' Markdown');
      }
      if(e.practice) {
        const [label,link]=practiceLink(e.practice);
        assert.equal(article.find('a[href="'+link+'"]').text(),'Lab · '+label);
        assert.ok(md.includes('https://solism.solarityai.com'+link));
      }
      for(const source of [...e.sources.map(s=>s.url),...(e.reachUrl?[e.reachUrl]:[])]){
        assert.ok(article.find('a').toArray().some(a=>a.attribs.href===source),e.id);
        assert.ok(md.includes(source));
      }
      for(const c of e.concepts)assert.ok(article.find('a').toArray().some(a=>a.attribs.href==='/library/concepts/#'+conceptId(c)));
    }
  }
});
test('search stays on its own page, folds accents and ranks names and aliases before body hits',()=>{
  const script=read('/search/edition.js');
  assert.doesNotMatch(script,/\/lab\/results\/|solism\.practice\.checkmarks/);
  assert.doesNotMatch(read('/index.html'),/edition\.js|solismIndex/);
  const index=JSON.parse(script.slice('window.solismIndex='.length).trim().replace(/;$/,''));
  const search=searchIndex(index);
  assert.ok(search('The Matrix').some(h=>h.item.url.endsWith('#pc-01-01')&&h.rank===0));
  assert.equal(search('The Matrix','Lab').length,0);
  assert.equal(search('  ').length,0);
  const indexed=new Set(index.filter(item=>item.area==='Library').map(item=>item.url));
  for(const entry of entries) assert.ok(indexed.has(entry.url),entry.id+' searchable');
  for(const [query,id] of [['Amrita','my-09-01'],['amṛta','my-09-01'],['siddhis','es-08-01']]){
    const matches=search(query,'Library');
    assert.ok(matches.some(hit=>hit.rank===0&&hit.item.url.endsWith('#'+id)),query);
  }
  const fixture=searchIndex(['siddhi','amṛta'].map(title=>({title,area:'Library',aliases:[],body:'siddhis and amrita'})));
  assert.equal(fixture('siddhis')[0].item.title,'siddhi');
  assert.equal(fixture('Amrita')[0].item.title,'amṛta');
});
test('the release refuses missing categories and counts only actual records',()=>{
  const required=taxonomy.sections.flatMap(s=>s.categories.map(g=>g.code));
  function ready(loaded) {
    assert.equal(loaded.length,60,'All 60 categories must be ready to publish');
    assert.deepEqual(loaded.map(g=>g.code),required);
    assert.ok(loaded.every(g=>g.entries.length===30));
    assert.equal(loaded.flatMap(g=>g.entries).length,1800);
  }
  assert.equal(sections.length,6);
  assert.equal(required.length,60);
  assert.throws(()=>ready(groups.slice(0,12)),/60 categories/);
  ready(groups);
  assert.deepEqual(sections.map(section=>section.count),[420,420,300,120,180,360]);
});

test('every reflection belongs to its entry and never repeats a category introduction',()=>{
  const prompts=JSON.parse(readFileSync('src/data/pop-culture-reflections.json'));
  const supplied=entries.filter(e=>e.rank);
  const questions=new Set(groups.map(g=>normalized(g.question)));
  assert.deepEqual(Object.keys(prompts).sort(),supplied.map(e=>e.id.slice(3).replace('-','.')).sort());
  assert.equal(new Set(entries.map(e=>normalized(e.takeaway).toLowerCase())).size,1800);
  for(const e of supplied){
    assert.equal(e.takeaway,prompts[e.id.slice(3).replace('-','.')]);
    assert.match(e.takeaway,/\?$/);
    assert.ok(!questions.has(normalized(e.takeaway)),e.id+' repeats a category question');
  }
});

test('the research collection keeps unique introductions and independent treatments',()=>{
  const research=entries.filter(e=>!e.rank);
  assert.equal(new Set(groups.map(g=>g.question)).size,groups.length);
  for(const field of ['title','fit','bridge','limit','takeaway']){
    const seen=new Map();
    for(const entry of research){
      const value=normalized(entry[field]).toLowerCase();
      assert.ok(!seen.has(value),entry.id+' repeats '+field+' of '+seen.get(value));
      seen.set(value,entry.id);
    }
  }
  const get=id=>research.find(e=>e.id===id);
  assert.match(get('st-03-16').fit,/95 and older/);
  assert.match(get('st-02-28').fit,/single case/);
  assert.notEqual(get('es-10-18').sources[0].locator,get('es-06-10').sources[0].locator);
  const links=load(read('/library/concepts/index.html'));
  const destinations=new Set(links('a[href]').map((_,a)=>links(a).attr('href')).get());
  for (const e of entries) assert.ok(destinations.has(e.url),e.id+' in concept index');
  const immortality=links('#topic-immortality a').map((_,a)=>links(a).attr('href')).get();
  for (const s of sections) assert.ok(immortality.some(url=>url.startsWith(s.path)),s.name);
});
