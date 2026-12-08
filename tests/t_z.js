process.env.SAMPLE=1;const {open}=require('./h.js');
(async()=>{const {b,pg,errs,E,box}=await open(process.argv[2],{});let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
await E(`setTf(panes[0],'1h')`);await pg.waitForTimeout(400);
const B=await box();const X=f=>B.x+B.pw*f,Y=f=>B.y+B.ph*f;
// find a candle x near middle
const cx=await E(`(()=>{const p=panes[0],v=p.view,i=v.length-30;return {x:p.chart.timeScale().logicalToCoordinate(i),y:(p.candle.priceToCoordinate(Math.min(v[i].open,v[i].close)*0+v[i].open)+p.candle.priceToCoordinate(v[i].close))/2,i}})()`);
await E(`setTool('vline')`);await pg.mouse.click(B.x+cx.x,B.y+cx.y);await pg.waitForTimeout(150);
await E(`(d=>{d.w=8;d.color='#ff9800'})(G.drawings[dsOf(panes[0]).id].slice(-1)[0]);markDirty()`);await pg.waitForTimeout(150);
const px=async()=>pg.evaluate(({x,y})=>{return null},cx);
const shotPx=async(n,dy=7)=>{const buf=await pg.screenshot({clip:{x:B.x+cx.x-1,y:B.y+cx.y-1+dy,width:3,height:3}});fs=require('fs');fs.writeFileSync('/tmp/claude-0/w/'+n+'.png',buf);
  return pg.evaluate(async b64=>{const im=new Image();im.src='data:image/png;base64,'+b64;await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(Math.floor(im.width/2),Math.floor(im.height/2),1,1).data;return [d[0],d[1],d[2]]},buf.toString('base64'))};
await E('select(null)');await pg.mouse.move(X(.95),Y(.95));await pg.waitForTimeout(200);const before=await shotPx('zb');ok(before[0]>200&&before[1]>120&&before[1]<180,'line on top of the candle: '+before);
// right click -> visual order -> send backward
await pg.mouse.click(B.x+cx.x,Y(.1));await pg.waitForTimeout(150);ok(await E(`selected&&selected.type`)==='vline','vline selected');
await pg.mouse.click(B.x+cx.x,Y(.1),{button:'right'});await pg.waitForTimeout(200);
const mi=await pg.$$eval('.cmenu [data-a],.cmenu [data-dm],.cmenu button',a=>a.map(x=>x.textContent.trim()).filter(Boolean));console.log('menu',mi.join(' | '));
const ord=await pg.$('.cmenu [data-a="order"],.cmenu [data-dm="order"]');
if(ord){await ord.click();await pg.waitForTimeout(150);await pg.click('[data-vo="bwd"]');await pg.waitForTimeout(250)}else ok(false,'no visual order item');
ok(await E(`!!G.drawings[dsOf(panes[0]).id].slice(-1)[0].below`),'line is now behind the candles (flag)');
await E(`select(null)`);await pg.mouse.move(X(.75),Y(.15),{steps:3});await pg.waitForTimeout(250);
const after=await shotPx('za');ok(!(after[0]>200&&after[1]>120&&after[1]<180),'candle covers the line now: '+after);
await pg.mouse.move(B.x+cx.x,Y(.1),{steps:3});await pg.waitForTimeout(250);const hov=await shotPx('zh');await pg.screenshot({path:'/tmp/claude-0/w/zhov.png',clip:{x:B.x+cx.x-150,y:B.y+cx.y-120,width:300,height:240}});ok(hov[0]>200&&hov[1]>120&&hov[1]<180,'hovering the line brings it in front: '+hov);
await pg.mouse.move(X(.95),Y(.95),{steps:3});await pg.waitForTimeout(250);const away=await shotPx('zw');ok(!(away[0]>200&&away[1]>120&&away[1]<180),'moving away sends it back: '+away);
await pg.screenshot({path:'/tmp/claude-0/w/zfull.png',clip:{x:B.x+cx.x-150,y:B.y+cx.y-120,width:300,height:240}});
// still clickable & bring forward
await pg.mouse.click(B.x+cx.x,Y(.1));await pg.waitForTimeout(150);ok(await E(`selected&&selected.type`)==='vline','behind line still selectable');
await E(`(()=>{const l=G.drawings[dsOf(panes[0]).id];zMove(l,selected,'fwd')})();markDirty()`);ok(await E(`!selected.below`),'bring forward puts it back on top');
ok(!errs.length,'no errors '+errs.join('|'));console.log(fails?'FAILS '+fails:'ALL OK');await b.close()})();
