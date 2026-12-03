const {open}=require('./h.js');
(async()=>{const {b,pg,errs,E}=await open('new.html',{h:1000});const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
await E(`setSym(panes[0],"NAS100");setTf(panes[0],"5m");cfg(panes[0]).ind=[{type:"ttfm",params:ttDefaults()},{type:"ttm",params:tmDefaults()}];rebuildIndicators(panes[0]);fullRender(panes[0])`);
await pg.waitForTimeout(500);
await E(`openIndEditor(panes[0],0)`);await pg.waitForTimeout(300);await pg.screenshot({path:'dlg1.png'});
// live preview + cancel revert
await pg.uncheck('#tt_KZ1_ON');await pg.waitForTimeout(100);ok(await E(`cfg(panes[0]).ind[0].params.KZ1_ON`)===false,'live preview applies');
await pg.click('#ttCancel');ok(await E(`cfg(panes[0]).ind[0].params.KZ1_ON`)!==false,'cancel reverts');
await E(`openIndEditor(panes[0],0)`);await pg.fill('[data-sess="KZ1_TM"] input >> nth=0','19:00');await pg.dispatchEvent('[data-sess="KZ1_TM"] input >> nth=0','change');await pg.click('#ttOk');
ok(await E(`cfg(panes[0]).ind[0].params.KZ1_TM`)==='1900-0000','session edit saved: '+await E(`cfg(panes[0]).ind[0].params.KZ1_TM`));
await E(`openIndEditor(panes[0],1)`);await pg.waitForTimeout(300);await pg.screenshot({path:'dlg2.png'});await pg.click('#ttReset');await pg.waitForTimeout(200);await pg.click('#ttOk');
ok(!errs.length,'no errors '+errs.join('|'));await b.close()})();
