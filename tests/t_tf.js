// Regression: timeframe buttons must show intraday TFs in Live mode, first load AND reload from saved cache, at several widths, then in Replay.
const {chromium}=require('playwright');const fs=require('fs');const W=__dirname;
const CORS={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Expose-Headers':'CST, X-SECURITY-TOKEN'};
const RES={MINUTE:60,HOUR:3600,DAY:86400,WEEK:604800};
const file=process.argv[2],reloads=+(process.argv[3]||6);
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const dir=fs.mkdtempSync(require('os').tmpdir()+'/prof');
 const ctx=await chromium.launchPersistentContext(dir,{viewport:{width:1500,height:900}});
 const errs=[];
 await ctx.route('**/lightweight-charts*',r=>r.fulfill({body:fs.readFileSync(W+'/package/dist/lightweight-charts.standalone.production.js'),contentType:'application/javascript'}));
 const html=fs.readFileSync(file,'utf8').replace('window.__rd={','window.__rd={_e:s=>eval(s),');
 await ctx.route('http://rd.test/',r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}));
 await ctx.route('https://demo-api-capital.backend-capital.com/**',async r=>{const u=new URL(r.request().url()),m=r.request().method();
  if(m==='OPTIONS')return r.fulfill({status:204,headers:CORS});
  if(u.pathname.endsWith('/session'))return r.fulfill({status:200,headers:{...CORS,CST:'c',"X-SECURITY-TOKEN":'x'},contentType:'application/json',body:'{}'});
  if(u.pathname.includes('/prices/')){const s=RES[u.searchParams.get('resolution')];const from=Date.parse(u.searchParams.get('from')+'Z')/1000,to=Date.parse(u.searchParams.get('to')+'Z')/1000;const out=[];
   for(let t=Math.ceil(from/s)*s;t<=to&&out.length<1000;t+=s){if(new Date(t*1000).getUTCDay()===6)continue;const p=21000+Math.sin(t/7200)*50,px=v=>({bid:+v.toFixed(1),ask:+(v+1).toFixed(1)});
    out.push({snapshotTimeUTC:new Date(t*1000).toISOString().slice(0,19),openPrice:px(p),highPrice:px(p+5),lowPrice:px(p-5),closePrice:px(p+1)})}
   if(!out.length)return r.fulfill({status:404,headers:CORS,contentType:'application/json',body:'{"errorCode":"error.prices.not-found"}'});
   return r.fulfill({status:200,headers:CORS,contentType:'application/json',body:JSON.stringify({prices:out})})}
  return r.fulfill({status:200,headers:CORS,contentType:'application/json',body:'{"markets":[],"status":"OK"}'})});
 await ctx.routeWebSocket('wss://api-streaming-capital.backend-capital.com/connect',ws=>{});
 const pg=ctx.pages()[0]||await ctx.newPage();
 pg.on('pageerror',e=>errs.push(e.message));
 const tfs=()=>pg.evaluate(()=>[...document.querySelectorAll('.tfrow .qtf')].filter(b=>b.offsetParent).map(b=>b.textContent));
 const info=()=>pg.evaluate(()=>{const r=window.__rd,d=r.DS['LIVE:US100'];return{base:d&&d.baseSec,live:document.body.classList.contains('live'),ds:r.G.panes[r.panes[0].i].ds,tf:r.G.panes[r.panes[0].i].tf}});
 await pg.goto('http://rd.test/');await pg.waitForTimeout(1200);
 await pg.evaluate(()=>{const g=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Got it');g&&g.click()});
 await pg.click('#liveBtn');await pg.waitForTimeout(300);
 await pg.fill('#lvEmail','a@b.c');await pg.fill('#lvKey','K');await pg.fill('#lvPass','p');await pg.click('#lvGo');await pg.waitForTimeout(9000);
 let t=await tfs(),i=await info();ok(i.live&&t.includes('1m')&&t.includes('5m')&&t.includes('1h'),'first live load: '+t.join(' ')+' '+JSON.stringify(i));
 // switch to D then reload many times (this uses the saved copy path)
 for(const tf of ['1D','4h','15m']){for(let k=0;k<reloads/3;k++){
   await pg.evaluate(tf=>window.__rd._e('setTf(panes[0],"'+tf+'")'),tf).catch(()=>pg.evaluate(tf=>{const r=window.__rd;r.setTf&&r.setTf(r.panes[0],tf)},tf));
   await pg.waitForTimeout(400);await pg.reload();await pg.waitForTimeout(6000);
   t=await tfs();i=await info();ok(i.live&&t.includes('1m')&&t.includes('5m')&&t.includes('1h')&&t.includes('D'),'reload #'+k+' on '+tf+': '+t.join(' ')+' '+JSON.stringify(i))}}
 for(const w of [1500,1100,800,600]){await pg.setViewportSize({width:w,height:800});await pg.waitForTimeout(500);
   const v=await pg.evaluate(()=>{const r=document.body.classList.contains('m')?document.querySelector('.mtfw'):document.querySelector('.tfrow');if(!r)return null;const b=r.getBoundingClientRect();return{w:b.width,m:document.body.classList.contains('m'),n:[...r.querySelectorAll('.qtf,button')].filter(x=>x.offsetParent).length}});
   ok(v&&v.w>0,'width '+w+': tf row '+JSON.stringify(v))}
 await pg.setViewportSize({width:1500,height:900});
 // Replay mode
 const rb=await pg.$('text=Replay');if(rb){await rb.click();await pg.waitForTimeout(1500)}
 t=await tfs();i=await info();ok(t.includes('1m')&&t.includes('1h'),'replay mode: '+t.join(' ')+' '+JSON.stringify(i));
 ok(!errs.length,'no page errors '+errs.slice(0,3).join(' | '));
 await ctx.close()})();
