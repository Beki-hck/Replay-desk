// Phone UI test (touch): node tests/t_mobile.js replay-desk.html [width height]
// Needs tests/package from `npm pack lightweight-charts@5.0.9` (untarred). Run at 390 844, 360 800, 320 568, 844 390, 667 375.
const {open}=require('./ph.js');
(async()=>{const [f,w,h]=process.argv.slice(2);const W=+w||390,H=+h||844;const {b,ctx,pg,errs,E}=await open(f,{w:W,h:H});
 const cdp=await ctx.newCDPSession(pg);let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};
 const T=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map((p,i)=>({x:p[0],y:p[1],id:i}))});
 const drag=async(x1,y1,x2,y2,n=10,hold=0)=>{await T('touchStart',[[x1,y1]]);if(hold)await pg.waitForTimeout(hold);for(let i=1;i<=n;i++){await T('touchMove',[[x1+(x2-x1)*i/n,y1+(y2-y1)*i/n]]);await pg.waitForTimeout(16)}await T('touchEnd',[]);await pg.waitForTimeout(120)};
 const tapAt=async(x,y)=>{await T('touchStart',[[x,y]]);await pg.waitForTimeout(40);await T('touchEnd',[]);await pg.waitForTimeout(150)};
 const tap=async s=>{await (await pg.$(s)).tap();await pg.waitForTimeout(200)};
 ok(await pg.evaluate(()=>document.body.classList.contains('m')),'mobile mode on');
 await tap('#tipOk');
 const box=await pg.evaluate(()=>{const p=window.__rd.panes.find(p=>p.el.offsetParent);const r=p.chartEl.getBoundingClientRect();return{x:r.left,y:r.top,w:p.pw,h:p.ph}});
 ok(box.w>W-(W>H?150:90)&&box.h>H*(W>H?.6:.55),'chart big enough '+JSON.stringify(box));
 const cx=box.x+box.w*.5,cy=box.y+box.h*.6,U=box.h/10;
 const nD=()=>E('(G.drawings[activeDs().id]||[]).length');
 const range=()=>E('JSON.stringify(activePane().chart.timeScale().getVisibleLogicalRange())');
 // no page scroll / zoom
 const sc0=await pg.evaluate(()=>[scrollX,scrollY,document.scrollingElement.scrollTop,visualViewport.scale]);
 // deselect by tapping empty chart
 await E('(()=>{const p=activePane();const ds=dsOf(p);const v=p.view,n=v.length;const d={id:"dsel",type:"trend",ds:ds.id,p1:{t:v[n-30].time,p:v[n-30].close},p2:{t:v[n-5].time,p:v[n-5].close},color:"#fff",w:1.5,dash:0};pushDrawing(d);select(d,ds.id)})()');
 ok(await E('!!selected'),'line selected');{const ly=await E('(()=>{const p=activePane(),v=p.view,n=v.length;return p.candle.priceToCoordinate((v[n-30].close+v[n-5].close)/2)})()');await tapAt(box.x+box.w*.3,box.y+box.h*(ly!=null&&ly<box.h*.6?.85:.45))}ok(!(await E('!!selected')),'tap on empty chart deselects');await E('(()=>{const l=G.drawings[activeDs().id];l.splice(l.findIndex(d=>d.id==="dsel"),1);markDirty()})()');
 // crosshair hides when the finger lifts
 let chN=0;await pg.evaluate(()=>{window.__chOn=null;window.__rd._e('activePane()').chart.subscribeCrosshairMove(p=>{window.__chOn=!!p.point})});
 await T('touchStart',[[cx,cy]]);await pg.waitForTimeout(700);await T('touchMove',[[cx+20,cy+5]]);await pg.waitForTimeout(60);const chDuring=await pg.evaluate(()=>window.__chOn);await T('touchEnd',[]);await pg.waitForTimeout(200);
 ok(chDuring===true,'crosshair shows while holding');ok(await pg.evaluate(()=>window.__chOn)===false,'crosshair hides on lift');
 // pan by drag
 const r0=await range();await drag(cx,cy,cx+120,cy+10);const r1=await range();ok(r0!==r1,'drag pans the chart');
 const sc1=await pg.evaluate(()=>[scrollX,scrollY,document.scrollingElement.scrollTop,visualViewport.scale]);ok(JSON.stringify(sc0)===JSON.stringify(sc1),'page did not scroll '+sc1);
 // jump to latest
 await drag(cx-100,cy,cx+box.w*.6,cy);ok(await pg.isVisible('#mLatest'),'jump-to-latest button appears after scrolling back');await (await pg.$('#mLatest')).tap();await pg.waitForTimeout(400);ok(!(await pg.isVisible('#mLatest')),'button takes you back');
 // pinch zoom
 const bs0=await E('activePane().chart.timeScale().options().barSpacing');
 await T('touchStart',[[cx-30,cy],[cx+30,cy]]);for(let i=1;i<=8;i++){await T('touchMove',[[cx-30-i*8,cy],[cx+30+i*8,cy]]);await pg.waitForTimeout(16)}await T('touchEnd',[]);await pg.waitForTimeout(200);
 const bs1=await E('activePane().chart.timeScale().options().barSpacing');ok(bs1>bs0,'pinch zooms in '+bs0+'->'+bs1);
 const sc2=await pg.evaluate(()=>visualViewport.scale);ok(sc2===1,'page not zoomed');
 // trend line by drag
 let n0=await nD();await tap('#mDraw');ok(await pg.isVisible('#msheet'),'tools sheet opens');await tap('#msheet [data-mt="trend"]');
 ok(!(await pg.isVisible('#msheet')),'sheet closes on pick');ok(await pg.isVisible('#mHint'),'hint shown');
 await drag(cx-80,cy+U,cx+40,cy-U);ok(await nD()===n0+1,'drag draws a trend line');ok(await E('tool')==='cursor','tool back to cursor');ok(!(await pg.isVisible('#mHint')),'hint hidden after');
 const d1=JSON.parse(await E('JSON.stringify((G.drawings[activeDs().id]||[]).slice(-1)[0])'));ok(d1.type==='trend'&&d1.p2&&Math.abs(d1.p2.p-d1.p1.p)>0,'trend has two points');
 // trend by tap-tap
 n0=await nD();await tap('#mDraw');await tap('#msheet [data-mt="trend"]');await tapAt(cx-90,cy-U);await pg.waitForTimeout(100);await tapAt(cx+20,cy+U);
 ok(await nD()===n0+1,'tap-tap draws a trend line');const d2=JSON.parse(await E('JSON.stringify((G.drawings[activeDs().id]||[]).slice(-1)[0])'));ok(d2.p2&&d2.p2.p!==d2.p1.p&&d2.p2.t!==d2.p1.t,'tap-tap end point at second tap');
 // horizontal line one tap
 n0=await nD();await tap('#mDraw');await tap('#msheet [data-mt="hline"]');await tapAt(cx,cy+U*.5);ok(await nD()===n0+1,'one tap places a horizontal line');
 // select a line by tapping near it (touch tolerance) and drag it
 await tapAt(box.x+box.w-90,box.y+box.h*.8);// deselect by tapping empty area
 const hy=await E('yOf(activePane(),(G.drawings[activeDs().id]||[]).slice(-1)[0].p1.p)');
 await tapAt(cx-30,box.y+hy+10);ok(await E('selected&&selected.type')==='hline','tap 10px off selects the line');
 const p0=await E('selected.p1.p');await pg.waitForTimeout(500);await drag(cx-30,box.y+hy+4,cx-30,box.y+hy-2*U);const p1=await E('selected.p1.p');ok(p1>p0,'drag moves the line up '+p0+'->'+p1);

 // tf sheet
 await tap('#hdrChart .mtfw button.on');ok(await pg.isVisible('.tfpop'),'tf sheet from the wheel');await tap('.tfpop [data-go="4h"]');ok(await E('cfg(activePane()).tf')==='4h','tf sheet picks 4h');await pg.waitForTimeout(300);ok((await pg.textContent('#hdrChart .mtfw button.on'))==='4h','wheel shows the timeframe');
 // tf wheel: swipe it sideways and the chart follows when it settles
 {const w=await E('(()=>{const r=document.querySelector(".mtfw").getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()');await T('touchStart',[[w[0]+20,w[1]]]);for(let i=1;i<=5;i++){await T('touchMove',[[w[0]+20+i*9,w[1]]]);await pg.waitForTimeout(16)}await T('touchEnd',[]);await pg.waitForTimeout(1300);
  const tf=await E('cfg(activePane()).tf');ok(tf!=='4h'&&(await pg.textContent('#hdrChart .mtfw button.on'))===await E('tfShort(cfg(activePane()).tf)'),'swiping the wheel changes timeframe to '+tf);await E('setTf(activePane(),"4h")');await pg.waitForTimeout(300)}
 {await pg.waitForTimeout(4500);await E('const w=document.querySelector(".mtfw");w.scrollLeft=w.scrollWidth');await pg.waitForTimeout(700);ok(await E('cfg(activePane()).tf')==='4h','a scroll the finger did not make never changes the timeframe')}
 {await E('G.favTfs=["5m","15m","1h"];setTf(activePane(),"15m")');await pg.waitForTimeout(400);const l=await pg.$$eval('#hdrChart .mtfw button',b=>b.map(x=>x.dataset.tfw).join());ok(l==='5m,15m,1h','wheel shows only favourite timeframes: '+l);
  await tap('#hdrChart .mtfw button.on');await tap('.tfpop [data-star="4h"]');await pg.waitForTimeout(200);const l2=await pg.$$eval('#hdrChart .mtfw button',b=>b.map(x=>x.dataset.tfw).join());ok(l2==='5m,15m,1h,4h','starring 4h adds it to the wheel: '+l2);
  await E('closePop();G.favTfs=TF_FAV0.slice();setTf(activePane(),"4h")');await pg.waitForTimeout(300)}
 {await E('G.favs=["trend","hline"];G.mAllTools=false');await tap('#mDraw');const f=await pg.evaluate(()=>[...document.querySelector('#msheet .mtgrid').querySelectorAll('[data-mt]')].map(x=>x.dataset.mt).join());ok(f==='cursor,trend,hline','tools sheet shows favourites first: '+f);
  ok(!(await pg.isVisible('#msheet .mallw')),'other tools folded under All tools');await tap('#msheet [data-mall]');ok(await pg.isVisible('#msheet .mallw'),'All tools opens');
  await tap('#msheet .mallw [data-mfav="fib"]');ok((await E('G.favs.join()'))==='trend,hline,fib','star adds Fib to favourites');ok(await pg.isVisible('#msheet .mtgrid [data-mfav="fib"].on'),'Fib star lit');
  await tap('#msheet [data-mfav="trend"].on');ok((await E('G.favs.join()'))==='hline,fib','star removes Trend');await tap('#msheet [data-mclose]');await pg.waitForTimeout(200)}
 // replay: random + step + play
 await tap('#randBtn');await pg.waitForTimeout(400);const b0=await E('activePane().b');await tap('#stepBtn');await pg.waitForTimeout(200);ok(await E('activePane().b')!==b0,'step forward works');
 // trade sheet: buy
 await tap('#mnav [data-m=trade]');ok(await pg.isVisible('#dock'),'trade sheet open');const bb=await pg.$('#buyBtn');ok(bb&&await bb.isVisible(),'buy button visible without scrolling');
 const t0=await E('S().trades.length+S().orders.length');await bb.tap();await pg.waitForTimeout(400);ok(!(await pg.isVisible('#dock')),'sheet closes to show the order on the chart');ok(await E('!!draft'),'draft order shown');await pg.screenshot({path:'m1-draft.png'});await tap('.floatbar [data-a=place]');await pg.waitForTimeout(300);ok(await E('S().trades.length+S().orders.length')>t0,'buy opens a trade');
 await tap('#mnav [data-m=trade]');// swipe down to close
 const hd=await pg.$('#dock .dockHead');const hb=await hd.boundingBox();await drag(hb.x+hb.width/2,hb.y+20,hb.x+hb.width/2,hb.y+220,8);ok(!(await pg.isVisible('#dock')),'swipe down closes the sheet');
 await pg.waitForTimeout(600);// backdrop closes
 await tap('#mnav [data-m=watch]');ok(await pg.isVisible('#dock'),'watch sheet');await tapAt(W/2,30);ok(!(await pg.isVisible('#dock')),'tap outside closes sheet');
 // more -> tester -> chart
 await tap('#mnav [data-m=more]');await tap('#msheet [data-ma=tester]');ok(await E('G.view')==='test','tester reachable');await tap('#mnav [data-m=dash]');ok(await E('G.view')==='dash','dashboard reachable');await tap('#mnav [data-m=chart]');ok(await E('G.view')==='chart','back to chart');
 // long-press shows crosshair (LWC tracking mode)
 let ch=0;await pg.evaluate(()=>{window.__chN=0;window.__rd._e('activePane()').chart.subscribeCrosshairMove(p=>{if(p.point)window.__chN++})});
 await T('touchStart',[[cx,cy]]);await pg.waitForTimeout(700);await T('touchMove',[[cx+30,cy+10]]);await pg.waitForTimeout(50);await T('touchMove',[[cx+60,cy+20]]);await pg.waitForTimeout(50);await T('touchEnd',[]);
 ch=await pg.evaluate(()=>window.__chN);ok(ch>0,'long press shows crosshair ('+ch+')');
 // status line: all four prices + % fit (no cut-off close)
 const oh=await E('const e=activePane().ohlc;[e.scrollWidth,e.clientWidth,e.textContent]');ok(oh[0]<=oh[1]+1&&/%/.test(oh[2])&&!/[OHLC]\d/.test(oh[2]),'OHLC fits '+oh);
 // dragging the price axis turns auto off; one tap turns it back on
 {const r=await E('const r=activePane().el.querySelector(".chart").getBoundingClientRect();[r.right,r.top,r.height]');const py=await E('activePane().chartEl._plus._y||0');const x=r[0]-22,y=r[1]+r[2]*(py<r[2]/2?0.75:0.25);
  await T('touchStart',[[x,y]]);for(let i=1;i<=10;i++){await T('touchMove',[[x,y+i*12]]);await pg.waitForTimeout(16)}await T('touchEnd',[]);await pg.waitForTimeout(600);
  const A='const p=activePane();[p.chart.priceScale("right").options().autoScale,cfg(p).autoScale,p.el.querySelector(\'[data-sm="auto"]\').getAttribute("aria-pressed")]';
  let a=await E(A);ok(a[0]===false&&a[1]===false&&a[2]==='false','scale drag turns auto off '+a);
  await E('activePane().el.querySelector(\'[data-sm="auto"]\').click()');await pg.waitForTimeout(200);a=await E(A);ok(a[0]===true&&a[1]===true&&a[2]==='true','one tap turns auto on '+a)}
 // legend fold: arrow hides Buy/Sell + indicator rows, remembers it, tap again restores
 {const LH='activePane().el.querySelector(".legend").getBoundingClientRect().height';const h0=await E(LH);
  const mb=await E('const r=activePane().el.querySelector(".legend .mlegt").getBoundingClientRect();[r.x+r.width/2,r.y+r.height/2]');await tapAt(mb[0],mb[1]);await pg.waitForTimeout(200);
  const h1=await E(LH);ok(h1<h0-20&&await E('G.mLegMin===true&&SAVE_KEYS.includes("mLegMin")'),'legend folds '+h0+'->'+h1);
  const mb2=await E('const r=activePane().el.querySelector(".legend .mlegt").getBoundingClientRect();[r.x+r.width/2,r.y+r.height/2]');await tapAt(mb2[0],mb2[1]);await pg.waitForTimeout(200);ok(Math.abs(await E(LH)-h0)<2&&!(await E('G.mLegMin')),'legend unfolds')}
 // More > On chart: each switch hides only its own row
 {const vis=sel=>E('(()=>{const e=activePane().el.querySelector(".legend '+sel+'");return !!e&&e.getClientRects().length>0})()');const hasOtb=await vis('.otb');
  await E('mMore()');await pg.waitForTimeout(400);await E('document.querySelector(\'[data-mshow="inds"]\').click()');await pg.waitForTimeout(150);
  ok(!(await vis('.inds'))&&(await vis('.otb'))===hasOtb,'Indicators switch hides only indicators');
  if(hasOtb){await E('document.querySelector(\'[data-mshow="otb"]\').click()');await pg.waitForTimeout(150);ok(!(await vis('.otb'))&&!(await vis('.inds')),'both off');
   await E('document.querySelector(\'[data-mshow="otb"]\').click()');await pg.waitForTimeout(150);ok((await vis('.otb'))&&!(await vis('.inds')),'Buy/Sell back on leaves indicators off')}
  await E('document.querySelector(\'[data-mshow="inds"]\').click()');await pg.waitForTimeout(150);ok((await vis('.inds'))&&(await vis('.otb'))===hasOtb,'all back on');await E('mClose()');await pg.waitForTimeout(400)}
 // alerts: fixed + on the price axis; tap -> menu at last price; drag -> menu at the dragged price -> Add alert opens the dialog
 {await pg.waitForTimeout(700);const PV='(()=>{const b=activePane().chartEl._plus;if(!b||b.hidden)return null;const r=b.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2,r.width,r.right<=innerWidth]})()';
  const v=await E(PV);ok(v&&v[2]>=20&&v[3],'+ sits at the price scale '+v);
  if(v){await tapAt(v[0],v[1]);await pg.waitForTimeout(400);ok(await pg.evaluate(()=>!!document.querySelector('.pop [data-cm="alert"]')),'tap + opens price menu');await E('closePop()');await pg.waitForTimeout(300);
   const before=await E('activePane().chartEl._plus._y');await T('touchStart',[[v[0],v[1]]]);for(let i=1;i<=8;i++){await T('touchMove',[[v[0],v[1]-i*12]]);await pg.waitForTimeout(16)}await T('touchEnd',[]);await pg.waitForTimeout(400);
   const txt=await pg.evaluate(()=>{const m=document.querySelector('.pop [data-cm="alert"]');return m&&m.innerText});const pr=await E('pOf(activePane(),'+(before-96)+')');const got=txt&&parseFloat(txt.match(/at ([\d.]+)/)[1]);
   const tick=await E('(()=>{const p=activePane();return Math.abs(pOf(p,10)-pOf(p,11))})()');ok(got&&Math.abs(got-pr)<=tick*3,'drag + picks the dragged price '+pr+' / '+txt);
   if(txt){await pg.evaluate(()=>document.querySelector('.pop [data-cm="alert"]').click());await pg.waitForTimeout(400);ok(await pg.evaluate(()=>/Create alert/.test(document.body.innerText)),'Add alert opens dialog');await E('closeModal()');await pg.waitForTimeout(300)}}}
 // slim scale + joined +: the + sits right against the scale, at the price label
 {const g=await E('(()=>{const p=activePane(),b=p.chartEl._plus,r=b.getBoundingClientRect(),c=p.chartEl.getBoundingClientRect();return[Math.round(r.right-c.left-p.pw),Math.round(r.top+r.height/2-c.top-p.candle.priceToCoordinate(p.view[p.view.length-1].close)),p.chart.priceScale("right").width()]})()');ok(Math.abs(g[0])<=1&&Math.abs(g[1])<=2&&g[2]<=62,'+ joined to the price label '+g)}
 // replay speed drum
 if(await pg.isVisible('#mSpeed')){await tap('#mSpeed');await pg.waitForTimeout(400);ok(await pg.isVisible('.mdrum'),'speed drum opens');await E('(()=>{const d=document.querySelector(".mdrum");d.scrollTop=40*5})()');await pg.waitForTimeout(700);ok(await E('$("speedSel").selectedIndex')===5&&(await pg.textContent('#mSpeed'))===await E('$("speedSel").options[5].text'),'drum sets speed');await E('closePop()');await pg.waitForTimeout(300)}
 // swipe the replay strip: steps candles
 if(await pg.isVisible('#rbar')){const r=await E('(()=>{const r=$("rbar").getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()'),t0=await E('S().T');await T('touchStart',[[r[0]-60,r[1]]]);for(let i=1;i<=8;i++){await T('touchMove',[[r[0]-60+i*12,r[1]]]);await pg.waitForTimeout(16)}await T('touchEnd',[]);await pg.waitForTimeout(300);ok(await E('S().T')>t0,'swiping the replay bar steps forward');
  const t1=await E('S().T');await T('touchStart',[[r[0]+60,r[1]]]);for(let i=1;i<=8;i++){await T('touchMove',[[r[0]+60-i*12,r[1]]]);await pg.waitForTimeout(16)}await T('touchEnd',[]);await pg.waitForTimeout(300);ok(await E('S().T')<t1,'swiping back steps back')}
 // pencil fan: hold, slide onto a tool, let go
 {const f=await E('(()=>{const r=$("mDraw").getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()');await T('touchStart',[[f[0],f[1]]]);await pg.waitForTimeout(500);ok(await E('!!document.querySelector("#mFan b")'),'holding the pencil fans out tools');
  const fb=await E('(()=>{const b=document.querySelector("#mFan b:nth-child(2)"),r=b.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2,b.dataset.t]})()');await T('touchMove',[[(f[0]+fb[0])/2,(f[1]+fb[1])/2]]);await pg.waitForTimeout(50);await T('touchMove',[[fb[0],fb[1]]]);await pg.waitForTimeout(100);await T('touchEnd',[]);await pg.waitForTimeout(400);
  ok(await E('tool')===fb[2]&&!(await E('mSheetK==="tools"')),'fan picks '+fb[2]);await E('setTool("cursor")');await pg.waitForTimeout(200)}
 // pull the top bar down: watchlist opens
 {await T('touchStart',[[60,20]]);for(let i=1;i<=10;i++){await T('touchMove',[[60,20+i*12]]);await pg.waitForTimeout(16)}await T('touchEnd',[]);await pg.waitForTimeout(500);ok(await E('G.dock.open&&G.dock.panel==="watch"'),'pull down opens the watchlist');await E('mDockClose()');await pg.waitForTimeout(400)}
 // slide on the size in the Trade sheet
 if(await E('!liveOn')){await E('mNav("trade")');await pg.waitForTimeout(500);await E('(()=>{const r=$("riskOn");if(r.checked)r.click()})()');await pg.waitForTimeout(200);const l0=+await E('$("lotsIn").value'),lb=await E('(()=>{const r=$("lotsIn").getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()');
  await T('touchStart',[[lb[0],lb[1]]]);for(let i=1;i<=8;i++){await T('touchMove',[[lb[0]+i*8,lb[1]]]);await pg.waitForTimeout(16)}await T('touchEnd',[]);await pg.waitForTimeout(300);ok(+await E('$("lotsIn").value')>l0,'sliding the size raises it');await E('mDockClose()');await pg.waitForTimeout(400)}
 // reset button when auto is off; movable drawing bar; undo/redo/paste; date range
 {await E('{const p=activePane();cfg(p).autoScale=false;applyScale(p);mLatestUI()}');await pg.waitForTimeout(1200);ok(await pg.isVisible('#mLatest'),'reset button shows when the price scale is not auto');
  await (await pg.$('#mLatest')).tap();await pg.waitForTimeout(500);ok(await E('cfg(activePane()).autoScale')===true&&!(await pg.isVisible('#mLatest')),'reset turns auto back on (saved) and hides');
  const d=await E('(()=>{const a=(G.drawings[activeDs().id]||[]).filter(x=>x.type==="hline");return a.length?a[a.length-1].id:null})()');await E('{const d=(G.drawings[activeDs().id]||[]).find(x=>x.id==="'+d+'");select(d,activeDs().id);panes.forEach(positionFloat)}');await pg.waitForTimeout(400);
  const fb=await pg.$('.floatbar:not([hidden]) [data-grip]');ok(!!fb&&await fb.isVisible(),'drawing bar has a drag handle on the phone');
  if(fb){console.log('gripdbg',await pg.evaluate(()=>{const g=document.querySelector('.floatbar:not([hidden]) [data-grip]'),r=g.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return JSON.stringify([r.x,r.y,r.width,r.height,e&&(e.id||e.className||e.tagName)])}));const r=await fb.boundingBox(),b0=await (await pg.$('.floatbar:not([hidden])')).boundingBox();await T('touchStart',[[r.x+r.width/2,r.y+r.height/2]]);for(let i=1;i<=8;i++){await T('touchMove',[[r.x+r.width/2+i*6,r.y+r.height/2-i*25]]);await pg.waitForTimeout(16)}await T('touchEnd',[]);await pg.waitForTimeout(300);
   const b1=await (await pg.$('.floatbar:not([hidden])')).boundingBox();ok(b1.y<b0.y-120,'drawing bar moves with the finger '+Math.round(b0.y)+'->'+Math.round(b1.y));ok(await E('!!G.floatPosM'),'bar position remembered');
   await pg.screenshot({path:'m1-fbmove.png'});await tapAt(r.x+r.width/2+48,r.y+r.height/2-200);await pg.waitForTimeout(80);}
  await E('select(null);CLIP=null');await pg.waitForTimeout(200);await tap('#mDraw');ok(await pg.isVisible('#msheet [data-ma="undo"]'),'undo in tools sheet');ok(await E('document.querySelector("#msheet [data-ma=paste]").disabled'),'paste off when nothing copied');
  const j0=await E('drawJSON()');await tap('#msheet [data-ma="undo"]');ok(await E('drawJSON()')!==j0,'undo from tools sheet undoes the last change');
  await tap('#mDraw');await tap('#msheet [data-ma="redo"]');ok(await E('drawJSON()')===j0,'redo brings it back');await pg.screenshot({path:'m1-toolsheet.png'});
  await tap('#mnav [data-m=more]');ok(await pg.isVisible('#msheet [data-mrng="5D"]'),'date ranges in More');await pg.screenshot({path:'m1-more-range.png'});await tap('#msheet [data-mrng="5D"]');await pg.waitForTimeout(400);ok(!(await pg.isVisible('#msheet')),'range picks and closes');await E('G.floatPosM=null;mFloatPos()')}
 // layout fits: nothing wider than the screen
 const over=await pg.evaluate(W=>[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return e.offsetParent&&r.width>0&&r.right>W+1&&!e.closest('.tfrow,.mtfw,.floatbar,.legend,.tv-lightweight-charts,#dash,#tester')}).slice(0,6).map(e=>(e.id||e.className||e.tagName)+':'+(e.textContent||'').slice(0,20)+':'+(e.parentElement&&(e.parentElement.id||e.parentElement.className))),W);ok(!over.length,'nothing sticks out: '+over);
 ok(!errs.length,'no errors '+errs.join(' | '));
 console.log(`t_mobile ${W}x${H}: ${pass} passed, ${fail} failed`);await b.close();process.exit(fail?1:0)})();
