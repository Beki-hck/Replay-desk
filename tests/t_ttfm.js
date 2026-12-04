const {open}=require('./h.js');
(async()=>{const {b,pg,errs,E}=await open('new.html',{});const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
await E(`setSym(panes[0],"NAS100");setTf(panes[0],"5m");cfg(panes[0]).ind=[{type:"ttfm",params:ttDefaults(),color:"#ffb547"}];rebuildIndicators(panes[0]);fullRender(panes[0]);panes[0].dirty=true`);
await pg.waitForTimeout(800);
const r=await E(`(()=>{const o=ttGet(panes[0],cfg(panes[0]).ind[0]);return{b:o.boxes.length,l:o.lines.length,lb:o.labels.map(x=>x.txt),bg:o.bg.length,panel:o.panel,tol:o.tol}})()`);
console.log(JSON.stringify(r).slice(0,1500));
ok(r.b>0&&r.l>0&&r.lb.length>3&&r.bg>0,'ttfm produces boxes/lines/labels/shade');
await pg.screenshot({path:'tt5m.png'});
// 1h and 1D
for(const tf of ['1m','15m','1h','4h','1D']){await E(`setTf(panes[0],"${tf}")`);await pg.waitForTimeout(400);const q=await E(`(()=>{const o=ttGet(panes[0],cfg(panes[0]).ind[0]);return o?[o.boxes.length,o.lines.length,o.labels.length]:null})()`);console.log(tf,JSON.stringify(q))}
await E(`setTf(panes[0],"15m")`);await pg.waitForTimeout(500);await pg.screenshot({path:'tt15.png'});
// editor
await E(`openIndEditor(panes[0],0)`);await pg.waitForTimeout(300);ok(await pg.isVisible('#ttOk'),'settings dialog');
await pg.screenshot({path:'ttdlg.png'});
await pg.selectOption('#tt_SWEPT','Stop (dotted)');await pg.click('#ttOk');await pg.waitForTimeout(300);
ok(await E(`cfg(panes[0]).ind[0].params.SWEPT`)==='Stop (dotted)','setting saved');
// step replay forward and keep working
for(let k=0;k<30;k++)await E(`step()`);await pg.waitForTimeout(300);
ok(!errs.length,'no errors '+errs.slice(0,3).join('|'));await b.close()})();
