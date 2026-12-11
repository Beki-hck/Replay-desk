// Locked drawings must never block chart panning / wheel (TradingView). Click on a locked drawing still selects it; nothing moves it.
const {open}=require('./h.js');
(async()=>{const {b,pg,errs,E,box}=await open(process.argv[2]||'rd2.html',{real:true});let fails=0,n=0;const ok=(c,m)=>{n++;if(!c){fails++;console.log('FAIL',m)}};
await E(`setTf(panes[0],'5m')`);await pg.waitForTimeout(500);const B=await box();const X=f=>B.x+B.pw*f,Y=f=>B.y+B.ph*f;
const rng=()=>E(`(r=>r?r.from:null)(panes[0].chart.timeScale().getVisibleLogicalRange())`);
const last=()=>E(`G.drawings[dsOf(panes[0]).id].slice(-1)[0].id`);const pts=id=>E(`JSON.stringify((d=>[d.p1,d.p2,d.sl,d.tp])(G.drawings[dsOf(panes[0]).id].find(d=>d.id==='${id}')))`);
const clear=()=>E(`(()=>{const n=panes[0].view.length;panes[0].chart.timeScale().setVisibleLogicalRange({from:n-200,to:n-40})})();G.drawings[dsOf(panes[0]).id]=[];select(null);markDirty()`);
const two=['gann','rect','fib','ellipse','prange','drange','measure','long','short','channel','trend'],one=['hline','vline','cross','hray'];
for(const mode of ['lock','lockAll'])for(const T of [...two,...one]){await clear();await E(`setTool('${T}')`);
  if(one.includes(T)){await pg.mouse.click(X(.5),Y(.5))}else{await pg.mouse.move(X(.2),Y(.2));await pg.mouse.down();await pg.mouse.move(X(.8),Y(.8),{steps:6});await pg.mouse.up();if(T==='channel'){await pg.mouse.click(X(.8),Y(.8))}}
  await pg.waitForTimeout(80);await E(`setTool('cursor')`);const id=await last();if(!id){ok(0,T+' not drawn');continue}
  if(mode==='lock')await E(`G.drawings[dsOf(panes[0]).id].find(d=>d.id==='${id}').locked=true`);else await E(`G.lockAll=true`);
  await pg.mouse.click(X(.95),Y(.05));const p0=await pts(id);
  // a point on the drawing, nearest the middle of the chart
  const hp=await E(`(()=>{const p=panes[0],d=G.drawings[dsOf(p).id].find(d=>d.id==='${id}');let best=null;for(let y=20;y<p.ph-20;y+=4)for(let x=20;x<p.pw*.7;x+=4)if(hitShape(p,d,x,y)){const k=Math.hypot(x-p.pw*.45,y-p.ph*.5);if(!best||k<best[2])best=[x,y,k]}return best})()`);
  if(!hp){ok(0,T+' no hit point');continue}const HX=B.x+hp[0],HY=B.y+hp[1];
  // click (no drag) still selects it, TradingView style
  await pg.mouse.click(HX,HY);await pg.waitForTimeout(60);ok(await E(`selected&&selected.id`)===id,`${mode} ${T}: click selects locked drawing`);ok(await pts(id)===p0,`${mode} ${T}: click did not move it`);
  await pg.mouse.click(X(.95),Y(.05));const r0=await rng();
  // grab exactly on the drawing (centre / on the line) and drag right = scroll back in time
  await pg.mouse.move(HX,HY);await pg.mouse.down();await pg.mouse.move(HX+B.pw*.25,HY,{steps:8});await pg.mouse.up();await pg.waitForTimeout(80);
  const r1=await rng();ok(r1!=null&&r0!=null&&r1<r0-3,`${mode} ${T}: drag on drawing pans chart back (${r0} -> ${r1})`);ok(await pts(id)===p0,`${mode} ${T}: drawing did not move`);
  // wheel over the drawing zooms/scrolls the chart
  await pg.mouse.move(HX+B.pw*.25,HY);const w0=await E(`(r=>r.to-r.from)(panes[0].chart.timeScale().getVisibleLogicalRange())`);await pg.mouse.wheel(0,300);await pg.waitForTimeout(150);
  const w1=await E(`(r=>r.to-r.from)(panes[0].chart.timeScale().getVisibleLogicalRange())`);ok(Math.abs(w1-w0)>1,`${mode} ${T}: wheel over drawing zooms (${w0} -> ${w1})`);
  // time axis drag still works
  const ta0=await rng();await pg.mouse.move(X(.5),B.y+B.ph+12);await pg.mouse.down();await pg.mouse.move(X(.3),B.y+B.ph+12,{steps:6});await pg.mouse.up();await pg.waitForTimeout(80);
  const ta1=await E(`(r=>r.to-r.from)(panes[0].chart.timeScale().getVisibleLogicalRange())`);ok(ta1!==w1,`${mode} ${T}: time axis drag scales`);
  await E(`G.lockAll=false`);
}
// unlocked drawings still move with a drag (no regression)
await clear();await E(`setTool('gann')`);await pg.mouse.move(X(.3),Y(.3));await pg.mouse.down();await pg.mouse.move(X(.6),Y(.6),{steps:6});await pg.mouse.up();await E(`setTool('cursor')`);
const g=await last(),q0=await pts(g),rr=await rng();await pg.mouse.move(X(.45),Y(.45));await pg.mouse.down();await pg.mouse.move(X(.55),Y(.5),{steps:8});await pg.mouse.up();await pg.waitForTimeout(80);
ok(await pts(g)!==q0,'unlocked gann moves');ok(Math.abs((await rng())-rr)<0.01,'unlocked drag does not pan');
ok(errs.length===0,'no errors '+errs.join('|'));console.log(fails?'LOCKPAN FAILS '+fails+'/'+n:'LOCKPAN OK '+n);await b.close();process.exit(fails?1:0)})();
