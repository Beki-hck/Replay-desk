// Rectangle remembers all its settings, templates keep text, Cancel restores, + button adds an alert. Survives a full browser restart.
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
 const draw=async(ty,a,b,c,d)=>{await E(`setTool('${ty}')`);await pg.mouse.move(X(a),Y(b));await pg.mouse.down();await pg.mouse.move(X(c),Y(d),{steps:6});await pg.mouse.up();await pg.waitForTimeout(200);return E(`(x=>JSON.parse(JSON.stringify(x)))(G.drawings[dsOf(panes[0]).id].slice(-1)[0])`)};
 const last=()=>E(`(x=>JSON.parse(JSON.stringify(x)))(G.drawings[dsOf(panes[0]).id].slice(-1)[0])`);
 return{ctx,pg,E,draw,last,errs,X,Y}}
const pick=async(pg,sel,c)=>{await pg.click(sel);await pg.waitForTimeout(150);await pg.click('.cpop .csw[data-c="'+c+'"]');await pg.waitForTimeout(100);await pg.mouse.click(5,450);await pg.waitForTimeout(100)};
(async()=>{let A=await boot();let {pg,E,draw,last}=A;
 // 1) rectangle: border color, background color, width from the floating bar; extend + middle line from its settings (closed with the X)
 let r=await draw('rect',.2,.2,.3,.35);
 await pick(pg,'.floatbar [data-a="color"]','#f23645');await pick(pg,'.floatbar [data-a="fill"]','#ff9800');
 await pg.selectOption('.floatbar select[data-a="w"]','3');await pg.waitForTimeout(100);
 await E(`selected=G.drawings[dsOf(panes[0]).id].slice(-1)[0];genericSettings(selected,panes[0])`);await pg.waitForTimeout(300);
 await pg.selectOption('#dialog select[data-ext]','r');const mid=await pg.$('#dialog [data-k="mid"]');if(mid)await mid.check();await pg.waitForTimeout(100);
 await pg.click('#dialog [data-close]');await pg.waitForTimeout(150);
 const want=await last();r=await draw('rect',.5,.2,.6,.35);
 const keys=['color','fill','fop','w','extR','mid'];const same=k=>JSON.stringify(r[k])===JSON.stringify(want[k]);
 ok(keys.every(same),'new rect same look: '+keys.map(k=>k+'='+r[k]).join(' '));
 // 2) Cancel restores the old default
 await E(`selected=G.drawings[dsOf(panes[0]).id].slice(-1)[0];genericSettings(selected,panes[0])`);await pg.waitForTimeout(300);
 await pg.selectOption('#dialog select[data-ext]','n');await pg.click('#gsCancel');await pg.waitForTimeout(150);
 r=await draw('rect',.5,.5,.6,.65);ok(r.extR===want.extR,'Cancel keeps the previous default (extR='+r.extR+')');
 // 3) template with text
 await E(`selected=G.drawings[dsOf(panes[0]).id].slice(-1)[0];genericSettings(selected,panes[0])`);await pg.waitForTimeout(300);
 await pg.click('#dialog [data-gt="text"]');await pg.fill('#dialog textarea[data-k="text"]','Supply zone');await pg.waitForTimeout(100);
 await pg.selectOption('#gsTpl','__save');await pg.waitForTimeout(200);await pg.fill('#tplName','Zone');await pg.click('#tplGo');await pg.waitForTimeout(200);
 await E(`closeModal()`);
 r=await draw('rect',.2,.6,.3,.75);ok(!r.text,'plain new rect has no text (remembered look never copies text)');
 // apply template from the drawing's template menu
 await pg.click('.floatbar [data-a="tpl"]');await pg.waitForTimeout(150);await pg.click('.tplpop [data-tp="a0"]');await pg.waitForTimeout(150);
 r=await last();ok(r.text==='Supply zone'&&r.color===want.color,'applying template brings the text back ("'+r.text+'")');
 const errs1=A.errs.slice();await pg.goto('about:blank');await A.ctx.close();
 // ---- restart ----
 A=await boot();({pg,E,draw,last}=A);
 r=await draw('rect',.2,.2,.3,.35);ok(keys.every(k=>JSON.stringify(r[k])===JSON.stringify(want[k])),'after restart: rect look remembered');
 const tp=await E(`JSON.stringify(G.drawTemplates.rect)`);ok(/Supply zone/.test(tp),'after restart: template still has its text');
 // 4) + button -> alert
 const n0=await E(`alerts().length`);
 await pg.mouse.move(A.X(.5),A.Y(.5));await pg.waitForTimeout(150);await pg.click('.plusbtn');await pg.waitForTimeout(200);
 const items=await pg.$$eval('.cmenu .mi b',a=>a.map(x=>x.textContent));ok(/^Add alert on/.test(items[0]),'+ menu: '+items.join(' | '));
 await pg.click('.cmenu [data-cm="alert"]');await pg.waitForTimeout(300);ok(await pg.$('#alGo'),'alert window opens');
 await pg.click('#alGo');await pg.waitForTimeout(300);ok(await E(`alerts().length`)===n0+1,'alert created from +');
 await pg.mouse.move(A.X(.5),A.Y(.4));await pg.waitForTimeout(150);await pg.click('.plusbtn');await pg.waitForTimeout(200);await pg.click('.cmenu [data-cm="hl"]');await pg.waitForTimeout(200);
 ok((await last()).type==='hline','+ menu draws a horizontal line');
 ok(!errs1.length&&!A.errs.length,'no page errors '+errs1.concat(A.errs).join('|'));
 await A.ctx.close();console.log(fails?'FAILS '+fails:'ALL OK')})();
