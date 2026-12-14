// phone harness: node ph.js file.html outprefix
const {chromium}=require('playwright');const fs=require('fs');const W=__dirname;
exports.open=async(file,{w=390,h=844,mobile=true}={})=>{const b=await chromium.launch();
 const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:2,userAgent:mobile?'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1':undefined});
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))errs.push(m.text())});
 await ctx.route('**/lightweight-charts*',r=>r.fulfill({body:fs.readFileSync(W+'/package/dist/lightweight-charts.standalone.production.js'),contentType:'application/javascript'}));
 await ctx.route('**/fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));
 let html=fs.readFileSync(file,'utf8').replace('window.__rd={','window.__rd={_e:s=>eval(s),');
 await ctx.route('http://rd.test/',r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}));
 await ctx.route('http://rd.test/**',r=>{const p=r.request().url().replace('http://rd.test/','');const f=require('path').join(require('path').dirname(file),p);if(!p)r.fulfill({body:html,contentType:'text/html; charset=utf-8'});else if(fs.existsSync(f)&&fs.statSync(f).isFile())r.fulfill({path:f});else r.fulfill({status:404,body:''})});
 await pg.goto('http://rd.test/');await pg.waitForTimeout(1500);
 const E=(s)=>pg.evaluate(s=>window.__rd._e(s),s);
 return{b,ctx,pg,errs,E};};
if(require.main===module)(async()=>{const [f,o,w,h]=process.argv.slice(2);const {b,pg,errs}=await exports.open(f,{w:+w||390,h:+h||844});await pg.screenshot({path:o+'.png'});console.log(errs);await b.close()})();
