process.env.SAMPLE=1;const {open}=require('./h.js');
(async()=>{const {b,pg,errs,E,box}=await open(process.argv[2],{});let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
await E(`setTf(panes[0],'1h')`);await pg.waitForTimeout(400);const B=await box();const X=f=>B.x+B.pw*f,Y=f=>B.y+B.ph*f;
const last=()=>E(`(x=>JSON.parse(JSON.stringify(x)))(G.drawings[dsOf(panes[0]).id].slice(-1)[0])`);
const drawT=async(a,b,c,d,shift)=>{await E(`setTool('trend')`);await pg.mouse.move(X(a),Y(b));if(shift)await pg.keyboard.down('Shift');await pg.mouse.down();await pg.mouse.move(X(c),Y(d),{steps:6});await pg.mouse.up();if(shift)await pg.keyboard.up('Shift');await pg.waitForTimeout(150);return last()};
let d=await drawT(.3,.3,.5,.45,true);ok(d.p1.p===d.p2.p,'Shift while drawing at ~37° makes it flat');
d=await drawT(.6,.2,.65,.5,true);ok(d.p1.t===d.p2.t,'Shift while drawing a steep line makes it upright');
d=await drawT(.3,.6,.5,.75,false);ok(d.p1.p!==d.p2.p,'without Shift the angle stays');
// drag the end of that angled line with Shift held
await pg.mouse.click(X(.9),Y(.1));await pg.mouse.click(X(.4),Y(.675));await pg.waitForTimeout(150);
await pg.keyboard.down('Shift');await pg.mouse.move(X(.5),Y(.75));await pg.mouse.down();await pg.mouse.move(X(.52),Y(.74),{steps:4});await pg.mouse.up();await pg.keyboard.up('Shift');await pg.waitForTimeout(150);
d=await last();ok(d.p1.p===d.p2.p,'Shift + drag an end straightens an existing angled line');
// press Shift mid-drag without moving afterwards

await E(`setTool('trend')`);await pg.mouse.move(X(.2),Y(.2));await pg.mouse.down();await pg.mouse.move(X(.35),Y(.3),{steps:5});await pg.keyboard.down('Shift');await pg.waitForTimeout(100);
const mid=await E(`(x=>JSON.parse(JSON.stringify(x)))(G.drawings[dsOf(panes[0]).id].slice(-1)[0])`);await pg.mouse.up();await pg.keyboard.up('Shift');
ok(mid.p2&&mid.p1.p===mid.p2.p,'pressing Shift mid-drag snaps at once');
ok(!errs.length,'no errors '+errs.join('|'));console.log(fails?'FAILS '+fails:'ALL OK');await b.close()})();
