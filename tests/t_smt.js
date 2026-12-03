const {open}=require('./h.js');
(async()=>{const {b,pg,errs,E}=await open('new.html',{});const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
await E(`registerDs("US500","US500","sample",null,()=>makeSample(9091,6000,0.00014,3),6000);registerDs("US30","US30","sample",null,()=>makeSample(77,44000,0.00012,3),44000);setSym(panes[0],"NAS100");setTf(panes[0],"5m");cfg(panes[0]).ind=[{type:"ttm",params:tmDefaults(),color:"#ffb547"}];rebuildIndicators(panes[0]);fullRender(panes[0])`);
await pg.waitForTimeout(500);
const r=await E(`(()=>{const ind=cfg(panes[0]).ind[0];ind._tk=null;const o=ttGet(panes[0],ind);return{smt:o.labels.filter(x=>/SMT/.test(x.txt)).map(x=>x.txt),psp:o.labels.filter(x=>/PSP/.test(x.txt)).map(x=>x.txt),rows:o.panel.rows.slice(5).map(r=>r[0]+": "+r[1])}})()`);
console.log(JSON.stringify(r));ok(!/no data/.test(r.rows[0]),'correlated data found');ok(r.smt.length+r.psp.length>0,'SMT/PSP detected');
await pg.screenshot({path:'smt.png'});ok(!errs.length,'no errors '+errs.join('|'));await b.close()})();
