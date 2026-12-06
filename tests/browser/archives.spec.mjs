import {expect,test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';

test('dashboard renders and navigates',async({page},info)=>{
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('./');
  await expect(page.getByRole('heading',{name:'SCiPNET Archives'})).toBeVisible();
  const menu=page.getByRole('button',{name:'Open navigation'});
  if(await menu.isVisible()){
    await menu.click();
    await expect(page.getByRole('navigation',{name:'Archives'})).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('navigation',{name:'Archives'})).toBeHidden();
    const viewport=page.viewportSize();
    await page.setViewportSize({width:320,height:viewport.height});
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
    await page.setViewportSize(viewport);
  }
  const hero=page.locator('.hero-photo');
  await expect.poll(()=>hero.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
  await page.getByRole('button',{name:'First published'}).click();
  await expect(page.getByRole('button',{name:'First published'})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Updated',exact:true}).click();
  if(process.env.CAPTURE_DIR){
    const path=resolve(process.env.CAPTURE_DIR);
    await mkdir(path,{recursive:true});
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:resolve(path,'dashboard-'+info.project.name+'.png'),fullPage:true});
  }
  await page.getByRole('link',{name:'Browse database'}).click();
  await page.getByLabel('Class',{exact:true}).selectOption('safe');
  await expect(page.locator('[data-list-output] .class-badge').first()).toHaveText('Safe');
  await page.getByLabel('Browse by').selectOption('series');
  await expect(page.locator('[data-groups]').getByText('Series 1',{exact:false}).first()).toBeVisible();
  await page.getByRole('button',{name:'Random record'}).click();
  await expect(page).toHaveURL(/\/dossier\/scp-\d+\//);
  expect(errors).toEqual([]);
});

test('search finds titles, authors, full text and filtered terms',async({page})=>{
  await page.goto('search/?q=SCP-087');
  await expect(page.locator('[data-search-output] a').first()).toContainText('SCP-087');
  await page.getByLabel('Query').fill('Zaeyde');
  await page.getByRole('button',{name:'Search',exact:true}).click();
  await expect(page.locator('[data-search-output] a').first()).toContainText('SCP-087');
  await page.getByLabel('Query').fill('unlit platform staircase');
  await page.getByRole('button',{name:'Search',exact:true}).click();
  await expect(page.locator('[data-search-output] a').first()).toContainText('SCP-087');
  await page.getByLabel('Query').fill('stairwell');
  await page.getByLabel('Object class').selectOption('euclid');
  await expect(page.locator('[data-search-output] a').first()).toContainText('SCP-087');
  await expect(page.locator('[data-search-output] mark').first()).toBeVisible();
  await expect(page).toHaveURL(/class=euclid/);
  await page.getByRole('button',{name:'Save filters'}).click();
  await expect(page.getByRole('status').filter({hasText:'Search saved'})).toBeVisible();
});

test('global search opens and supports suggestion keyboard navigation',async({page})=>{
  await page.goto('./');
  await page.keyboard.press('Control+k');
  const dialog=page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('searchbox').fill('Stairwel');
  await expect(dialog.getByRole('link',{name:/SCP-087/})).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect(dialog.getByRole('link',{name:/SCP-087/})).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/dossier\/scp-087\//);
});

test('dossier tools persist bookmarks, history and appearance',async({page},info)=>{
  await page.goto('dossier/scp-087/');
  await expect(page.getByRole('heading',{name:/SCP-087/})).toBeVisible();
  await expect(page.locator('.article-meta')).toContainText('Zaeyde');
  await expect(page.locator('.prose')).toContainText('Special Containment Procedures');
  await page.getByRole('button',{name:'Bookmark',exact:true}).click();
  await page.getByRole('button',{name:'Reading mode'}).click();
  await page.getByRole('button',{name:/Increase text size/}).click();
  await expect(page.locator('.prose')).toHaveClass(/reading/);
  await expect(page.locator('.prose')).toHaveCSS('font-size','17px');
  await page.getByRole('button',{name:'Switch color theme'}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  if(process.env.CAPTURE_DIR&&info.project.name==='desktop'){
    await page.evaluate(()=>document.fonts.ready);
    await mkdir(resolve(process.env.CAPTURE_DIR),{recursive:true});
    await page.screenshot({path:resolve(process.env.CAPTURE_DIR,'dossier-reading.png')});
  }
  await page.goto('workspace/');
  await expect(page.locator('[data-bookmarks] a').first()).toHaveText(/SCP-087/);
  await expect(page.locator('[data-history] a').first()).toHaveText(/SCP-087/);
  await page.getByLabel('Collection name').fill('Field notes');
  await page.getByRole('button',{name:'Create',exact:true}).click();
  await page.getByRole('button',{name:'Add bookmark'}).click();
  await expect(page.locator('[data-collections] a')).toHaveText(/SCP-087/);
  const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Export preferences'}).click()]);
  expect(download.suggestedFilename()).toBe('scipnet-workspace.json');
  await page.getByRole('button',{name:'Import preferences'}).click();
  await page.getByLabel('Workspace JSON file').setInputFiles({name:'workspace.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,workspace:{theme:'dark',font:20}}))});
  await page.getByRole('button',{name:'Replace workspace'}).click();
  await expect(page.getByText('Workspace imported.')).toBeVisible();
});

test('map filters and graph use documented links',async({page})=>{
  await page.goto('map/');
  await page.getByLabel('Find a site').fill('Site-62');
  await page.getByRole('button',{name:/Dimensional Site-62/}).click();
  await expect(page.locator('[data-map-detail]')).toContainText('Undisclosed');
  await expect(page.locator('[data-map-detail]').getByRole('link',{name:/^SCP-004/})).toBeVisible();
  await page.getByRole('button',{name:'Zoom in'}).click();
  await expect(page.locator('.world')).not.toHaveAttribute('viewBox','0 0 720 340');
  await page.goto('relationships/?record=scp-055');
  await expect(page.locator('[data-graph-detail]')).toContainText('documented connections');
  await page.getByLabel('Connected record type').selectOption('Tales');
  await expect(page.locator('[data-graph-detail]').getByRole('button',{name:/Fifty-Five/})).toBeVisible();
  await page.locator('[data-graph-detail]').getByRole('button',{name:/Fifty-Five/}).click();
  await expect(page).toHaveURL(/record=we-need-to-talk/);
  await expect(page.locator('[data-graph-detail] a',{hasText:'Evidence'}).first()).toBeVisible();
});

test('terminal commands and directory browsing',async({page})=>{
  await page.goto('terminal/');
  const run=async(command)=>{await page.getByLabel('scipnet$').fill(command);await page.getByRole('button',{name:'Run'}).click();};
  await run('HELP');
  await expect(page.getByRole('log')).toContainText('CLEARANCE');
  await run('CLEARANCE 4');
  await run('STATUS');
  await expect(page.getByRole('log')).toContainText('Fictional clearance 4');
  await run('OPEN scp-055');
  await expect(page.getByRole('log').getByRole('link',{name:/SCP-055/})).toBeVisible();
  await run('FACILITIES');
  await page.getByRole('log').getByRole('link',{name:'Facility directory'}).click();
  await expect(page.getByLabel('Directory')).toHaveValue('Facilities');
  await expect(page.getByRole('heading',{name:'Site-19',exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Marion Wheeler',exact:true})).toHaveCount(0);
});

for(const [name,path] of [['dashboard','./'],['dossier','dossier/scp-087/'],['search','search/'],['map','map/']]){
  test('WCAG A/AA automated scan · '+name,async({page})=>{
    await page.goto(path);
    const report=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
    expect(report.violations.map(v=>({id:v.id,targets:v.nodes.map(node=>node.target)}))).toEqual([]);
  });
}
