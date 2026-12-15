const {chromium}=require('playwright');const fs=require('fs');
const CORS={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,PUT,DELETE,OPTIONS','Access-Control-Expose-Headers':'CST, X-SECURITY-TOKEN'};
const RES={MINUTE:60,HOUR:3600,DAY:86400};const base={US100:21000,US500:6000,US30:44000,DE40:19000};
let calls=[],nLogin=0,refuse=0;
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:+(process.env.W||390),height:+(process.env.H||844)},isMobile:true,hasTouch:true,deviceScaleFactor:2});const pg=await ctx.newPage();
 const errs=[];pg.on('pageerror',e=>errs.push(e.stack||e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push(m.text())});
 await ctx.route('**/lightweight-charts*',r=>r.fulfill({body:fs.readFileSync(__dirname+'/package/dist/lightweight-charts.standalone.production.js'),contentType:'application/javascript'}));
 const html=fs.readFileSync(process.argv[2]||__dirname+'/../replay-desk.html','utf8').replace('window.__rd={','window.__rd={_e:s=>eval(s),');
 await ctx.route('http://rd.test/',r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}));
 await ctx.route('https://demo-api-capital.backend-capital.com/**',async r=>{const u=new URL(r.request().url()),m=r.request().method();calls.push(m+' '+u.pathname+u.search);
  if(m==='OPTIONS')return r.fulfill({status:204,headers:CORS});
  if(u.pathname.endsWith('/session')){if(m==='POST'&&++nLogin&&refuse-->0)return r.fulfill({status:429,headers:CORS,contentType:'application/json',body:'{"errorCode":"error.too-many.requests"}'});const bd=JSON.parse(r.request().postData()||'{}');if(r.request().headers()['x-cap-api-key']!=='K')return r.fulfill({status:401,headers:CORS,contentType:'application/json',body:'{"errorCode":"error.invalid.api.key"}'});
    return r.fulfill({status:200,headers:{...CORS,CST:'cst1','X-SECURITY-TOKEN':'xst1'},contentType:'application/json',body:'{}'})}
  if(r.request().headers()['cst']!=='cst1')return r.fulfill({status:401,headers:CORS,body:'{"errorCode":"error.invalid.session.token"}'});
  if(u.pathname.includes('/prices/')){const ep=decodeURIComponent(u.pathname.split('/').pop()),res=u.searchParams.get('resolution'),s=RES[res];
    const from=Date.parse(u.searchParams.get('from')+'Z')/1000,to=Date.parse(u.searchParams.get('to')+'Z')/1000;const out=[];
    for(let t=Math.ceil(from/s)*s;t<=to&&out.length<1000;t+=s){const d=new Date(t*1000).getUTCDay();if(d===6)continue;const p=base[ep]+Math.sin(t/7200)*50;
      const px=v=>({bid:+v.toFixed(1),ask:+(v+1).toFixed(1)});out.push({snapshotTime:'x',snapshotTimeUTC:new Date(t*1000).toISOString().slice(0,19),openPrice:px(p),highPrice:px(p+5),lowPrice:px(p-5),closePrice:px(p+1)})}
    if(!out.length)return r.fulfill({status:404,headers:CORS,contentType:'application/json',body:'{"errorCode":"error.prices.not-found"}'});
    return r.fulfill({status:200,headers:CORS,contentType:'application/json',body:JSON.stringify({prices:out})})}
  if(u.pathname.endsWith('/markets'))return r.fulfill({status:200,headers:CORS,contentType:'application/json',body:JSON.stringify({markets:[{epic:'DE40',instrumentName:'Germany 40'}]})});
  if(u.pathname.endsWith('/ping'))return r.fulfill({status:200,headers:CORS,contentType:'application/json',body:'{"status":"OK"}'});
  r.fulfill({status:404,headers:CORS,body:'{}'})});
 let wsMsgs=[],wsRef=null;
 await ctx.routeWebSocket('wss://api-streaming-capital.backend-capital.com/connect',ws=>{wsRef=ws;ws.onMessage(m=>{wsMsgs.push(JSON.parse(m))})});
 await pg.goto('http://rd.test/');await pg.waitForTimeout(1200);
 await pg.evaluate(()=>{const g=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Got it');g&&g.click()});
 const ok=(c,msg)=>{console.log((c?'PASS ':'FAIL ')+msg);if(!c)process.exitCode=1};
 ok(await pg.$('#liveBtn'),'live button exists');
 
 await pg.emulateMedia({colorScheme:'dark'});
 const tap=async s=>{await (await pg.$(s)).tap();await pg.waitForTimeout(250)};
 const tg=await pg.$('#tipOk');if(tg&&await tg.isVisible())await tg.tap();
 await tap('#mMode');await pg.screenshot({path:'ml-mode.png'});await tap('#msheet [data-mm=live]');await pg.waitForTimeout(300);
 ok(await pg.isVisible('#lvEmail'),'connect dialog from phone mode switch');await pg.screenshot({path:'ml-connect.png'});
 await pg.fill('#lvEmail','a@b.c');await pg.fill('#lvKey','K');await pg.fill('#lvPass','p');await tap('#lvGo');await pg.waitForTimeout(9000);
 const st=await pg.evaluate(()=>({live:document.body.classList.contains('live'),mode:document.getElementById('mMode').dataset.st,tabs:[...document.querySelectorAll('#mnav [data-m]')].map(b=>b.dataset.m).join(),rbar:getComputedStyle(document.getElementById('rbar')).display}));
 console.log(JSON.stringify(st));ok(st.live&&st.tabs.includes('alerts')&&st.rbar==='none','live on phone: alerts tab, no replay bar');

 if(await pg.isVisible('#dock'))await pg.touchscreen.tap(195,30);await pg.waitForTimeout(500);
 refuse=1;const n0=nLogin;
 await pg.evaluate(()=>window.__rd._e('liveConnect()'));await pg.waitForTimeout(800);
 const bar=await pg.evaluate(()=>{const e=document.getElementById('mLiveBar');return{vis:!e.hidden,t:e.textContent}});console.log(JSON.stringify(bar));
 ok(await pg.evaluate(()=>window.__rd._e('LV.status'))==='wait','refused login: waiting to retry');
 await pg.waitForTimeout(4500);ok(await pg.isVisible('#mLiveBar'),'phone shows the Live bar while reconnecting: '+(await pg.textContent('#mLiveBar')));await pg.screenshot({path:'mr-bar.png'});
 await pg.waitForTimeout(14000);ok(nLogin>=n0+2&&await pg.evaluate(()=>window.__rd._e('LV.status'))==='on','retried by itself and is live again (logins '+nLogin+')');ok(!(await pg.isVisible('#mLiveBar')),'bar gone when live');
 // candles off screen -> Fit chip
 await pg.evaluate(()=>window.__rd._e('{const p=activePane();cfg(p).autoScale=false;applyScale(p);p.chart.priceScale("right").setVisibleRange({from:-2600,to:1200})}'));await pg.waitForTimeout(1500);
 ok(await pg.isVisible('#mFit'),'fit chip shows when candles are off screen');await pg.screenshot({path:'mr-fit.png'});await (await pg.$('#mFit')).tap();await pg.waitForTimeout(1200);
 ok(!(await pg.isVisible('#mFit'))&&await pg.evaluate(()=>window.__rd._e('cfg(activePane()).autoScale'))===true,'tapping Fit turns auto on and the chip goes');
 ok(!errs.length,'no errors '+errs.join('|'));await b.close()})();
