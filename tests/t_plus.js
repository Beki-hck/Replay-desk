process.env.SAMPLE=1;const {open}=require('./h.js');
(async()=>{const {b,pg,errs,E,box}=await open(process.argv[2],{});const B=await box();
await pg.mouse.move(B.x+B.pw*.5,B.y+B.ph*.45,{steps:3});await pg.waitForTimeout(250);
await pg.screenshot({path:'/tmp/claude-0/w/plus1.png',clip:{x:B.x+B.pw-150,y:B.y+B.ph*.45-60,width:250,height:120}});
await pg.mouse.move(B.x+B.pw+30,B.y+B.ph*.45,{steps:3});await pg.waitForTimeout(250);
console.log('visible on axis',await pg.$eval('.plusbtn',e=>!e.hidden));
await pg.click('.plusbtn');await pg.waitForTimeout(200);await pg.click('.cmenu [data-cm="alert"]');await pg.waitForTimeout(300);
const r=await pg.$eval('#alTrig',e=>{const r=e.closest('.alrow').getBoundingClientRect();return{x:r.left,y:r.top,width:r.width,height:r.height}});
await pg.screenshot({path:'/tmp/claude-0/w/plus2.png',clip:r});console.log(errs);await b.close()})();
