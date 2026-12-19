const {chromium}=require('playwright');(async()=>{const [f,w,h,out]=process.argv.slice(2);const b=await chromium.launch();const p=await b.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:2});
await p.goto('file://'+f);await p.waitForTimeout(1500);await p.screenshot({path:out});await b.close()})();
