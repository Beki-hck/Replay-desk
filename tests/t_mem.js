// Settings memory: change tool settings via their windows, draw again, then fully restart the browser (same profile) and check again.
const {chromium}=require('playwright');const fs=require('fs');const W=__dirname;const file=process.argv[2];
const dir=fs.mkdtempSync(require('os').tmpdir()+'/prof');let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
async function boot(){const ctx=await chromium.launchPersistentContext(dir,{viewport:{width:1500,height:900}});
 await ctx.route('**/lightweight-charts*',r=>r.fulfill({body:fs.readFileSync(W+'/package/dist/lightweight-charts.standalone.production.js'),contentType:'application/javascript'}));
 const html=fs.readFileSync(W+'/'+file,'utf8').replace('window.__rd={','window.__rd={_e:s=>eval(s),');
 await ctx.route('http://rd.test/',r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}));
 const pg=ctx.pages()[0]||await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('http://rd.test/');await pg.waitForTimeout(1500);
 await pg.evaluate(()=>{const g=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Got it');g&&g.click()});
 const E=s=>pg.evaluate(s=>window.__rd._e(s),s);
 const B=await pg.evaluate(()=>{const r=window.__rd.panes[0].chartEl.getBoundingClientRect();return{x:r.left,y:r.top,pw:window.__rd.panes[0].pw,ph:window.__rd.panes[0].ph}});
 const X=f=>B.x+B.pw*f,Y=f=>B.y+B.ph*f;
 const draw=async(ty,a=.3,b=.3,c=.45,d=.5)=>{await E(`setTool('${ty}')`);if(ty==='long'){await pg.mouse.click(X(a),Y(b))}else{await pg.mouse.move(X(a),Y(b));await pg.mouse.down();await pg.mouse.move(X(c),Y(d),{steps:6});await pg.mouse.up()}await pg.waitForTimeout(200);return E(`(x=>JSON.parse(JSON.stringify(x)))(G.drawings[dsOf(panes[0]).id].slice(-1)[0])`)};
 return{ctx,pg,E,draw,errs,X,Y}}
(async()=>{let A=await boot();const {pg,E,draw}=A;
 // GANN: open settings, change background opacity + a level color + turn off a level, OK
 let g=await draw('gann');ok(g.type==='gann','gann drawn');
 await E(`selected=G.drawings[dsOf(panes[0]).id].slice(-1)[0];gannSettings(selected,panes[0])`);await pg.waitForTimeout(300);
 const gk=await pg.$$eval('#dialog [data-gk]',a=>a.map(x=>x.dataset.gk+':'+x.type));console.log('gann inputs',gk.join(' '));
 await pg.click('#dialog [data-gk="bg"]');
 await pg.click('#dialog [data-gcl="price"][data-gi="2"]');await pg.waitForTimeout(150);await pg.click('.cpop .csw[data-c="#f23645"]');await pg.keyboard.press('Escape');await pg.waitForTimeout(100);
 await pg.click('#gnOk');await pg.waitForTimeout(200);
 const gWant=await E(`JSON.stringify(G.drawings[dsOf(panes[0]).id].slice(-1)[0].gann)`);
 g=await draw('gann',.55,.3,.7,.5);ok(JSON.stringify(g.gann)===gWant,'new gann uses last settings (bg='+g.gann.bg+', lvl2='+g.gann.price[2].c+')');
 // FIB: change a level color, Done
 let f=await draw('fib',.2,.6,.35,.8);await E(`selected=G.drawings[dsOf(panes[0]).id].slice(-1)[0];fibSettings(selected,panes[0])`);await pg.waitForTimeout(300);
 await pg.click('#dialog [data-fc="1"]');await pg.waitForTimeout(150);await pg.click('.cpop .csw[data-c="#ff9800"]');await pg.keyboard.press('Escape');await pg.waitForTimeout(100);
 await pg.click('#fibDone');await pg.waitForTimeout(200);f=await draw('fib',.6,.6,.75,.8);ok(f.fib&&f.fib.levels[1].c==='#ff9800','new fib uses last level color ('+(f.fib&&f.fib.levels[1].c)+')');
 // LONG: change profit color, Done
 let l=await draw('long',.4,.4);await E(`selected=G.drawings[dsOf(panes[0]).id].slice(-1)[0];lsSettings(selected,panes[0])`);await pg.waitForTimeout(300);
 await pg.click('#dialog [data-lsc="tpc"]');await pg.waitForTimeout(150);await pg.click('.cpop .csw[data-c="#2962ff"]');await pg.keyboard.press('Escape');await pg.waitForTimeout(100);
 await pg.click('#lsDone');await pg.waitForTimeout(200);l=await draw('long',.8,.4);ok(l.ls&&l.ls.tpc==='#2962ff','new long uses last profit color ('+(l.ls&&l.ls.tpc)+')');
 // TREND color via floating bar
 let t=await draw('trend',.25,.75,.4,.88);await pg.click('.floatbar [data-a="color"]');await pg.waitForTimeout(150);await pg.click('.cpop .csw[data-c="#9c27b0"]');await pg.keyboard.press('Escape');
 // CHART color
 await E(`openChartSettings('symbol')`);await pg.waitForTimeout(300);await pg.click('#csBody [data-colpick="up"]');await pg.waitForTimeout(150);await pg.click('.cpop .csw[data-c="#00bcd4"]');console.log('csOk?',!!await pg.$('#csOk'),await E('G.colors.up'));await pg.waitForTimeout(100);
 if(await pg.$('#csOk'))await pg.click('#csOk');await pg.waitForTimeout(300);
 const errs1=A.errs.slice();await pg.goto('about:blank');await A.ctx.close();
 // ---- full browser restart (like shutting down the PC) ----
 A=await boot();
 g=await A.draw('gann',.55,.3,.7,.5);ok(JSON.stringify(g.gann)===gWant,'after restart: gann settings remembered');
 f=await A.draw('fib',.6,.6,.75,.8);ok(f.fib&&f.fib.levels[1].c==='#ff9800','after restart: fib remembered');
 l=await A.draw('long',.8,.4);ok(l.ls&&l.ls.tpc==='#2962ff','after restart: long remembered');
 t=await A.draw('trend',.25,.75,.4,.88);ok(t.color==='#9c27b0','after restart: trend color remembered ('+t.color+')');
 ok(await A.E(`G.colors.up`)==='#00bcd4','after restart: chart up color remembered');
 ok(!errs1.length&&!A.errs.length,'no page errors '+errs1.concat(A.errs).join('|'));
 await A.ctx.close();console.log(fails?'FAILS '+fails:'ALL OK')})();
