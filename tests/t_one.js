process.env.SAMPLE=1;const {open}=require('./h.js');
(async()=>{const {b,pg,errs,E,box}=await open(process.argv[2],{});let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const B=await box();const X=f=>B.x+B.pw*f,Y=f=>B.y+B.ph*f;
const last=()=>E(`(x=>JSON.parse(JSON.stringify(x)))(G.drawings[dsOf(panes[0]).id].slice(-1)[0])`);
for(const [ty,fn,btn,okb] of [['gann','gannSettings','[data-gonec]','#gnOk'],['fib','fibSettings','[data-fonec]','#fibDone']]){
 await E(`setTool('${ty}')`);await pg.mouse.move(X(.3),Y(.3));await pg.mouse.down();await pg.mouse.move(X(.5),Y(.6),{steps:5});await pg.mouse.up();await pg.waitForTimeout(150);
 await E(`selected=G.drawings[dsOf(panes[0]).id].slice(-1)[0];${fn}(selected,panes[0])`);await pg.waitForTimeout(300);
 ok(!!await pg.$('#dialog '+btn),ty+': color button next to one color');
 await pg.click('#dialog '+btn);await pg.waitForTimeout(150);await pg.click('.cpop .csw[data-c="#f23645"]');await pg.waitForTimeout(150);
 const d=await last();const cfg=ty==='gann'?d.gann:d.fib;ok(d.color==='#f23645'&&cfg.one===true,ty+': picked red, one color on ('+d.color+','+cfg.one+')');
 ok(await pg.$eval('#dialog '+btn+' span',e=>getComputedStyle(e).backgroundColor)==='rgb(242, 54, 69)','button shows red');
 await pg.click('#dialog h3');await pg.waitForTimeout(100);await pg.click(okb);await pg.waitForTimeout(150);
 await E(`setTool('${ty}')`);await pg.mouse.move(X(.6),Y(.3));await pg.mouse.down();await pg.mouse.move(X(.75),Y(.6),{steps:5});await pg.mouse.up();await pg.waitForTimeout(150);
 const d2=await last();ok(d2.color==='#f23645'&&(ty==='gann'?d2.gann:d2.fib).one,ty+': next one remembers red one-color');
 await pg.screenshot({path:'/tmp/claude-0/w/one-'+ty+'.png',clip:{x:B.x,y:B.y,width:B.pw,height:B.ph}});
 await E(`select(null)`)}
ok(!errs.length,'no errors '+errs.join('|'));console.log(fails?'FAILS '+fails:'ALL OK');await b.close()})();
