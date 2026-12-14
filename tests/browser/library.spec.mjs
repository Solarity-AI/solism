import { test, expect } from '@playwright/test';
test('private search, aliases, keyboard access, filters and a directly linked explanation',async({page})=>{
  await page.goto('/search/');
  const input=page.getByRole('searchbox');
  const calls=[];
  page.on('request',r=>calls.push(r.url()));
  await input.fill('Matrix');
  const result=page.locator('#matches a').first();
  await expect(result).toHaveText('The Matrix');
  await page.locator('[data-search-tools] select').selectOption({label:'Lab'});
  await expect(page.locator('output')).toContainText('No matches');
  await page.locator('[data-clear]').click();
  await expect(input).toHaveValue('');
  await input.fill('the matrix');
  await input.press('Enter');
  await expect(result).toBeFocused();
  expect(calls.filter(url=>url.includes('atrix'))).toEqual([]);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/library\/pop-culture\/franchises\/#pc-01-01$/);
  await expect(page.locator('#pc-01-01 details')).toHaveAttribute('open','');
  await page.getByRole('searchbox').fill('highlander');
  await expect(page.locator('article:visible')).toHaveCount(1);
  await page.locator('[data-reset]').click();
  await expect(page.locator('article:visible')).toHaveCount(30);
});
test('script-free readers can browse, inspect and follow sources',async({browser,baseURL})=>{
  const context=await browser.newContext({baseURL,javaScriptEnabled:false});
  try {
    const page=await context.newPage();
    await page.goto('/search/');
    const target=page.locator('[data-directory] a[href$="#pc-01-01"]');
    await target.locator('xpath=ancestor::details/summary').click();
    await target.click();
    await page.locator('#pc-01-01 summary').click();
    await expect(page.locator('#pc-01-01 a[rel=noreferrer]')).toHaveCount(2);
  } finally{await context.close();}
});
for(const width of [320,390,880,881,1440]) test('menu, category, search, print and reduced motion fit '+width,async({page})=>{
  await page.setViewportSize({width,height:820});
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const path of ['/library/','/library/pop-culture/franchises/','/search/']){
    await page.goto(path);
    if(width<=880)await page.locator('.nav-compact-toggle').click();
    await page.locator('[data-nav-menu] summary').first().click();
    const box=await page.locator('.nav-panel--teachings').boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(-1);expect(box.x+box.width).toBeLessThanOrEqual(width+1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.keyboard.press('Escape');
  }
  await page.emulateMedia({media:'print'});
  await expect(page.locator('[data-search-tools]')).toBeHidden();
});
