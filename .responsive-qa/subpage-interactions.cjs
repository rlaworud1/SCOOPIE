/* 서브 페이지 반응형 및 상호작용 검증 */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium} = require('C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1209-891-0_26.1209.891.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright');
const root = path.resolve(__dirname, '..');
const out = path.join(__dirname, 'subpage-audit');
fs.mkdirSync(out, {recursive:true});
/* 작업 폴더 안의 정적 파일만 로컬 테스트 서버에서 제공한다. */
const server = http.createServer((req,res)=>{
 const file=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));
 if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 fs.readFile(file,(e,data)=>{if(e){res.writeHead(404).end();return;}
 res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.woff':'font/woff'})[path.extname(file)]||'application/octet-stream');res.end(data);});
});

/* 일반 모션, 좁은 높이 팝업, 상단 버튼과 좁은 PC의 겹침을 추가 확인한다. */
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const results=[];
 try {
 for(const name of (process.env.QA_PAGES || 'sub1,sub2,sub3,sub4').split(',')){
  for(const width of [1024,768,360]){
   const page=await browser.newPage({viewport:{width,height:width===360?640:900},reducedMotion:'no-preference'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>r.request().url().includes('google.com/maps')?r.abort():r.continue());
   await page.goto(origin+'/'+name+'.html',{waitUntil:'domcontentloaded'});
   await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,3000))]));
   const row={name,width,errors};
   if(width===1024){
    row.logoOverlapsNavigation=await page.evaluate(()=>{const a=document.querySelector('.header-nav').getBoundingClientRect(),b=document.querySelector('.header-logo a').getBoundingClientRect();return a.right>b.left&&a.left<b.right;});
    await page.screenshot({path:path.join(out,name+'-1024-viewport.png'),animations:'disabled'});
   }
   const selector=({sub1:'.shop-product',sub2:'.event-card',sub3:'.store-story-photo',sub4:'.brand-story-copy h2'})[name];
   await page.locator(selector).first().scrollIntoViewIfNeeded();
   await page.waitForFunction(sel=>Number(getComputedStyle(document.querySelector(sel)).opacity)>.99,selector,{timeout:10000});
   row.motionContentVisible=true;
   if(name==='sub1'){
    await page.locator('.shop-product-image').first().click();
    await page.locator('.shop-detail-nutrition-toggle').isVisible().then(async v=>{if(v){await page.locator('.shop-detail-nutrition-toggle').click();await page.waitForFunction(()=>getComputedStyle(document.querySelector('.shop-detail-nutrition-reveal')).opacity==='1');}});
    row.expandedPopupOverflow=await page.locator('dialog').evaluate(e=>e.scrollWidth-e.clientWidth);
    row.closeButtonVisible=await page.locator('.shop-detail-close').evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;});
    if(width===360)await page.screenshot({path:path.join(out,'sub1-short-expanded-popup.png')});
    await page.keyboard.press('Escape');
   }
   await page.emulateMedia({reducedMotion:'reduce'});
   await page.locator('[data-scroll-top]').scrollIntoViewIfNeeded();
   await page.locator('[data-scroll-top]').click();
   row.backToTop=await page.evaluate(()=>scrollY<2);
   row.overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
   if(name==='sub1'&&width===360){
    await page.locator('[data-shop-tab="goods"]').click();await page.locator('.goods-card').first().scrollIntoViewIfNeeded();await page.evaluate(async()=>{for(const im of document.querySelectorAll('.goods-image img'))im.loading='eager';await Promise.all([...document.querySelectorAll('.goods-image img')].map(i=>i.decode()));});await page.screenshot({path:path.join(out,'sub1-mobile-goods.png')});
   }
   results.push(row);console.log(JSON.stringify(row));await page.close();
  }
 }
 fs.writeFileSync(path.join(out,'interaction-report.json'),JSON.stringify(results,null,2));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
