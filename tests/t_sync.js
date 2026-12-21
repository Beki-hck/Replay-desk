// Sync between devices: a computer and a phone share drawings, favourites and settings through /api/sync.
// Runs the real Cloudflare function (functions/api/sync.js) on a stand-in D1 made with node:sqlite.
// usage: node tests/t_sync.js [replay-desk.html]
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const {DatabaseSync}=require('node:sqlite');
const ROOT=path.join(__dirname,'..');const FILE=process.argv[2]||path.join(ROOT,'replay-desk.html');
const LWC=[path.join(__dirname,'package/dist/lightweight-charts.standalone.production.js'),'/tmp/claude-0/-home-claude/14831542-062c-5044-bb97-548746f89f1e/scratchpad/t/package/dist/lightweight-charts.standalone.production.js'].find(f=>fs.existsSync(f));
let pass=0,fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);c?pass++:fail++};
function fakeD1(){const db=new DatabaseSync(':memory:');const wrap=sql=>{const st={sql,args:[],bind(...a){return Object.assign(Object.create(st),{args:a})},async run(){db.prepare(sql).run(...this.args);return{success:true}},async all(){return{results:db.prepare(sql).all(...this.args).map(r=>({...r}))}}};return st};
  return{prepare:wrap,async batch(list){db.exec('BEGIN');try{for(const s of list)await s.run();db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}return[]},_db:db}}
(async()=>{
 const tmp=path.join(require('os').tmpdir(),'nocta-sync-fn.mjs');fs.copyFileSync(path.join(ROOT,'functions/api/sync.js'),tmp);
 const fn=await import('file://'+tmp+'?'+Date.now());const env={NOCTA_DB:fakeD1()};let calls=0;
 const html=fs.readFileSync(FILE,'utf8').replace('window.__rd={','window.__rd={_e:s=>eval(s),');
 const b=await chromium.launch();const errs=[];
 const dev=async(w,h,mobile)=>{const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  await ctx.route('**/lightweight-charts*',r=>r.fulfill({body:fs.readFileSync(LWC),contentType:'application/javascript'}));
  await ctx.route('**/fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));
  await ctx.route('http://rd.test/**',async r=>{const u=new URL(r.request().url());
   if(u.pathname==='/api/sync'){calls++;const q=r.request();const req=new Request(u.href,{method:q.method(),headers:q.headers(),body:['GET','HEAD'].includes(q.method())?undefined:q.postData()});
    const res=await fn.onRequest({request:req,env});return r.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()})}
   if(u.pathname==='/')return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});r.fulfill({status:404,body:''})});
  const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));await pg.goto('http://rd.test/');await pg.waitForTimeout(1500);
  const E=s=>pg.evaluate(s=>window.__rd._e(s),s);return{pg,E}};
 const pc=await dev(1400,860,false),ph=await dev(390,844,true);
 // computer starts syncing
 await pc.E('G.layout="2v";G.favTfs=["5m","15m","1h"];G.favs=["trend","fib"];G.cstyle.font=13;save()');
 await pc.E('G.setTab="data";openPanel("settings")');await pc.pg.waitForTimeout(300);ok(await pc.pg.isVisible('#syncCard'),'sync card in Settings > Data');
 await pc.pg.click('#syncCard [data-act="syncNew"]');await pc.pg.waitForTimeout(1500);
 const code=await pc.E('SY.code');ok(/^[A-Z0-9]{4}(-[A-Z0-9]{4}){3}$/.test(code),'computer gets a sync code '+code);ok(await pc.pg.isVisible('#syncCard .sycode'),'code shown');
 // a drawing on the computer
 const ds=await pc.E('activeDs().id');await pc.E('(G.drawings[activeDs().id]=G.drawings[activeDs().id]||[]).push({id:"dPC1",type:"hline",ds:activeDs().id,p1:{t:panes[0].view[10].time,p:panes[0].view[10].close},color:"#ff0000",w:2});save()');
 await pc.pg.waitForTimeout(3500);
 // phone joins
 ok(await ph.E('G.layout')!=="2v",'phone layout is its own');
 await ph.E('G.setTab="data";openPanel("settings")');await ph.pg.waitForTimeout(300);await ph.pg.fill('#syncCodeIn',code.toLowerCase());await ph.E('syAct("syncJoin")');await ph.pg.waitForTimeout(800);
 ok(await ph.E('SY.on&&!SY.err'),'phone joins with the code (lowercase typed)');
 ok(await ph.E('JSON.stringify(G.favTfs)')==='["5m","15m","1h"]','favourite timeframes came over');ok(await ph.E('G.favs.join()')==='trend,fib','favourite tools came over');
 ok(await ph.E('+G.cstyle.font')===13,'chart settings came over');ok(await ph.E('(G.drawings["'+ds+'"]||[]).some(d=>d.id==="dPC1")'),'computer drawing is on the phone');
 ok(await ph.E('G.layout')!=="2v",'layout not synced (each screen keeps its own)');
 // phone draws, computer picks it up
 await ph.E('G.drawings["'+ds+'"].push({id:"dPH1",type:"hline",ds:"'+ds+'",p1:{t:panes[0].view[20].time,p:panes[0].view[20].close},color:"#00ff00",w:1});save()');await ph.pg.waitForTimeout(3500);
 await pc.E('syCycle()');await pc.pg.waitForTimeout(800);ok(await pc.E('(G.drawings["'+ds+'"]||[]).some(d=>d.id==="dPH1")'),'phone drawing shows on the computer');
 ok(await pc.E('(G.drawings["'+ds+'"]||[]).some(d=>d.id==="dPC1")'),'computer drawing still there');
 // delete on computer -> gone on phone
 await pc.E('G.drawings["'+ds+'"]=G.drawings["'+ds+'"].filter(d=>d.id!=="dPC1");save()');await pc.pg.waitForTimeout(3500);await ph.E('syCycle()');await ph.pg.waitForTimeout(800);
 ok(!(await ph.E('G.drawings["'+ds+'"].some(d=>d.id==="dPC1")')),'deleting on the computer removes it on the phone');
 // newest change wins
 await pc.E('G.favTfs=["1h"];save()');await pc.pg.waitForTimeout(400);await ph.E('G.favTfs=["4h","1D"];save()');await ph.pg.waitForTimeout(3500);await pc.pg.waitForTimeout(1000);
 await pc.E('syCycle()');await pc.pg.waitForTimeout(800);await ph.E('syCycle()');await ph.pg.waitForTimeout(800);
 ok(await pc.E('JSON.stringify(G.favTfs)')==='["4h","1D"]'&&await ph.E('JSON.stringify(G.favTfs)')==='["4h","1D"]','the newest change wins on both');
 // quiet when nothing changes
 const c0=calls;await pc.E('syPush()');await pc.pg.waitForTimeout(300);ok(calls===c0,'nothing sent when nothing changed');
 // no ping-pong: after a few cycles nothing keeps being re-sent
 for(let i=0;i<2;i++){await pc.E('syCycle()');await ph.E('syCycle()')}const c1=calls;await pc.E('syPush()');await ph.E('syPush()');await pc.pg.waitForTimeout(300);ok(calls===c1,'devices settle (no endless re-sending)');
 // login never sent
 const rows=env.NOCTA_DB._db.prepare('SELECT k,v FROM sync').all();ok(!rows.some(r=>/lvKey|X-CAP|"pass"|apiKey|live\.cred/i.test(r.k+r.v)),'Capital.com login never sent ('+rows.length+' items)');
 ok(!rows.some(r=>/^g:(layout|dock|floatPos|view)$/.test(r.k)),'screen-only settings not sent');
 // wrong code
 const r=await fn.onRequest({request:new Request('http://x/api/sync?since=0',{headers:{'x-sync-code':'short'}}),env});ok(r.status===400,'short code refused');
 const r2=await fn.onRequest({request:new Request('http://x/api/sync?since=0',{headers:{'x-sync-code':'ZZZZ-ZZZZ-ZZZZ-ZZZZ'}}),env});ok((await r2.json()).rows.length===0,'another code sees nothing');
 // both devices open: the phone's timeframe, zoom and price scale stay on the phone
 const pcTf=await pc.E('cfg(panes[0]).tf'),pcAuto=await pc.E('cfg(panes[0]).autoScale!==false'),pcRange=await pc.E('JSON.stringify(panes[0].chart.timeScale().getVisibleLogicalRange())');
 await pc.E('window.__bp=0;window.__lc=0;const _b=buildPanes;buildPanes=(...a)=>{window.__bp++;return _b(...a)};const _l=liveConnect;liveConnect=(...a)=>{window.__lc++;return _l(...a)}');
 const phTf=await ph.E('const t=cfg(panes[0]).tf==="4h"?"1h":"4h";setTf(panes[0],t);t');await ph.E('cfg(panes[0]).autoScale=false;panes[0].chart.timeScale().setVisibleLogicalRange({from:5,to:40});save()');
 await ph.E('cfg(panes[0]).ind.push({type:"ema",params:{length:33},color:"#123456"});rebuildIndicators(panes[0]);save()');
 await ph.pg.waitForTimeout(3500);await pc.E('syCycle()');await pc.pg.waitForTimeout(800);
 ok(await pc.E('cfg(panes[0]).tf')===pcTf,'phone timeframe '+phTf+' does not change the computer ('+pcTf+')');
 ok(await pc.E('cfg(panes[0]).autoScale!==false')===pcAuto,'phone price-scale setting does not change the computer');
 ok(await pc.E('JSON.stringify(panes[0].chart.timeScale().getVisibleLogicalRange())')===pcRange,'phone zoom does not change the computer');
 ok(await pc.E('cfg(panes[0]).ind.some(i=>i.params&&i.params.length===33)'),'indicator added on the phone shows on the computer');
 ok(await pc.E('window.__bp===0&&window.__lc===0'),'pulling never rebuilds charts or logs in again');
 // drawings made at the same time on both devices both survive
 await pc.E('G.drawings["'+ds+'"].push({id:"dC2",type:"hline",ds:"'+ds+'",p1:{t:panes[0].view[30].time,p:panes[0].view[30].close},color:"#0000ff",w:1});save()');
 await ph.E('G.drawings["'+ds+'"].push({id:"dP2",type:"hline",ds:"'+ds+'",p1:{t:panes[0].view[31].time,p:panes[0].view[31].close},color:"#00ffff",w:1});save()');
 await pc.pg.waitForTimeout(3500);for(let i=0;i<2;i++){await pc.E('syCycle()');await ph.E('syCycle()')}
 const both=x=>x.E('["dC2","dP2"].every(id=>G.drawings["'+ds+'"].some(d=>d.id===id))');ok(await both(pc)&&await both(ph),'drawings made at the same time on both devices are both kept');
 // new drawing ids carry a per-device tag so two devices never make the same id
 const tags=[await pc.E('DEVTAG'),await ph.E('DEVTAG')];ok(tags[0]!==tags[1]&&/^_[a-z0-9]{2,}$/.test(tags[0]),'each device tags its drawing ids ('+tags.join(' ')+')');
 // rows from the older sync version (whole pane setups) are ignored
 const nid=await pc.E('G.nextId');await fn.onRequest({request:new Request('http://x/api/sync',{method:'POST',headers:{'x-sync-code':code,'content-type':'application/json'},body:JSON.stringify({items:[{k:'g:panes',v:JSON.stringify([{ds:'x',tf:'1W',ind:[]}]),t:Date.now()+9e6},{k:'g:nextId',v:'999',t:Date.now()+9e6}]})}),env});
 await pc.E('syCycle()');await pc.pg.waitForTimeout(600);ok(await pc.E('cfg(panes[0]).tf')===pcTf&&await pc.E('G.nextId')===nid,'old-style rows are ignored');
 // off
 await ph.E('syAct("syncOff")');ok(await ph.E('!SY.on&&G.favTfs.length===2'),'turning off keeps the setup');
 await ph.pg.screenshot({path:path.join(require('os').tmpdir(),'sync-phone.png')});await pc.E('G.setTab="data";openPanel("settings")');await pc.pg.waitForTimeout(200);await (await pc.pg.$('#syncCard')).screenshot({path:path.join(require('os').tmpdir(),'sync-card.png')});
 ok(!errs.length,'no page errors '+errs.join(' | '));console.log(`t_sync: ${pass} passed, ${fail} failed`);await b.close();process.exit(fail?1:0)})();
