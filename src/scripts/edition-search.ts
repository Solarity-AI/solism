import {searchIndex,type Hit} from '../lib/edition-search';
const items=(window as Window & {solismIndex?:Hit[]}).solismIndex;
if (items) {
  const find=searchIndex(items);
  const tools=document.querySelector<HTMLElement>('[data-search-tools]')!;
  const input=tools.querySelector('input')!;
  const section=tools.querySelector('select')!;
  const count=tools.querySelector('output')!;
  const list=document.getElementById('matches')!;
  const directory=document.querySelector<HTMLElement>('[data-directory]')!;
  const more=document.querySelector<HTMLButtonElement>('[data-more]')!;
  let results:ReturnType<typeof find>=[], shown=0;
  function extend(){
    const start=shown;
    for (const {item,rank} of results.slice(start,start+25)) {
      const li=document.createElement('li'), link=document.createElement('a'), meta=document.createElement('p');
      link.href=item.url;
      link.textContent=item.title;
      meta.textContent=item.area+' · '+['Exact match','Starts with','Title or alias','In the text'][rank];
      li.append(link,meta);
      list.append(li);
      shown++;
    }
    more.hidden=shown===results.length;
    count.value=results.length?shown+' of '+results.length+' results':input.value.trim()?'No matches. Try another word or section.':'';
  }
  function update(){
    list.replaceChildren();
    directory.hidden=Boolean(input.value.trim());
    results=find(input.value,section.value);
    shown=0;
    extend();
  }
  tools.hidden=false;
  more.addEventListener('click',()=>{const start=shown;extend();list.children[start]?.querySelector('a')?.focus();});
  input.addEventListener('input',update);
  section.addEventListener('change',update);
  input.addEventListener('keydown',e=>{if(e.key==='Enter') list.querySelector('a')?.focus();});
  tools.querySelector('[data-clear]')!.addEventListener('click',()=>{section.value='';input.value='';update();input.focus();});
}
