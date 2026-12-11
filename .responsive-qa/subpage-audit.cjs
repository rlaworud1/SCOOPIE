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
/* 각 페이지에서 화면 넘침과 헤더, 탭, 팝업 동작을 검사한다. */
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=`http://127.0.0.1:${server.address().port}`;
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const report=[];
 try{
 for(const name of (process.env.QA_PAGES || 'sub1,sub2,sub3,sub4').split(',')){
 for(const width of process.env.QA_WIDTHS ? process.env.QA_WIDTHS.split(',').map(Number) : [1920,1280,1024,820,769,768,540,480,390,361,360,320]){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
  const errors=[],missing=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(origin))missing.push(r.url().replace(origin,''));});
  await page.route('**/*',r=>r.request().url().includes('google.com/maps')?r.abort():r.continue());
  await page.goto(`${origin}/${name}.html`,{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,4000))]));
  const row=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,viewport:document.documentElement.clientWidth,header:document.querySelector('header').getBoundingClientRect().width,footer:document.querySelector('footer').getBoundingClientRect().width,bodyWidth:document.body.getBoundingClientRect().width,badImages:[...document.images].filter(i=>i.complete&&!i.naturalWidth&&i.getAttribute('src')).map(i=>i.getAttribute('src')),fonts:[...document.fonts].map(f=>[f.family,f.status])}));
  Object.assign(row,{name,width,errors,missing});
  if(row.overflow>1)row.wide=await page.evaluate(()=>[...document.querySelectorAll('header,main,main>section,footer,.header-main,.footer-inner')].map(e=>({selector:e.className,width:Math.round(e.getBoundingClientRect().width),right:Math.round(e.getBoundingClientRect().right)})).filter(e=>e.right>innerWidth+1));
  if(width>768){
   const nav=page.locator('.header-nav [data-menu]').first();await nav.focus();
   row.desktopMenuOpen=await page.locator('#header-menu').getAttribute('aria-hidden')==='false';
   row.desktopMenuOverflow=await page.locator('.header-menu-inner').evaluate(e=>e.scrollWidth-e.clientWidth);
   await page.keyboard.press('Escape');
  }
  const search=page.locator('[data-search-toggle]');await search.click();
  row.searchOpen=await search.getAttribute('aria-expanded')==='true';
  row.searchOverflow=await page.locator('.header-search').evaluate(e=>e.scrollWidth-e.clientWidth);
  await page.keyboard.press('Escape');
  if([768,390,360,320].includes(width)){
   const toggle=page.locator('[data-header-menu-toggle]');await toggle.click();row.menuOpen=await toggle.getAttribute('aria-expanded')==='true';await page.keyboard.press('Escape');row.menuClosed=await toggle.getAttribute('aria-expanded')==='false';
   if(name==='sub1'){
    await page.locator('[data-shop-tab="goods"]').click();row.goodsColumns=await page.locator('.goods-grid').first().evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length);
    await page.reload({waitUntil:'domcontentloaded'});row.goodsRestored=await page.locator('#shop-goods-panel').isVisible();
    await page.locator('[data-shop-tab="menu"]').click();await page.locator('.shop-filters [data-filter="drink"]').click();row.drinks=await page.locator('#shop-product-list>.shop-product:visible').count();await page.locator('.shop-filters [data-filter="all"]').click();
    await page.locator('.shop-product-image').first().click();row.popupOpen=await page.locator('#shop-product-dialog').evaluate(e=>e.open);
    const nut=page.locator('.shop-detail-nutrition-toggle');if(await nut.isVisible()){await nut.click();row.nutritionOpen=await nut.getAttribute('aria-expanded')==='true';await nut.click();}
    row.popupOverflow=await page.locator('#shop-product-dialog').evaluate(e=>e.scrollWidth-e.clientWidth);
    await page.screenshot({path:path.join(out,`${name}-${width}-popup.png`)});
    await page.keyboard.press('Escape');row.popupClosed=await page.locator('#shop-product-dialog').evaluate(e=>!e.open);
   }
   if(name==='sub2'){await page.locator('.event-card-image').first().click();row.posterOpen=await page.locator('dialog').evaluate(e=>e.open);await page.keyboard.press('Escape');row.posterClosed=await page.locator('dialog').evaluate(e=>!e.open);}
  }
  if([1920,768,390,360,320].includes(width)){
   await page.evaluate(async()=>{for(const im of document.images)im.loading='eager';await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));window.scrollTo(0,0);document.activeElement?.blur();});
   await page.screenshot({path:path.join(out,`${name}-${width}.png`),fullPage:true,animations:'disabled'});
  }
  report.push(row);console.log(JSON.stringify(row));await page.close();
 }
 }
 fs.writeFileSync(path.join(out,process.env.QA_PHASE==='verify'?'verified-report.json':'report.json'),JSON.stringify(report,null,2));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
