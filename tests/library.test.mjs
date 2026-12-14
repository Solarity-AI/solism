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
});
test('every indexed entry is unique and has matching HTML and Markdown prose and citations',()=>{
  assert.equal(new Set(entries.map(e=>e.id)).size,entries.length);
  assert.equal(new Set(entries.map(e=>e.url)).size,entries.length);
  for(const group of groups){
    const $=load(read(group.path+'index.html'));
    const md=read(mdPath(group));
    assert.equal(md,markdown(group));
    assert.equal($('article[data-entry]').length,30);
    for(const e of group.entries){
      const article=$('#'+e.id);
      assert.equal(article.length,1);
      for(const [,value] of paragraphs(e)){
        assert.ok(normalized(article.text()).includes(normalized(value)),e.id+' HTML');
        assert.ok(normalized(md.replace(/\\([\\\x60*_[\]<>])/g,'$1')).includes(normalized(value)),e.id+' Markdown');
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
  if (process.env.SOLISM_RELEASE_CHECK==='1'||groups.length===60) ready(groups);
});
