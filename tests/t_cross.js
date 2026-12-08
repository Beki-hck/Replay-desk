// While dragging anything (drawing ends, a whole drawing, order SL/TP), the crosshair must keep following the mouse.
process.env.SAMPLE=1;const {open}=require('./h.js');
(async()=>{const {b,pg,errs,E,box}=await open(process.argv[2],{});let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
await E(`setTf(panes[0],'1h')`);await pg.waitForTimeout(400);const B=await box();const X=f=>B.x+B.pw*f,Y=f=>B.y+B.ph*f;
await E(`window.__ch=null;panes[0].chart.subscribeCrosshairMove(pp=>{window.__ch=pp.point?{x:pp.point.x,y:pp.point.y}:null})`);
const rowHas=async(y)=>{const sh=async yy=>(await pg.screenshot({clip:{x:B.x+8,y:Math.round(yy)-1,width:160,height:3}})).toString('base64');
  return pg.evaluate(async([a,bb])=>{const px=async s=>{const im=new Image();im.src='data:image/png;base64,'+s;await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);return g.getImageData(0,0,im.width,im.height).data};
    const A=await px(a),Bq=await px(bb);let n=0;for(let i=0;i<A.length;i+=4){if(Math.abs(A[i]-Bq[i])+Math.abs(A[i+1]-Bq[i+1])+Math.abs(A[i+2]-Bq[i+2])>40)n++}return n},[await sh(y),await sh(y-9)])};
const ch=()=>E(`window.__ch`);
const dragCheck=async(name,x0,y0,x1,y1)=>{await pg.mouse.move(x0,y0);await pg.waitForTimeout(80);await pg.mouse.down();let worst=0,miss=0;
  for(let k=1;k<=8;k++){const x=x0+(x1-x0)*k/8,y=y0+(y1-y0)*k/8;await pg.mouse.move(x,y);await pg.waitForTimeout(60);const c=(await rowHas(y))>15?{y:y-B.y}:null;if(!c)miss++;else{worst=Math.max(worst,Math.abs(c.y-(y-B.y)));if(process.env.DBG)console.log(name,k,c.x.toFixed(0),c.y.toFixed(0),'mouse',(x-B.x).toFixed(0),(y-B.y).toFixed(0))}}
  await pg.mouse.up();await pg.waitForTimeout(100);ok(!miss&&worst<=2,name+': crosshair follows during drag (missing '+miss+', worst '+worst.toFixed(1)+'px)')};
// vline: drag whole line sideways and up/down
await E(`setTool('vline')`);await pg.mouse.click(X(.5),Y(.5));await pg.waitForTimeout(100);await E(`select(null)`);
await dragCheck('move vertical line',X(.5),Y(.3),X(.6),Y(.6));
// trend end handle
await E(`setTool('trend')`);await pg.mouse.move(X(.2),Y(.2));await pg.mouse.down();await pg.mouse.move(X(.3),Y(.3),{steps:4});await pg.mouse.up();await pg.waitForTimeout(100);
await dragCheck('drag trend line end',X(.3),Y(.3),X(.35),Y(.45));
// while drawing (create)
await E(`setTool('rect')`);await pg.mouse.move(X(.65),Y(.2));await pg.mouse.down();let miss=0;for(let k=1;k<=5;k++){await pg.mouse.move(X(.65+k*.02),Y(.2+k*.04));await pg.waitForTimeout(60);if((await rowHas(Y(.2+k*.04)))<=15)miss++}await pg.mouse.up();ok(!miss,'drawing a rectangle: crosshair follows');
// long position: drag the TP and SL
await E(`setTool('long')`);await pg.mouse.click(X(.45),Y(.55));await pg.waitForTimeout(150);
const g=await E(`(d=>({tp:panes[0].candle.priceToCoordinate(d.tp),sl:panes[0].candle.priceToCoordinate(d.sl),x:panes[0].chart.timeScale().timeToCoordinate(d.p1.t)}))(G.drawings[dsOf(panes[0]).id].slice(-1)[0])`);
if(g.x!=null){await dragCheck('long: drag target',B.x+g.x+20,B.y+g.tp,B.x+g.x+20,B.y+g.tp-60);await dragCheck('long: drag stop',B.x+g.x+20,B.y+g.sl,B.x+g.x+20,B.y+g.sl+50)}
// alert line drag: create alert at a price then drag its line
await E(`G.alerts=(G.alerts||[]).concat([{id:'a1',ds:dsOf(panes[0]).id,price:pOf(panes[0],${(0.8*B.ph).toFixed(0)}),cond:'cross',trig:'once',active:true}]);markAll()`);await pg.waitForTimeout(200);
await dragCheck('drag alert line',X(.3),Y(.8),X(.3),Y(.7));
const ay=await E(`panes[0].candle.priceToCoordinate(alerts().find(a=>a.id==='a1').price)`);ok(Math.abs(ay-.7*B.ph)<=1.5,'alert line lands where the mouse let go ('+ay.toFixed(1)+' vs '+(.7*B.ph).toFixed(1)+')');
// hovering the + keeps the crosshair line at its price
await pg.mouse.move(X(.5),Y(.4),{steps:3});await pg.waitForTimeout(150);const pb=await pg.$eval('.plusbtn',e=>{const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}});
await pg.mouse.move(pb.x,pb.y,{steps:3});await pg.waitForTimeout(200);ok((await rowHas(pb.y))>15,'crosshair line stays visible while on the + button');
ok(!errs.length,'no errors '+errs.join('|'));console.log(fails?'FAILS '+fails:'ALL OK');await b.close()})();
