import { normalizeSearch } from '../lib/search-text';
const tools=document.querySelector<HTMLElement>('[data-tools]')!;
const search=tools.querySelector<HTMLInputElement>('[data-entry-search]')!;
const filters=[...tools.querySelectorAll<HTMLSelectElement>('[data-filter]')];
const articles=[...document.querySelectorAll<HTMLElement>('[data-entry]')];
// The previous and next links name other entries and must not become search terms.
const text=articles.map(a=>normalizeSearch([...a.querySelectorAll('h2,h3,p,li')]
  .map(node=>node.textContent).join(' ')));
const count=tools.querySelector('output')!;
function update(){
  const query=normalizeSearch(search.value);
  let shown=0;
  articles.forEach((a,i)=>{
    a.hidden=!text[i].includes(query)||filters.some(f=>f.value&&!(a.dataset[f.dataset.filter!]??'').split('|').includes(f.value));
    if(!a.hidden) shown++;
  });
  count.value=shown+' of '+articles.length+' entries';
}
function reset(){
  search.value='';
  filters.forEach(f=>f.value='');
  update();
}
function reveal(){
  const article=articles.find(a=>'#'+a.id===location.hash);
  if(!article) return;
  if(article.hidden) reset();
  article.querySelector('details')!.open=true;
  article.scrollIntoView();
}
tools.hidden=false;
tools.addEventListener('input',update);
tools.querySelector('[data-reset]')!.addEventListener('click',()=>{reset();search.focus();});
tools.querySelector<HTMLSelectElement>('[data-medium]')?.addEventListener('change',event=>{
  const value=(event.target as HTMLSelectElement).value;
  if(/^\/library\/pop-culture\/[a-z-]+\/$/.test(value)) location.assign(value);
});
window.addEventListener('hashchange',reveal);
reveal();
