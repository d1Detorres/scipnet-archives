import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import lighthouse from 'lighthouse';
import {chromium} from '@playwright/test';
const port=4330;
const debugPort=9331;
const base=(process.env.SITE_BASE||'/scipnet-archives').replace(/\/$/,'');
const site=process.env.TEST_SITE_URL||('http://127.0.0.1:'+port+base+'/');
const output=resolve(process.env.PERFORMANCE_DIR||'test-results/performance');
const server=process.env.TEST_SITE_URL?null:spawn(process.execPath,['node_modules/astro/bin/astro.mjs','preview','--host','127.0.0.1','--port',String(port)],{stdio:'ignore',env:{...process.env,SITE_BASE:base||'/'}});
let browser;
try{
  for(let i=0;i<30;i++){
    if(await fetch(site).then(r=>r.ok).catch(()=>false))break;
    if(i===29)throw new Error('Preview unavailable');
    await new Promise(done=>setTimeout(done,500));
  }
  browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--remote-debugging-port='+debugPort]});
  await mkdir(output,{recursive:true});
  const summary={};
  for(const [device,location] of [['mobile',site],['desktop',site],['mobile dossier',new URL('dossier/scp-087/',site).href]]){
    const desktop=device==='desktop';
    const settings={
      extends:'lighthouse:default',
      settings:desktop?{formFactor:'desktop',screenEmulation:{mobile:false,width:1430,height:900,deviceScaleFactor:1,disabled:false},throttlingMethod:'simulate'}:{formFactor:'mobile',throttlingMethod:'simulate'},
    };
    const result=await lighthouse(location,{port:debugPort,output:'html',logLevel:'error',onlyCategories:['performance','accessibility','best-practices','seo']},settings);
    const {lhr}=result;
    summary[device]={
      ...Object.fromEntries(Object.entries(lhr.categories).map(([key,value])=>[key,Math.round(value.score*100)])),
      lcpMs:Math.round(lhr.audits['largest-contentful-paint'].numericValue),
      cls:lhr.audits['cumulative-layout-shift'].numericValue,
      bytes:lhr.audits['total-byte-weight'].numericValue,
    };
    await writeFile(resolve(output,device.replace(' ','-')+'.html'),result.report);
  }
  await writeFile(resolve(output,'summary.json'),JSON.stringify(summary,null,2)+'\n');
  console.log(JSON.stringify(summary,null,2));
}finally{await browser?.close();server?.kill();}
