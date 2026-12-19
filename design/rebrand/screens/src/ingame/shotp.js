const { chromium } = require('playwright');
(async () => {
  const [,, out, seed, w, h] = process.argv;
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: +(w||852), height: +(h||393) }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await ctx.route(/supabase\.co|livekit\.cloud|jsdelivr/, (r) => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:8777/phx.html'); await p.waitForTimeout(2000);
  if (process.env.BODY) await p.evaluate((c) => document.body.classList.add(...c.split(' ')), process.env.BODY);
  const r = await p.evaluate(([sd, o]) => CATAN._phx(+sd, JSON.parse(o)), [seed || 11, process.env.OPTS || '{}']).catch(e => 'ERR ' + e.message);
  await p.waitForTimeout(1500);
  await p.evaluate(() => CATAN._noTips()).catch(()=>{}); await p.waitForTimeout(900);
  if (process.env.EXTRA) console.log('extra:', await p.evaluate(process.env.EXTRA)), await p.waitForTimeout(900);
  await p.screenshot({ path: out });
  if (process.env.RECTS) console.log('RECTS', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.corner')].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return [e.id, r.x, r.y, r.width, r.height]; }))));
  console.log(r, errs.slice(0, 5));
  await b.close();
})();
