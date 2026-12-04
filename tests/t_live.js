const {chromium}=require('playwright');const fs=require('fs');
const CORS={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,PUT,DELETE,OPTIONS','Access-Control-Expose-Headers':'CST, X-SECURITY-TOKEN'};
const RES={MINUTE:60,HOUR:3600,DAY:86400};const base={US100:21000,US500:6000,US30:44000,DE40:19000};
let calls=[];
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1500,height:900}});const pg=await ctx.newPage();
 const errs=[];pg.on('pageerror',e=>errs.push(e.stack||e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push(m.text())});
 await ctx.route('**/lightweight-charts*',r=>r.fulfill({body:fs.readFileSync(__dirname+'/package/dist/lightweight-charts.standalone.production.js'),contentType:'application/javascript'}));
 const html=fs.readFileSync(process.argv[2]||'/home/claude/rd/replay-desk.html','utf8').replace('window.__rd={','window.__rd={_e:s=>eval(s),');
 await ctx.route('http://rd.test/',r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}));
 await ctx.route('https://demo-api-capital.backend-capital.com/**',async r=>{const u=new URL(r.request().url()),m=r.request().method();calls.push(m+' '+u.pathname+u.search);
  if(m==='OPTIONS')return r.fulfill({status:204,headers:CORS});
  if(u.pathname.endsWith('/session')){const bd=JSON.parse(r.request().postData()||'{}');if(r.request().headers()['x-cap-api-key']!=='K')return r.fulfill({status:401,headers:CORS,contentType:'application/json',body:'{"errorCode":"error.invalid.api.key"}'});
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
 await pg.click('#liveBtn');await pg.waitForTimeout(300);
 ok(await pg.isVisible('#lvEmail'),'connect dialog opens when no key');
 await pg.fill('#lvEmail','a@b.c');await pg.fill('#lvKey','BAD');await pg.fill('#lvPass','p');await pg.click('#lvGo');await pg.waitForTimeout(800);
 ok(/API key is wrong/.test(await pg.textContent('#lvMsg')),'bad key message: '+await pg.textContent('#lvMsg'));
 await pg.fill('#lvKey','K');await pg.click('#lvGo');await pg.waitForTimeout(9000);
 const st=await pg.evaluate(()=>{const r=window.__rd;return{live:document.body.classList.contains('live'),ds:r.panes.map(p=>r.G.panes[p.i].ds),n:r.DS['LIVE:US100'].bars.length,view:r.panes[0].view.length,status:r.LV.status,rbar:getComputedStyle(document.getElementById('rbar')).display}});
 console.log(JSON.stringify(st));
 ok(st.live&&st.ds[0]==='LIVE:US100'&&st.n>5000&&st.view>100,'live mode loads history');ok(st.rbar==='none','replay bar hidden');
 ok(wsMsgs.some(m=>m.destination==='OHLCMarketData.subscribe'&&m.cst==='cst1'),'ws subscribed: '+wsMsgs.map(m=>m.destination).join(','));
 // stream ticks
 const lastT=await pg.evaluate(()=>{const b=window.__rd.DS['LIVE:US100'].bars;return b[b.length-1].t});
 const send=(t,c,pt='bid')=>wsRef.send(JSON.stringify({destination:'ohlc.event',payload:{resolution:'MINUTE',epic:'US100',type:'classic',priceType:pt,t:t*1000,o:21000,h:Math.max(21000,c),l:Math.min(21000,c),c}}));
 send(lastT,22222);send(lastT,99999,'ask');await pg.waitForTimeout(300);
 let r=await pg.evaluate(()=>{const p=window.__rd.panes[0];return p.view[p.view.length-1]});ok(r.close===22222,'same-minute tick updates candle ('+r.close+')');ok(r.high>=22222,'high updated');
 send(lastT+60,21500);await pg.waitForTimeout(300);
 r=await pg.evaluate(()=>{const d=window.__rd.DS['LIVE:US100'];return{n:d.bars.length,last:d.bars[d.bars.length-1].c}});ok(r.last===21500,'new minute appended');
 for(let k=2;k<8;k++)send(lastT+60*k,21500+k);await pg.waitForTimeout(300);
 r=await pg.evaluate(()=>{const p=window.__rd.panes[0];return p.view[p.view.length-1].close});ok(r===21507,'5m candle follows stream ('+r+')');
 wsRef.send(JSON.stringify({destination:'quote',payload:{epic:'US100',bid:21507.2,ofr:21508.1,timestamp:(lastT+7*60+30)*1000}}));await pg.waitForTimeout(300);
 await pg.waitForTimeout(1200);await pg.screenshot({path:'/home/claude/t/cd.png',clip:{x:900,y:60,width:600,height:500}});r=await pg.evaluate(()=>{const b=window.__rd.DS['LIVE:US100'].bars;return b[b.length-1]});console.log('lastbar',JSON.stringify(r));ok(r.c===21507.2,'quote moves live candle');ok(/21507/.test(await pg.textContent('#liveTxt')),'quote in chip: '+await pg.textContent('#liveTxt'));
 r=await pg.evaluate(()=>({panel:window.__rd.G.dock.panel,rows:[...document.querySelectorAll('#watchPanel .wrow')].map(x=>x.textContent)}));console.log(JSON.stringify(r));ok(r.panel==='watch'&&r.rows.length===3&&/US100/.test(r.rows[0]),'watchlist shows live markets');
 ok(await pg.evaluate(()=>document.querySelector('#viewSeg [data-v="chart"]').textContent==='Replay'&&document.getElementById('liveBtn').getAttribute('aria-pressed')==='true'),'Live/Replay switch');
 await pg.mouse.click(400,400);await pg.keyboard.press('u');await pg.waitForTimeout(300);ok(await pg.evaluate(()=>{const i=document.querySelector('.ssin');return i&&i.value==='u'}),'typing opens symbol search');await pg.keyboard.press('Escape');
 // drawing on live chart persists
 const n0=await pg.evaluate(()=>{const r=window.__rd;r.setTool('hline');return(r.G.drawings['LIVE:US100']||[]).length});
 const bx=await pg.evaluate(()=>{const e=window.__rd.panes[0].chartEl.getBoundingClientRect();return{x:e.left+300,y:e.top+200}});
 for(let k=0;k<40;k++){await pg.evaluate(()=>window.__rd.setTool('hline'));await pg.mouse.click(bx.x+k*5,bx.y+k*3);}
 await pg.waitForTimeout(300);
 const n1=await pg.evaluate(()=>(window.__rd.G.drawings['LIVE:US100']||[]).length);ok(n1-n0>=40,'40 drawings, no cap ('+(n1-n0)+')');
 // market search add
 await pg.click('#liveCfg');await pg.waitForTimeout(200);await pg.fill('#lvQ','germany');await pg.click('#lvSearch button');await pg.waitForTimeout(600);
 await pg.click('[data-lvadd="DE40"]');await pg.waitForTimeout(6000);
 ok(await pg.evaluate(()=>window.__rd.DS['LIVE:DE40']&&window.__rd.DS['LIVE:DE40'].bars.length>1000),'added DE40 loads');
 await pg.keyboard.press('Escape');
 // reload resumes live mode, drawings kept
 await pg.waitForTimeout(800);await pg.reload();await pg.waitForTimeout(9000);console.log('ERRS',errs.join('\n'));
 r=await pg.evaluate(()=>({live:document.body.classList.contains('live'),d:(window.__rd.G.drawings['LIVE:US100']||[]).length,ds:window.__rd.G.panes[0].ds,n:window.__rd.DS['LIVE:US100'].bars.length}));
 ok(r.live&&r.d===n1&&r.ds==='LIVE:US100'&&r.n>5000,'reload resumes live '+JSON.stringify(r));
 r=await pg.evaluate(()=>{const R=window.__rd;R._e('G.layout="4";buildPanes();setTf(panes[3],"1D");setTf(panes[1],"1m")');return R.panes.map(p=>p.view.length)});
 ok(r.length===4&&r.every(n=>n>50),'4 live charts incl 1D/1m '+r);await pg.waitForTimeout(800);await pg.screenshot({path:'/home/claude/t/live4.png'});
 const t0=Date.now();const lt2=await pg.evaluate(()=>{const b=window.__rd.DS['LIVE:US100'].bars;return b[b.length-1].t});for(let k=0;k<200;k++)send(lt2,21000+k%30);await pg.waitForTimeout(500);
 r=await pg.evaluate(()=>window.__rd.panes[0].view.at(-1).close);ok(r===21000+199%30,'200 rapid ticks handled ('+r+') in '+(Date.now()-t0)+'ms');
 // ws drop -> reconnect
 const before=wsMsgs.filter(m=>m.destination==='OHLCMarketData.subscribe').length;await wsRef.close();await pg.waitForTimeout(4000);
 ok(wsMsgs.filter(m=>m.destination==='OHLCMarketData.subscribe').length>before,'reconnects after stream drop');
 // exit restores replay panes
 await pg.evaluate(()=>window.__rd.liveExit());await pg.waitForTimeout(400);
 r=await pg.evaluate(()=>({live:document.body.classList.contains('live'),ds:window.__rd.G.panes[0].ds,rbar:getComputedStyle(document.getElementById('rbar')).display}));
 ok(!r.live&&!/^LIVE/.test(r.ds)&&r.rbar!=='none','exit restores replay '+JSON.stringify(r));
 await pg.reload();await pg.waitForTimeout(1500);
 r=await pg.evaluate(()=>({live:document.body.classList.contains('live'),ds:window.__rd.G.panes[0].ds}));ok(!r.live&&!/^LIVE/.test(r.ds),'stays in replay after reload');
 await pg.screenshot({path:'/home/claude/t/after.png'});
 console.log(errs.join('\n'));ok(!errs.length,'no page errors '+errs.slice(0,3).join(' | '));
 const maxPerSec=(()=>{const ts=[];return 0})();
 console.log('REST calls:',calls.length);await b.close()})();
