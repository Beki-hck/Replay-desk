const {open}=require('./h.js');
(async()=>{const {b,pg,errs,E}=await open(process.argv[2]||'new.html',{});const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
await E(`setSym(panes[0],"NAS100");setTf(panes[0],"5m");cfg(panes[0]).ind=[{type:"ttm",params:tmDefaults(),color:"#ffb547"},{type:"ttfm",params:ttDefaults(),color:"#6ea8ff"}];rebuildIndicators(panes[0]);fullRender(panes[0]);panes[0].dirty=true`);
await pg.waitForTimeout(900);
const sum=`(()=>{const t0=performance.now();const ind=cfg(panes[0]).ind[0];ind._tk=null;const o=ttGet(panes[0],ind);const ms=performance.now()-t0;return{ms:Math.round(ms),b:o.boxes.length,l:o.lines.length,lb:o.labels.filter(x=>x.txt).map(x=>x.txt).slice(-25),dots:o.labels.filter(x=>x.st==="circle").length,panel:o.panel&&o.panel.rows.map(r=>r[0]+": "+r[1])}})()`;
let r=await E(sum);console.log(JSON.stringify(r));
ok(r.lb.some(x=>/^C[234]/.test(x))&&r.panel&&r.b>0,'ttm produces models, boxes and table');ok(r.ms<400,'computes in '+r.ms+'ms');
await pg.screenshot({path:'tm5.png'});
for(const [tf,extra] of [['1m',''],['15m',''],['1h',''],['4h',''],['1D',''],['5m','"BIAS":"Auto Bias 1"'],['5m','"BIAS":"Auto Bias 2"'],['15m','"FR_MODE":"Custom","FR_HTF":"Daily"'],['5m','"FVG_ON":true,"PS_SHOW":"All","PJ_ON":true,"LATE_ON":true,"POI_MD":"Strict: older HTF FVG or swing","TW_ON":true']]){
 await E(`setTf(panes[0],"${tf}");Object.assign(cfg(panes[0]).ind[0].params,tmDefaults(),{${extra}});panes[0].dirty=true`);await pg.waitForTimeout(300);
 const q=await E(sum);console.log(tf,extra,q.ms+'ms',q.b,q.l,q.lb.filter(x=>/^C/.test(x)).length,'models',q.dots,'dots |',q.panel&&q.panel[1],'|',q.panel&&q.panel[4])}
await E(`setTf(panes[0],"15m");Object.assign(cfg(panes[0]).ind[0].params,tmDefaults());panes[0].dirty=true`);await pg.waitForTimeout(400);await pg.screenshot({path:'tm15.png'});
await E(`openIndEditor(panes[0],0)`);await pg.waitForTimeout(300);ok(await pg.isVisible('#ttOk'),'ttm settings dialog');await pg.click('#ttOk');
for(let k=0;k<40;k++)await E(`step()`);await pg.waitForTimeout(300);
ok(!errs.length,'no errors '+errs.slice(0,3).join('|'));await b.close()})();
