// Every item in a drawing's right-click menu, clicked for real, on several drawing types.
process.env.SAMPLE=1;const {open}=require('./h.js');
(async()=>{const {b,pg,errs,E,box}=await open(process.argv[2],{});let fails=0,n=0;const ok=(c,m)=>{n++;if(!c){fails++;console.log('FAIL '+m)}};
await E(`setTf(panes[0],'1h')`);await pg.waitForTimeout(400);const B=await box();const X=f=>B.x+B.pw*f,Y=f=>B.y+B.ph*f;
const L=()=>E(`G.drawings[dsOf(panes[0]).id].length`);const lastD=()=>E(`(x=>x&&JSON.parse(JSON.stringify(x)))(G.drawings[dsOf(panes[0]).id].slice(-1)[0])`);
const mk={vline:async()=>{await E(`setTool('vline')`);await pg.mouse.click(X(.5),Y(.5))},
 hline:async()=>{await E(`setTool('hline')`);await pg.mouse.click(X(.5),Y(.5))},
 trend:async()=>{await E(`setTool('trend')`);await pg.mouse.move(X(.4),Y(.4));await pg.mouse.down();await pg.mouse.move(X(.6),Y(.6),{steps:5});await pg.mouse.up()},
 rect:async()=>{await E(`setTool('rect')`);await pg.mouse.move(X(.4),Y(.4));await pg.mouse.down();await pg.mouse.move(X(.6),Y(.6),{steps:5});await pg.mouse.up()},
 long:async()=>{await E(`setTool('long')`);await pg.mouse.click(X(.45),Y(.5))}};
const hit={vline:[.5,.3],hline:[.3,.5],trend:[.5,.5],rect:[.4,.5],long:[.47,.5]};
const menu=async(t,item)=>{await pg.keyboard.press('Escape');await pg.waitForTimeout(80);const [fx,fy]=hit[t];await pg.mouse.click(X(fx),Y(fy),{button:'right'});await pg.waitForTimeout(200);
  const el=await pg.$('.tvmenu [data-dm="'+item+'"]');if(!el){ok(false,t+': no menu item '+item);return false}await el.click();await pg.waitForTimeout(250);return true};
for(const t of Object.keys(mk)){
 await E(`G.drawings[dsOf(panes[0]).id]=[];select(null);markDirty()`);await mk[t]();await pg.waitForTimeout(200);await E(`select(null)`);
 ok(await L()===1,t+' drawn');
 // settings
 if(await menu(t,'set')){ok(await pg.$eval('#modal',e=>!e.hidden),t+': settings opens');await E(`closeModal()`)}
 // template
 if(await menu(t,'tpl'))ok(!!await pg.$('.tplpop'),t+': template menu opens');
 // visual order: back then front
 if(await menu(t,'order')){await pg.click('[data-vo="back"]');await pg.waitForTimeout(100);ok((await lastD()).below===true,t+': send to back goes behind candles')}
 if(await menu(t,'order')){await pg.click('[data-vo="fwd"]');await pg.waitForTimeout(100);ok(!(await lastD()).below,t+': bring forward comes back in front')}
 // visibility
 if(await menu(t,'vis'))ok(!!await pg.$('.pop'),t+': visibility menu opens');
 // object tree
 if(await menu(t,'objects')){ok(await E(`G.dock.panel`)==='objects',t+': object tree opens')}
 // clone / copy+paste
 let c0=await L();if(await menu(t,'clone'))ok(await L()===c0+1,t+': clone adds one');
 await E(`G.drawings[dsOf(panes[0]).id].splice(1)`);await E(`markDirty()`);c0=await L();
 if(await menu(t,'copy')){await pg.mouse.move(X(.7),Y(.7));await pg.keyboard.press('Control+V');await pg.waitForTimeout(200);ok(await L()===c0+1,t+': copy then Ctrl+V pastes')}
 await E(`G.drawings[dsOf(panes[0]).id].splice(1)`);await E(`markDirty()`);
 // lock: drag must not move
 if(await menu(t,'lock')){const d0=JSON.stringify((await lastD()).p1);ok((await lastD()).locked===true,t+': lock sets locked');const [fx,fy]=hit[t];const vr=await E(`JSON.stringify(panes[0].chart.timeScale().getVisibleLogicalRange())`);
   await pg.mouse.move(X(fx),Y(fy));await pg.mouse.down();await pg.mouse.move(X(fx)+60,Y(fy)+40,{steps:6});await pg.mouse.up();await pg.waitForTimeout(150);ok(JSON.stringify((await lastD()).p1)===d0,t+': locked drawing does not move');
   // TradingView: the drag panned the chart instead; put the view back for the next checks
   ok(await E(`JSON.stringify(panes[0].chart.timeScale().getVisibleLogicalRange())`)!==vr,t+': drag on locked drawing pans the chart');await E(`panes[0].chart.timeScale().setVisibleLogicalRange(${vr})`);await pg.waitForTimeout(100)}
 if(await menu(t,'lock'))ok(!(await lastD()).locked,t+': unlock');
 // alert (only for alertable)
 if(['hline','trend','rect'].includes(t)){const a0=await E(`alerts().length`);if(await menu(t,'alert')){ok(!!await pg.$('#alGo'),t+': alert window');await pg.click('#alGo');await pg.waitForTimeout(200);ok(await E(`alerts().length`)===a0+1,t+': alert created')}}
 // hide
 if(await menu(t,'hide'))ok((await lastD()).hidden===true,t+': hide');
 await E(`G.drawings[dsOf(panes[0]).id].forEach(d=>d.hidden=false);markDirty()`);await pg.waitForTimeout(100);
 // remove
 if(await menu(t,'del'))ok(await L()===0,t+': remove');
}
ok(!errs.length,'no errors '+errs.join('|'));console.log((fails?'MENU FAILS '+fails:'MENU OK')+' ('+n+' checks)');await b.close()})();
