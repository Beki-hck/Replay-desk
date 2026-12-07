process.env.SAMPLE=1;const {open}=require('./h.js');
(async()=>{const {b,pg,errs,E,box}=await open(process.argv[2],{});let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const B=await box();const vis=s=>pg.$eval(s,e=>getComputedStyle(e).opacity);
await pg.mouse.move(B.x+B.pw*.5,B.y+B.ph*.3);await pg.waitForTimeout(250);ok(await vis('.cnav')==='0','zoom buttons hidden with mouse in the middle of the chart');
const r=await pg.$eval('.cnav',e=>{const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}});
await pg.mouse.move(r.x,r.y+30,{steps:3});await pg.waitForTimeout(250);ok(await vis('.cnav')==='1','zoom buttons show when the mouse is near them');
await pg.mouse.click(r.x-60,r.y);await pg.waitForTimeout(150);
await pg.mouse.move(B.x+B.pw*.5,B.y+B.ph*.3,{steps:3});await pg.waitForTimeout(250);ok(await vis('.cnav')==='0','and hide again when it moves away');
// 4 charts, close the 2nd
await E(`G.layout='4';buildPanes()`);await pg.waitForTimeout(600);
const before=await E(`G.panes.slice(0,4).map(c=>c.ds+' '+c.tf)`);console.log('before',before);
const pr=await E(`(()=>{const r=panes[1].el.getBoundingClientRect();return{r:r.right,t:r.top,cx:r.left+r.width/2,cy:r.top+r.height/2}})()`);
await pg.mouse.move(pr.cx,pr.cy,{steps:3});await pg.waitForTimeout(200);ok(await pg.$$eval('.pclose',a=>a.map(x=>getComputedStyle(x).opacity)).then(a=>a[1])==='0','X hidden away from the corner');
await pg.mouse.move(pr.r-40,pr.t+30,{steps:3});await pg.waitForTimeout(250);ok(await pg.$$eval('.pclose',a=>a.map(x=>getComputedStyle(x).opacity)).then(a=>a[1])==='1','X shows near the top-right corner');
await pg.mouse.click(pr.r-18,pr.t+18);await pg.waitForTimeout(700);
const after=await E(`G.panes.slice(0,3).map(c=>c.ds+' '+c.tf)`);ok(await E(`G.layout`)==='3'&&await E(`panes.length`)===3,'layout now 3 charts');
ok(JSON.stringify(after)===JSON.stringify([before[0],before[2],before[3]]),'only the 2nd chart closed: '+after.join(', '));
// close down to 1
for(let k=0;k<2;k++){await E(`closePane(panes.length-1)`);await pg.waitForTimeout(500)}
ok(await E(`G.layout`)==='1'&&await E(`panes.length`)===1,'down to one chart');ok(await pg.$eval('.pclose',e=>getComputedStyle(e).display)==='none','no X on a single chart');
await pg.screenshot({path:'/tmp/claude-0/w/pane1.png'});
ok(!errs.length,'no errors '+errs.join('|'));console.log(fails?'FAILS '+fails:'ALL OK');await b.close()})();
